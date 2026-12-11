// The map of a world: the region partition (Orbcraft createRegionPainter over the decoded topology, with its
// levels of detail), routes (orbcraft.records/v1), the placed entries as points, a graticule with labels and a
// scale bar on a sphere. Sphere frames use createProjection and pan or zoom the camera (panCamera, zoomCamera);
// plane frames use planeFrameProjection and pan or zoom its scale and translation.
import { useEffect, useMemo, useRef, useState } from 'react'
import { createProjection, panCamera, visiblePointProjector, zoomCamera, type Camera } from '@dajiaohuang/orbcraft'
import { decodeRecords, decodeRegionTopology, type ContentEntity, type RegionTopology, type DetailLevels } from '@dajiaohuang/orbcraft/content'
import { createRegionPainter, featurePaths, mapLabelBoxes, placeMapLabels, planeFrameProjection, type MapKeepOut, type RegionPainter } from '@dajiaohuang/orbcraft/overlays'
import { graticule, graticuleLabels, scaleBar } from '@dajiaohuang/orbcraft/guides'
import type { GeoProjection } from 'd3-geo'
import { fetchBytes } from '../data/load'
import { idOfRef, refOf, type SiteIndex, type WorldId } from '../data/types'
import { go, href } from '../app/route'
import { Link, pick, T, useLang } from '../app/ui'
import { useOutline } from '../app/pages/WorldPage'

interface MapData { topology: RegionTopology, detail?: DetailLevels, painter: RegionPainter, routes: { id: string, name: { en: string, zh?: string }, geometry: GeoJSON.LineString }[] }
interface PlaneView { k: number, x: number, y: number }
interface Point { ref: string, name: { en: string, zh?: string }, at: [number, number], kind: string }

const FILL: Record<string, string> = { land: '#e9e2cf', water: '#c9dbe6' }
// `map-drawn` marks the first frame with the map on it, for orbcraft-phone-perf and the smoke test.
let markedDrawn = false
const LAND_TINTS = ['#e8dcc0', '#dfe5c8', '#e6d3c3', '#d9e0d3', '#ece0cc', '#e1d6e2']

