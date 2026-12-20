import { createDrawMarker } from '@dajiaohuang/orbcraft/view'
// The map of a world: the region partition (Orbcraft createRegionPainter over the decoded topology, with its
// levels of detail), routes (orbcraft.records/v1), the placed entries as points, a graticule with labels and a
// scale bar. The camera, gestures (drag with inertia, pinch, wheel, keys) and taps come from Orbcraft
// ./view/interact (mountCameraView over mapCameras for a sphere, planeCameras for a plane frame); picking from
// ./overlays/pick (a place first, then the region under the pointer); region, point and graticule labels are one label
// set of ./labels (createMapLabels): the region painter hands its names over, each place declares its marker, one
// layout places them all and the page draws them (drawMapLabel). The graticule follows the view (viewGraticule over
// viewExtent).
import { useEffect, useMemo, useRef, useState } from 'react'
import { visiblePointProjector } from '@dajiaohuang/orbcraft'
import { decodeRecords, decodeRegionTopology, localized, type ContentEntity, type Region, type RegionTopology, type DetailLevels } from '@dajiaohuang/orbcraft/content'
import { createRegionPainter, drawScaleBar, featurePaths, type MapKeepOut, type RegionPainter } from '@dajiaohuang/orbcraft/overlays'
import { linePicker, pickFirst, pointPicker, regionPicker, screenLines, type Picker, type ScreenLine } from '@dajiaohuang/orbcraft/overlays/pick'
import { scaleBar, viewGraticule } from '@dajiaohuang/orbcraft/guides'
import { createMapLabels, drawMapLabel, POINTS_FIRST } from '@dajiaohuang/orbcraft/labels'
import { fitPlaneCamera, fitPlaneZoom, planeScaleBar, viewExtent, type PlaneCameraFrame } from '@dajiaohuang/orbcraft/view'
import { mapCameras, mountCameraView, planeCameras, type CameraViewFrame } from '@dajiaohuang/orbcraft/view/interact'
import type { GeoProjection } from 'd3-geo'
import { fetchBytes } from '@dajiaohuang/orbcraft/data/bytes'
import { idOfRef, refOf, type SiteIndex, type WorldId } from '../data/types'
import { MapCard, ZoomControls } from '@dajiaohuang/orbcraft/react/map-ui'
import { StateMessage } from '@dajiaohuang/orbcraft/react/ui'
import { regionFill } from '@dajiaohuang/orbcraft/themes'
import { LANDMARK_POINT, OPEN_WORLDS_THEME as THEME } from './theme'
import { Breadcrumbs } from '@dajiaohuang/orbcraft/react/shell'
import { Link, T, useLang } from '../app/ui'
import { href } from '../app/route'
import { useOutline } from '../app/pages/WorldPage'

interface MapData { topology: RegionTopology, detail?: DetailLevels, painter: RegionPainter, routes: { id: string, name: { en: string, zh?: string }, geometry: GeoJSON.LineString }[] }
interface Point { ref: string, name: { en: string, zh?: string }, at: [number, number], kind: string }
interface ShownPoint { pt: Point, x: number, y: number }
interface ShownRoute extends ScreenLine { id: string }
// What a frame drew, for picking until the next one.
interface Drawn { projection: GeoProjection, shown: ShownPoint[], routes: ShownRoute[] }

const POINT_FONT = THEME.label.place.font, GRATICULE_FONT = THEME.graticule.label.font, REGION_FONT = THEME.label.region.font
// `map-drawn` marks the first frame with the map on it, for orbcraft-phone-perf and the smoke test.
const markDrawn = createDrawMarker()
// A sphere's graticule: a quarter degree, a tenth past zoom 9.5; each made again only when the view's rounded extent changes.
const GRID_COARSE = viewGraticule({ step: [0.25, 0.25], precision: 0.25 / 4 })
const GRID_FINE = viewGraticule({ step: [0.1, 0.1], precision: 0.1 / 4 })

