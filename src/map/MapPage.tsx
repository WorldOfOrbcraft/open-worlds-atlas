import { createDrawMarker } from '@dajiaohuang/orbcraft/view'
// The map of a world: the region partition (Orbcraft createRegionPainter over the decoded topology, with its
// levels of detail), routes (orbcraft.records/v1), the placed entries as points, a graticule with labels and a
// scale bar. The camera, gestures (drag with inertia, pinch, wheel, keys) and taps come from Orbcraft
// ./view/interact (mountCameraView over mapCameras for a sphere, planeCameras for a plane frame); picking from
// ./overlays/pick (a place first, then the region under the pointer); region, point and graticule labels share one
// layout (./labels): the region painter hands its names to it (labelCandidates + labelLayout) and draws them where it
// puts them. The graticule follows the view (viewGraticule over viewExtent).
import { useEffect, useMemo, useRef, useState } from 'react'
import { visiblePointProjector } from '@dajiaohuang/orbcraft'
import { decodeRecords, decodeRegionTopology, localized, type ContentEntity, type Region, type RegionTopology, type DetailLevels } from '@dajiaohuang/orbcraft/content'
import { createRegionPainter, featurePaths, type MapKeepOut, type RegionPainter } from '@dajiaohuang/orbcraft/overlays'
import { pickFirst, pointPicker, regionPicker, type Picker } from '@dajiaohuang/orbcraft/overlays/pick'
import { scaleBar, viewGraticule } from '@dajiaohuang/orbcraft/guides'
import { graticuleLabelRequests, layoutLabels, nudgeOffsets, pointLabelCandidates, POINTS_FIRST, regionLabelAnchors, regionLabelCandidates, type LabelRequest, type PlacedLabel } from '@dajiaohuang/orbcraft/labels'
import { fitPlaneCamera, fitPlaneZoom, planeScaleBar, viewExtent, type PlaneCameraFrame } from '@dajiaohuang/orbcraft/view'
import { mapCameras, mountCameraView, planeCameras, type CameraViewFrame } from '@dajiaohuang/orbcraft/view/interact'
import type { GeoProjection } from 'd3-geo'
import { fetchBytes } from '@dajiaohuang/orbcraft/data/bytes'
import { idOfRef, refOf, type SiteIndex, type WorldId } from '../data/types'
import { go, href } from '../app/route'
import { Link, T, useLang } from '../app/ui'
import { useOutline } from '../app/pages/WorldPage'

interface MapData { topology: RegionTopology, detail?: DetailLevels, painter: RegionPainter, routes: { id: string, name: { en: string, zh?: string }, geometry: GeoJSON.LineString }[] }
interface Point { ref: string, name: { en: string, zh?: string }, at: [number, number], kind: string }
interface ShownPoint { pt: Point, x: number, y: number }
// What a frame drew, for picking until the next one.
interface Drawn { projection: GeoProjection, shown: ShownPoint[] }