export default function MapPage({ index, world, focus }: { index: SiteIndex, world: WorldId, focus?: string }) {
  const lang = useLang()
  const info = index.worlds.find(w => w.id === world)!
  const outline = useOutline(world)
  const [data, setData] = useState<MapData | null>(null)
  const [selected, setSelected] = useState<string | null>(focus ?? null)
  const [hover, setHover] = useState<string | null>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [size, setSize] = useState<[number, number]>([0, 0])
  const sphere = info.map.kind === 'sphere'
  const [camera, setCamera] = useState<Camera>(() => info.map.camera ?? { longitude: 0, latitude: 0, zoom: 1 })
  const [plane, setPlane] = useState<PlaneView>({ k: 1, x: 0, y: 0 })
  const limits = { min: info.map.minZoom ?? 0, max: info.map.maxZoom ?? 12 }

  useEffect(() => {
    let live = true
    setData(null); setSelected(focus ?? null); setPlane({ k: 1, x: 0, y: 0 })
    if (info.map.camera) setCamera(info.map.camera)
    if (!info.files.regions) return
    Promise.all([fetchBytes(info.files.regions), info.files.features ? fetchBytes(info.files.features) : null]).then(([r, f]) => {
      if (!live) return
      const { topology, detail } = decodeRegionTopology(r)
      const painter = createRegionPainter(topology, { detail })
      const routes = f ? decodeRecords<any>(f) : []
      setData({ topology, detail, painter, routes })
    })
    return () => { live = false }
  }, [world])
  useEffect(() => { if (focus) setSelected(focus) }, [focus])

  // Canvas size follows its box.
  useEffect(() => {
    const el = canvas.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setSize([Math.round(e.contentRect.width), Math.round(e.contentRect.height)]))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const points: Point[] = useMemo(() => (outline?.entities ?? []).flatMap(e => e.places?.length
    ? [{ ref: e.ref, name: e.name, at: e.places[0].position as [number, number], kind: String(e.attributes?.kind ?? '') }] : []), [outline])
  const entities = useMemo(() => new Map((outline?.entities ?? []).map(e => [e.ref, e] as [string, ContentEntity])), [outline])

  const projection: GeoProjection | null = useMemo(() => {
    const [w, h] = size
    if (!w || !h) return null
    if (sphere) return createProjection(info.map.projection ?? 'orthographic', camera, { width: w, height: h })
    const p = planeFrameProjection(info.frame, [w, h], 24)
    const s = p.scale(), t = p.translate()
    return p.scale(s * plane.k).translate([t[0] * plane.k + plane.x, t[1] * plane.k + plane.y])
  }, [size, camera, plane, sphere, info])

  // Centre a focused place once the map and outline are there.
  useEffect(() => {
    if (!focus || !projection || !outline) return
    const e = entities.get(refOf(world, focus))
    const at = e?.places?.[0]?.position as [number, number] | undefined
    if (!at) return
    if (sphere) setCamera(c => ({ ...c, longitude: at[0], latitude: at[1], zoom: Math.max(c.zoom, (info.map.camera?.zoom ?? 8) + 1) }))
    else {
      const [px, py] = projection(at)!
      setPlane(v => ({ k: v.k, x: v.x + size[0] / 2 - px, y: v.y + size[1] / 2 - py }))
    }
  }, [focus, outline, !!projection])

  // Draw.
  useEffect(() => {
    const el = canvas.current
    if (!el || !projection || !data) return
    const dpr = Math.min(devicePixelRatio || 1, 2)
    const [w, h] = size
    if (el.width !== w * dpr) { el.width = w * dpr; el.height = h * dpr }
    const ctx = el.getContext('2d')!
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = FILL.water
    ctx.fillRect(0, 0, w, h)
    // Point labels first (Orbcraft placeMapLabels, in priority order: the selected point, settlements and ruins,
    // the rest); region labels then keep clear of them and of the zoom buttons.
    const project = sphere ? visiblePointProjector(projection) : (p: [number, number]) => projection(p) as [number, number] | null
    const rank = (pt: Point) => pt.ref === refOf(world, selected ?? '') ? 0 : pt.kind === 'settlement' || pt.kind === 'ruin' || pt.kind === 'landmark' ? 1 : 2
    ctx.font = '12px system-ui, sans-serif'
    const shown = points.flatMap(pt => {
      const p = project(pt.at)
      return p && p[0] >= -20 && p[1] >= -20 && p[0] <= w + 20 && p[1] <= h + 20 ? [{ pt, p }] : []
    })
    const controls: MapKeepOut = [w - 48, 0, w, 90]
    const placed = placeMapLabels(
      [...shown].sort((a, b) => rank(a.pt) - rank(b.pt)).map(({ pt, p }) => ({ id: pt.ref, x: p[0], y: p[1], width: ctx.measureText(pick(pt.name, lang)).width, text: pick(pt.name, lang) })),
      w, h, { keepOut: [controls] })
    const regions = data.topology.layers[0].regions
    const tint = new Map(regions.map((r, i) => [r.id, r.kind === 'water' ? FILL.water : LAND_TINTS[i % LAND_TINTS.length]]))
    const selectedRegion = selected && regions.some(r => r.id === selected) ? selected : null
    data.painter.draw(ctx, projection, {
      fill: r => tint.get(r.id), stroke: '#8a7f6a', strokeWidth: 0.8, fillOpacity: 1,
      selected: selectedRegion, hovered: hover,
      label: r => pick(r.name, lang), labelMinSize: 46, font: '600 13px system-ui, sans-serif', labelColor: '#4a4234',
      labelKeepOut: [controls, ...mapLabelBoxes(placed, 3)],
    })
    // Graticule on a sphere.
    if (sphere) {
      const step = camera.zoom > 9.5 ? 0.1 : 0.25
      const lines = graticule({ step: [step, step], extent: [[camera.longitude - 3, camera.latitude - 3], [camera.longitude + 3, camera.latitude + 3]], precision: step / 4 })
      const path = featurePaths(projection)
      ctx.strokeStyle = 'rgba(60,80,100,0.18)'; ctx.lineWidth = 0.6
      for (const line of lines) ctx.stroke(path(line))
      ctx.fillStyle = 'rgba(40,60,80,0.7)'; ctx.font = '10px system-ui, sans-serif'
      for (const label of graticuleLabels(lines, { projection, minSpacingPx: 60, meridianLatitude: (projection.invert?.([0, h - 4]) ?? [0, 0])[1], parallelLongitude: (projection.invert?.([4, 0]) ?? [0, 0])[0] })) {
        const p = projection(label.position)
        if (p) ctx.fillText(label.text, p[0] + 2, label.kind === 'meridian' ? h - 6 : p[1] - 2)
      }
    }
    // Routes.
    if (data.routes.length) {
      const path = featurePaths(projection)
      ctx.setLineDash([6, 4]); ctx.strokeStyle = '#8b3a2e'; ctx.lineWidth = 1.6
      for (const r of data.routes) ctx.stroke(path(r.geometry))
      ctx.setLineDash([])
    }
    // Points and their names.
    for (const { pt, p } of shown) {
      const on = pt.ref === refOf(world, selected ?? '') || idOfRef(pt.ref) === hover
      ctx.beginPath(); ctx.arc(p[0], p[1], on ? 6 : 4, 0, Math.PI * 2)
      ctx.fillStyle = on ? '#c0392b' : pt.kind === 'ruin' || pt.kind === 'landmark' ? '#6c3483' : '#1f3b57'
      ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke()
    }
    ctx.font = '12px system-ui, sans-serif'
    for (const label of placed) {
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.strokeText(label.text, label.x, label.y + 11)
      ctx.fillStyle = '#1d1d1d'; ctx.fillText(label.text, label.x, label.y + 11)
    }
    // Scale bar.
    const at = projection.invert?.([w - 90, h - 24])
    const bar = sphere && at && info.frame.radiusM ? scaleBar(projection, at as [number, number], info.frame.radiusM, { maxPixels: 120 }) : null
    const planeBar = !sphere ? planeScale(projection, w) : null
    const sb = bar ? { px: bar.pixels, m: bar.metres } : planeBar
    if (sb) {
      ctx.fillStyle = '#333'; ctx.fillRect(w - 20 - sb.px, h - 18, sb.px, 3)
      ctx.font = '11px system-ui, sans-serif'
      ctx.fillText(sb.m >= 1000 ? `${sb.m / 1000} km` : `${sb.m} m`, w - 20 - sb.px, h - 22)
    }
    if (!markedDrawn) { markedDrawn = true; performance.mark('map-drawn') }
  }, [projection, data, selected, hover, lang, points])

  // Picking: a point within 9 px, else the region under the pointer.
  const pickAt = (x: number, y: number): string | null => {
    if (!projection || !data) return null
    const project = sphere ? visiblePointProjector(projection) : (p: [number, number]) => projection(p) as [number, number] | null
    let best: string | null = null, bestD = 81
    for (const pt of points) {
      const p = project(pt.at)
      if (!p) continue
      const d = (p[0] - x) ** 2 + (p[1] - y) ** 2
      if (d < bestD) { bestD = d; best = idOfRef(pt.ref) }
    }
    return best ?? data.painter.pick(projection, [x, y])?.id ?? null
  }

  // Gestures: drag to pan, wheel or buttons to zoom.
  const drag = useRef<{ x: number, y: number, moved: boolean } | null>(null)
  const viewport = { width: size[0], height: size[1] }
  const zoomBy = (dz: number, ax = size[0] / 2, ay = size[1] / 2) => {
    if (sphere) setCamera(c => zoomCamera(c, info.map.projection ?? 'orthographic', viewport, Math.min(limits.max, Math.max(limits.min, c.zoom + dz)), [ax, ay], limits))
    else setPlane(v => {
      const k = Math.min(16, Math.max(0.8, v.k * 2 ** dz)), f = k / v.k
      return { k, x: (v.x - ax) * f + ax, y: (v.y - ay) * f + ay }
    })
  }
  const selectedEntity = selected ? entities.get(refOf(world, selected)) : undefined
  const selectedRegion = selected && data ? data.topology.layers[0].regions.find(r => r.id === selected) : undefined

  return (
    <section className="map-page">
      <p className="crumbs"><Link to={{ page: 'world', world }}>{pick(info.title, lang)}</Link> · <T en="Map" zh="地图" /></p>
      <div className="map-wrap">
        <canvas ref={canvas} className="map" role="img" aria-label={`${pick(info.title, lang)} map`}
          onPointerDown={e => { (e.target as Element).setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, moved: false } }}
          onPointerMove={e => {
            const d = drag.current
            const r = (e.target as Element).getBoundingClientRect()
            if (!d) { setHover(pickAt(e.clientX - r.left, e.clientY - r.top)); return }
            const dx = e.clientX - d.x, dy = e.clientY - d.y
            if (!d.moved && Math.abs(dx) + Math.abs(dy) < 4) return
            d.moved = true; d.x = e.clientX; d.y = e.clientY
            if (sphere) setCamera(c => panCamera(c, info.map.projection ?? 'orthographic', viewport, dx, dy, limits))
            else setPlane(v => ({ ...v, x: v.x + dx, y: v.y + dy }))
          }}
          onPointerUp={e => {
            const d = drag.current; drag.current = null
            if (d && !d.moved) { const r = (e.target as Element).getBoundingClientRect(); setSelected(pickAt(e.clientX - r.left, e.clientY - r.top)) }
          }}
          onWheel={e => { const r = (e.target as Element).getBoundingClientRect(); zoomBy(-Math.sign(e.deltaY) * 0.25, e.clientX - r.left, e.clientY - r.top) }}
        />
        <div className="map-controls">
          <button onClick={() => zoomBy(0.5)} aria-label="Zoom in">+</button>
          <button onClick={() => zoomBy(-0.5)} aria-label="Zoom out">−</button>
        </div>
        {(selectedEntity || selectedRegion) && (
          <aside className="map-card">
            <button className="close" onClick={() => setSelected(null)} aria-label="Close">×</button>
            <h2>{pick(selectedEntity?.name ?? selectedRegion?.name, lang)}</h2>
            {selectedEntity?.summary && <p>{pick(selectedEntity.summary, lang)}</p>}
            {selectedEntity && <a href={href({ page: 'entry', world, id: selected! })} onClick={e => { e.preventDefault(); go(href({ page: 'entry', world, id: selected! })) }}><T en="Read the entry" zh="阅读条目" /> →</a>}
          </aside>
        )}
      </div>
      <p className="note">{pick(info.map.note, lang)}</p>
    </section>
  )
}

// A round distance of at most 120 px on a plane map in metres.
function planeScale(projection: GeoProjection, w: number) {
  const a = projection.invert?.([w / 2, 0]), b = projection.invert?.([w / 2 + 100, 0])
  if (!a || !b) return null
  const perPx = Math.abs(b[0] - a[0]) / 100
  let m = 10 ** Math.floor(Math.log10(perPx * 120))
  for (const f of [5, 2, 1]) if ((f * m) / perPx <= 120) { m = f * m; break }
  return { px: m / perPx, m }
}