export default function MapPage({ index, world, focus }: { index: SiteIndex, world: WorldId, focus?: string }) {
  const lang = useLang()
  const info = index.worlds.find(w => w.id === world)!
  const outline = useOutline(world)
  const [data, setData] = useState<MapData | null>(null)
  const [selected, setSelected] = useState<string | null>(focus ?? null)
  const [hover, setHover] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const canvas = useRef<HTMLCanvasElement>(null)
  const sphere = info.map.kind === 'sphere'
  const view = useRef<ReturnType<typeof mountCameraView> | null>(null)
  const [controller, setController] = useState<ReturnType<typeof mountCameraView>['controller'] | null>(null)
  const drawn = useRef<Drawn | null>(null)

  useEffect(() => {
    let live = true
    setData(null); setSelected(focus ?? null)
    if (!info.files.regions) return
    Promise.all([loadMapBytes(info.files.regions), info.files.features ? loadMapBytes(info.files.features) : null]).then(([r, f]) => {
      if (!live) return
      const { topology, detail } = decodeRegionTopology(r)
      const painter = createRegionPainter(topology, { detail })
      const routes = f ? decodeRecords<any>(f) : []
      setData({ topology, detail, painter, routes })
    })
    return () => { live = false }
  }, [world])
  useEffect(() => { if (focus) setSelected(focus) }, [focus])

  const points: Point[] = useMemo(() => (outline?.entities ?? []).flatMap(e => e.places?.length
    ? [{ ref: e.ref, name: e.name, at: e.places[0].position as [number, number], kind: String(e.attributes?.kind ?? '') }] : []), [outline])
  const entities = useMemo(() => new Map((outline?.entities ?? []).map(e => [e.ref, e] as [string, ContentEntity])), [outline])

  // What the frames draw, read when they are drawn.
  const now = useRef({ data, selected, hover, lang, points })
  now.current = { data, selected, hover, lang, points }

  // The camera view: one per world (its frame and limits).
  useEffect(() => {
    const el = canvas.current
    if (!el) return
    const plane: PlaneCameraFrame | null = sphere ? null : { extent: info.frame.extent as [number, number, number, number] }
    let camera = info.map.camera ?? { longitude: 0, latitude: 0, zoom: 1 }
    let limits = { min: info.map.minZoom ?? 0, max: info.map.maxZoom ?? 12 }
    if (plane) {
      // The whole frame with a 24 px margin; out to 0.8 of that and in 16 times.
      const viewport = { width: el.clientWidth || 1, height: el.clientHeight || 1 }
      const fit = fitPlaneZoom(plane, viewport, 24)
      limits = { min: fit + Math.log2(0.8), max: fit + 4 }
      camera = fitPlaneCamera(plane, plane.extent, viewport, 24, limits)
    }
    const pickAt = (pixel: [number, number]): string | null => {
      const d = drawn.current, painter = now.current.data?.painter
      if (!d || !painter) return null
      const pickers: Picker<ShownPoint | ShownRoute | Region>[] = [pointPicker(d.shown), linePicker(d.routes), regionPicker(painter, d.projection)]
      const hit = pickFirst(pickers, pixel, 9)
      if (!hit) return null
      return 'pt' in hit.item ? idOfRef(hit.item.pt.ref) : hit.item.id
    }
    const v = mountCameraView(el, {
      model: plane ? planeCameras(plane) : mapCameras(info.map.projection ?? 'orthographic'),
      camera, limits,
      pixelRatio: () => Math.min(devicePixelRatio || 1, 2),
      render: frame => { drawn.current = draw(el, frame, now.current) ?? drawn.current },
      onPick: pixel => setSelected(pickAt(pixel)),
      onHover: pixel => setHover(pixel ? pickAt(pixel) : null),
    })
    view.current = v
    setController(v.controller)
    return () => { v.dispose(); view.current = null; drawn.current = null; setController(null) }
  }, [world])
  useEffect(() => view.current?.invalidate(), [data, selected, hover, lang, points])

  function centerFeature(id: string) {
    const c = view.current?.controller
    const el = canvas.current
    if (!c || !el || el.clientWidth <= 48 || el.clientHeight <= 48) return
    const point = points.find(p => p.ref === refOf(world, id))
    const route = data?.routes.find(r => r.id === id)
    const segment = route?.geometry.coordinates
    const at = point?.at ?? (segment && [(segment[0][0] + segment[1][0]) / 2, (segment[0][1] + segment[1][1]) / 2])
    if (!at) return
    const overview = sphere ? (info.map.camera?.zoom ?? 8) : fitPlaneZoom(
      { extent: info.frame.extent as [number, number, number, number] }, { width: el.clientWidth, height: el.clientHeight }, 24)
    c.jumpTo({ ...c.camera, longitude: at[0], latitude: at[1], zoom: Math.max(c.camera.zoom, overview + 1.5) })
  }
  useEffect(() => { if (focus) centerFeature(focus) }, [focus, points, data, controller])

  function draw(el: HTMLCanvasElement, frame: CameraViewFrame, { data, selected, hover, lang, points }: typeof now.current): Drawn | null {
    const { projection, camera, pixelRatio: dpr } = frame
    const { width: w, height: h } = frame.viewport
    if (!data || !w || !h) return null
    if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) { el.width = Math.round(w * dpr); el.height = Math.round(h * dpr) }
    const ctx = el.getContext('2d')!
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = THEME.ocean
    ctx.fillRect(0, 0, w, h)
    const project = sphere ? visiblePointProjector(projection) : (p: [number, number]) => projection(p) as [number, number] | null
    const shown: ShownPoint[] = points.flatMap(pt => {
      const p = project(pt.at)
      return p && p[0] >= -20 && p[1] >= -20 && p[0] <= w + 20 && p[1] <= h + 20 ? [{ pt, x: p[0], y: p[1] }] : []
    })
    const lines = sphere ? (camera.zoom > 9.5 ? GRID_FINE : GRID_COARSE)(viewExtent(projection, { width: w, height: h })) : []

    // One label set: places (east of the point first, then above and below it, then west; in priority order: the
    // selected point, settlements, ruins and landmarks, the rest), each with its 4 px marker, which no label covers;
    // the graticule; and the region names the painter hands over (at any of its anchors, or nudged off a marker). One
    // layout, clear of the zoom buttons.
    const rank = (pt: Point) => pt.ref === refOf(world, selected ?? '') ? 0 : pt.kind === 'settlement' || pt.kind === 'ruin' || pt.kind === 'landmark' ? 1 : 2
    const labels = createMapLabels()
    ctx.font = POINT_FONT
    const ordered = [...shown].sort((a, b) => rank(a.pt) - rank(b.pt))
    ordered.forEach(({ pt, x, y }, i) => {
      const text = localized(pt.name, lang)
      labels.point(x, y, ctx.measureText(text).width, 14, text, { positions: ['e', 'ne', 'se', 'w', 'nw', 'sw'], marker: 4, font: POINT_FONT, id: pt.ref, priority: ordered.length - i })
    })
    ctx.font = GRATICULE_FONT
    labels.graticule(lines, projection, { measure: t => [ctx.measureText(t).width + 2, 12], extent: [[0, 0], [w, h]], font: GRATICULE_FONT })
    const overviewZoom = sphere ? (info.map.camera?.zoom ?? 8) : fitPlaneZoom({ extent: info.frame.extent as [number, number, number, number] }, { width: w, height: h }, Math.min(24, Math.min(w, h) / 4))
    const local = camera.zoom >= overviewZoom + 1
    const routes = data.routes.map(route => ({ id: route.id, lines: screenLines(projection, route.geometry) }))
    if (local) {
      ctx.font = POINT_FONT
      for (const [i, route] of data.routes.entries()) {
        const run = [...routes[i].lines].sort((a, b) => b.length - a.length)[0]
        if (!run) continue
        const text = localized(route.name, lang)
        labels.line(run, ctx.measureText(text).width + 6, 14, text, { id: route.id, font: POINT_FONT, side: 'above' })
      }
    }
    const controls: MapKeepOut = [w - 48, 0, w, 90]

    const regions = data.topology.layers[0].regions
    const tints = THEME.region.tints
    const order = new Map(regions.map((r, i) => [r.id, i]))
    const fill = regionFill(THEME, { color: r => tints[order.get(r.id)! % tints.length] })
    const selectedRegion = selected && regions.some(r => r.id === selected) ? selected : null
    data.painter.draw(ctx, projection, {
      fill, stroke: THEME.region.stroke.stroke, strokeWidth: THEME.region.stroke.width, fillOpacity: THEME.region.fillOpacity,
      selected: selectedRegion, hovered: hover,
      label: r => localized(r.name, lang), labelMinSize: 46,
      ...labels.regions(data.painter, { font: REGION_FONT, minSize: 46 }),
    })
    const placed = labels.layout({ width: w, height: h, gap: 4, padding: 2, order: local ? ['point', 'line', 'region', 'graticule'] : POINTS_FIRST, keepOut: [controls] })
    const path = featurePaths(projection)
    // Graticule lines on a sphere.
    if (lines.length) {
      ctx.strokeStyle = THEME.graticule.stroke; ctx.lineWidth = THEME.graticule.width
      for (const line of lines) ctx.stroke(path(line))
    }
    // Routes.
    if (data.routes.length) {
      const road = THEME.line.road
      ctx.setLineDash(road.dash ?? []); ctx.strokeStyle = road.stroke
      for (const r of data.routes) {
        ctx.lineWidth = road.width + (r.id === selected || r.id === hover ? 2 : 0)
        ctx.stroke(path(r.geometry))
      }
      ctx.setLineDash([])
    }
    // Points.
    for (const { pt, x, y } of shown) {
      const on = pt.ref === refOf(world, selected ?? '') || idOfRef(pt.ref) === hover
      ctx.beginPath(); ctx.arc(x, y, on ? THEME.point.selectedRadius : THEME.point.radius, 0, Math.PI * 2)
      ctx.fillStyle = on ? THEME.point.selected : pt.kind === 'ruin' || pt.kind === 'landmark' ? LANDMARK_POINT : THEME.point.fill
      ctx.fill(); ctx.strokeStyle = THEME.point.stroke; ctx.lineWidth = 1.5; ctx.stroke()
    }
    // Labels, centred on the places the layout chose (a region name at the scale of the fallback it took).
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    for (const label of placed) {
      const kind = label.request.data?.kind ?? label.request.kind
      if (kind === 'region') drawMapLabel(ctx, label, { fill: THEME.label.region.fill })
      else if (kind === 'graticule') drawMapLabel(ctx, label, { fill: THEME.graticule.label.fill })
      else drawMapLabel(ctx, label, THEME.label.place)
    }
    ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic'
    // Scale bar: a round length of at most 120 px (on a sphere at the bar's place; on a plane the same everywhere),
    // drawn by the library in the theme's style.
    const at = sphere ? projection.invert?.([w - 90, h - 24]) : null
    const bar = sphere
      ? (at && info.frame.radiusM ? scaleBar(projection, at as [number, number], info.frame.radiusM, { maxPixels: 120 }) : null)
      : (() => { const b = planeScaleBar({ extent: info.frame.extent as [number, number, number, number] }, camera.zoom, { metresPerUnit: 1, maxPixels: 120 }); return { metres: b.length, pixels: b.pixels, metresPerPixel: b.length / b.pixels, isotropic: true } })()
    if (bar) drawScaleBar(ctx, bar, { x: w - 20 - bar.pixels, y: h - 14, theme: THEME })
    markDrawn()
    return { projection, shown, routes }
  }

  const selectedEntity = selected ? entities.get(refOf(world, selected)) : undefined
  const selectedRegion = selected && data ? data.topology.layers[0].regions.find(r => r.id === selected) : undefined
  const needle = query.trim().toLocaleLowerCase()
  const matches = needle && world === 'valdris' ? [...points.map(p => ({ id: idOfRef(p.ref), name: p.name })), ...(data?.routes ?? [])]
    .filter(p => [p.name.en, p.name.zh].some(name => name?.toLocaleLowerCase().includes(needle))).slice(0, 8) : []

  return (
    <section className="map-page">
      <Breadcrumbs className="crumbs" separator="·" label={lang === 'zh' ? '路径' : 'Breadcrumb'} items={[{ label: localized(info.title, lang), href: href({ page: 'world', world }) }, { label: <T en="Map" zh="地图" /> }]} />
      {world === 'valdris' && <div className="map-search">
        <label><T en="Find on the map" zh="地图内搜索" /> <input type="search" value={query} onChange={event => setQuery(event.target.value)} /></label>
        {needle && (matches.length ? <ul>{matches.map(item => <li key={item.id}>
          <button onClick={() => { setSelected(item.id); centerFeature(item.id); setQuery('') }}>{localized(item.name, lang)}</button>
        </li>)}</ul> : <p role="status"><T en="No mapped matches" zh="没有匹配的地图要素" /></p>)}
      </div>}
      <div className="map-wrap">
        <canvas ref={canvas} className="map" role="img" aria-label={`${localized(info.title, lang)} map`} />
        {!data && info.files.regions && <StateMessage kind="loading" language={lang} className="map-status" />}
        <ZoomControls controller={controller} step={0.5} position="top-right" className="map-controls"
          labels={lang === 'zh' ? { group: '缩放', in: '放大', out: '缩小' } : undefined} />
        {(selectedEntity || selectedRegion) && (
          <MapCard className="map-card" position="bottom-left" title={localized(selectedEntity?.name ?? selectedRegion?.name, lang)}
            onClose={() => setSelected(null)} closeLabel={lang === 'zh' ? '关闭' : 'Close'}>
            {selectedEntity?.summary && <p>{localized(selectedEntity.summary, lang)}</p>}
            {selectedEntity && <Link to={{ page: 'entry', world, id: selected! }}><T en="Read the entry" zh="阅读条目" /> →</Link>}
          </MapCard>
        )}
      </div>
      <p className="note">{localized(info.map.note, lang)}</p>
    </section>
  )
}

// Keep binary loading off the initial shell. Failed loads may be retried.
const mapFiles = new Map<string, Promise<Uint8Array>>()
function loadMapBytes(path: string) {
  let hit = mapFiles.get(path)
  if (!hit) {
    hit = fetchBytes('/' + path, { encoding: 'none', maximumBytes: 8 * 1024 * 1024 })
    hit.catch(() => mapFiles.delete(path))
    mapFiles.set(path, hit)
  }
  return hit
}