const FILL: Record<string, string> = { land: '#e9e2cf', water: '#c9dbe6' }
const LAND_TINTS = ['#e8dcc0', '#dfe5c8', '#e6d3c3', '#d9e0d3', '#ece0cc', '#e1d6e2']
const POINT_FONT = '12px system-ui, sans-serif', GRATICULE_FONT = '10px system-ui, sans-serif'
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
  const canvas = useRef<HTMLCanvasElement>(null)
  const sphere = info.map.kind === 'sphere'
  const view = useRef<ReturnType<typeof mountCameraView> | null>(null)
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
      const pickers: Picker<ShownPoint | Region>[] = [pointPicker(d.shown), regionPicker(painter, d.projection)]
      const hit = pickFirst<ShownPoint | Region>(pickers, pixel, 9)
      return !hit ? null : hit.kind === 'point' ? idOfRef((hit.item as ShownPoint).pt.ref) : (hit.item as Region).id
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
    return () => { v.dispose(); view.current = null; drawn.current = null }
  }, [world])
  useEffect(() => view.current?.invalidate(), [data, selected, hover, lang, points])

  // Centre a focused place once the map and outline are there.
  useEffect(() => {
    const c = view.current?.controller
    if (!focus || !c || !outline) return
    const at = entities.get(refOf(world, focus))?.places?.[0]?.position as [number, number] | undefined
    if (!at) return
    const zoom = sphere ? Math.max(c.camera.zoom, (info.map.camera?.zoom ?? 8) + 1) : c.camera.zoom
    c.jumpTo({ ...c.camera, longitude: at[0], latitude: at[1], zoom })
  }, [focus, outline, world])

  function draw(el: HTMLCanvasElement, frame: CameraViewFrame, { data, selected, hover, lang, points }: typeof now.current): Drawn | null {
    const { projection, camera, pixelRatio: dpr } = frame
    const { width: w, height: h } = frame.viewport
    if (!data || !w || !h) return null
    if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) { el.width = Math.round(w * dpr); el.height = Math.round(h * dpr) }
    const ctx = el.getContext('2d')!
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = FILL.water
    ctx.fillRect(0, 0, w, h)
    const project = sphere ? visiblePointProjector(projection) : (p: [number, number]) => projection(p) as [number, number] | null
    const shown: ShownPoint[] = points.flatMap(pt => {
      const p = project(pt.at)
      return p && p[0] >= -20 && p[1] >= -20 && p[0] <= w + 20 && p[1] <= h + 20 ? [{ pt, x: p[0], y: p[1] }] : []
    })
    const lines = sphere ? (camera.zoom > 9.5 ? GRID_FINE : GRID_COARSE)(viewExtent(projection, { width: w, height: h })) : []

    // Labels of places (east of the point first, then above and below it, then west; in priority order: the selected
    // point, settlements, ruins and landmarks, the rest), of the graticule and of the regions in one layout, clear of
    // the zoom buttons and of every marker.
    const rank = (pt: Point) => pt.ref === refOf(world, selected ?? '') ? 0 : pt.kind === 'settlement' || pt.kind === 'ruin' || pt.kind === 'landmark' ? 1 : 2
    ctx.font = POINT_FONT
    const requests: LabelRequest<{ text: string, kind: string }>[] = [...shown].sort((a, b) => rank(a.pt) - rank(b.pt)).map(({ pt, x, y }) => {
      const text = localized(pt.name, lang), width = ctx.measureText(text).width
      return { kind: 'point', width, height: 14, candidates: pointLabelCandidates(x, y, width, 14, { positions: ['e', 'ne', 'se', 'w', 'nw', 'sw'] }), data: { text, kind: 'point' } }
    })
    ctx.font = GRATICULE_FONT
    for (const r of graticuleLabelRequests(lines, projection, { measure: t => [ctx.measureText(t).width + 2, 12], extent: [[0, 0], [w, h]] })) {
      requests.push({ ...r, data: { text: r.data!.text, kind: 'graticule' } })
    }
    const controls: MapKeepOut = [w - 48, 0, w, 90]
    // No label covers a place's marker (its 4 px disc).
    const markers: MapKeepOut[] = shown.map(({ x, y }) => [x - 4, y - 4, x + 4, y + 4])
    const layout = (more: readonly LabelRequest<{ text: string, kind: string }>[]) =>
      layoutLabels([...more, ...requests], { width: w, height: h, gap: 4, padding: 2, order: POINTS_FIRST, keepOut: [controls, ...markers] })
    let placed: PlacedLabel<{ text: string, kind: string }>[] | null = null

    const regions = data.topology.layers[0].regions
    const tint = new Map(regions.map((r, i) => [r.id, r.kind === 'water' ? FILL.water : LAND_TINTS[i % LAND_TINTS.length]]))
    const selectedRegion = selected && regions.some(r => r.id === selected) ? selected : null
    data.painter.draw(ctx, projection, {
      fill: r => tint.get(r.id), stroke: '#8a7f6a', strokeWidth: 0.8, fillOpacity: 1,
      selected: selectedRegion, hovered: hover,
      label: r => localized(r.name, lang), labelMinSize: 46, font: '600 13px system-ui, sans-serif', labelColor: '#4a4234',
      // A region's name may sit at any of its anchors, or shifted off a marker there (nudgeOffsets).
      labelCandidates: (r, { width, height }, at) => regionLabelCandidates(data.painter.labelAnchors(r.id, regionLabelAnchors), at, width, height,
        { minSize: 46, offsets: nudgeOffsets(width, height) }),
      // The painter knows its own requests by identity: they go to the layout as they are.
      labelLayout: regionRequests => (placed = layout(regionRequests as unknown as LabelRequest<{ text: string, kind: string }>[])),
    })
    // No region label to place (none fits at this zoom): the other labels still get their layout.
    placed ??= layout([])
    const path = featurePaths(projection)
    // Graticule lines on a sphere.
    if (lines.length) {
      ctx.strokeStyle = 'rgba(60,80,100,0.18)'; ctx.lineWidth = 0.6
      for (const line of lines) ctx.stroke(path(line))
    }
    // Routes.
    if (data.routes.length) {
      ctx.setLineDash([6, 4]); ctx.strokeStyle = '#8b3a2e'; ctx.lineWidth = 1.6
      for (const r of data.routes) ctx.stroke(path(r.geometry))
      ctx.setLineDash([])
    }
    // Points.
    for (const { pt, x, y } of shown) {
      const on = pt.ref === refOf(world, selected ?? '') || idOfRef(pt.ref) === hover
      ctx.beginPath(); ctx.arc(x, y, on ? 6 : 4, 0, Math.PI * 2)
      ctx.fillStyle = on ? '#c0392b' : pt.kind === 'ruin' || pt.kind === 'landmark' ? '#6c3483' : '#1f3b57'
      ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke()
    }
    // Labels, centred on the places the layout chose.
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    for (const label of placed) {
      if (label.request.kind === 'region') continue
      const { text, kind } = label.request.data!
      if (kind === 'graticule') { ctx.font = GRATICULE_FONT; ctx.fillStyle = 'rgba(40,60,80,0.7)'; ctx.fillText(text, label.x, label.y); continue }
      ctx.font = POINT_FONT
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.strokeText(text, label.x, label.y)
      ctx.fillStyle = '#1d1d1d'; ctx.fillText(text, label.x, label.y)
    }
    ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic'
    // Scale bar: a round length of at most 120 px (on a sphere at the bar's place; on a plane the same everywhere).
    let sb: { px: number, m: number } | null = null
    if (sphere) {
      const at = projection.invert?.([w - 90, h - 24])
      const bar = at && info.frame.radiusM ? scaleBar(projection, at as [number, number], info.frame.radiusM, { maxPixels: 120 }) : null
      if (bar) sb = { px: bar.pixels, m: bar.metres }
    } else {
      const bar = planeScaleBar({ extent: info.frame.extent as [number, number, number, number] }, camera.zoom, { metresPerUnit: 1, maxPixels: 120 })
      sb = { px: bar.pixels, m: bar.length }
    }
    if (sb) {
      ctx.fillStyle = '#333'; ctx.fillRect(w - 20 - sb.px, h - 18, sb.px, 3)
      ctx.font = '11px system-ui, sans-serif'
      ctx.fillText(sb.m >= 1000 ? `${sb.m / 1000} km` : `${sb.m} m`, w - 20 - sb.px, h - 22)
    }
    markDrawn()
    return { projection, shown }
  }

  const selectedEntity = selected ? entities.get(refOf(world, selected)) : undefined
  const selectedRegion = selected && data ? data.topology.layers[0].regions.find(r => r.id === selected) : undefined

  return (
    <section className="map-page">
      <p className="crumbs"><Link to={{ page: 'world', world }}>{localized(info.title, lang)}</Link> · <T en="Map" zh="地图" /></p>
      <div className="map-wrap">
        <canvas ref={canvas} className="map" role="img" aria-label={`${localized(info.title, lang)} map`} />
        <div className="map-controls">
          <button onClick={() => view.current?.controller.zoomBy(0.5)} aria-label="Zoom in">+</button>
          <button onClick={() => view.current?.controller.zoomBy(-0.5)} aria-label="Zoom out">−</button>
        </div>
        {(selectedEntity || selectedRegion) && (
          <aside className="map-card">
            <button className="close" onClick={() => setSelected(null)} aria-label="Close">×</button>
            <h2>{localized(selectedEntity?.name ?? selectedRegion?.name, lang)}</h2>
            {selectedEntity?.summary && <p>{localized(selectedEntity.summary, lang)}</p>}
            {selectedEntity && <a href={href({ page: 'entry', world, id: selected! })} onClick={e => { e.preventDefault(); go(href({ page: 'entry', world, id: selected! })) }}><T en="Read the entry" zh="阅读条目" /> →</a>}
          </aside>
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
