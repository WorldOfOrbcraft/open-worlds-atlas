// Builds the map of Grayshore's focus, the San Francisco Bay Area (overview/concept.md, "Knights of San
// Francisco"). The coast is real: Natural Earth 1:10m land and minor islands (public domain), clipped to the
// area. The division of land and water into parts is this site's own and follows present-day geography (city,
// peninsula, East Bay, North Bay, South Bay; ocean and bays): Grayshore names no regions of its own.
// Reads .sources/ne_10m_land.geojson and .sources/ne_10m_minor_islands.geojson (bun run sources), writes
// worlds/grayshore/map/regions.json. Coordinates: degrees east and north on Earth (mean radius 6,371,008.8 m).
//
//   bun scripts/maps/grayshore.ts
import { readFileSync, writeFileSync } from 'node:fs'
import { checkRegionTopology, snapRegionLayer, type RegionLayer } from '@dajiaohuang/orbcraft/content'
import polygonClipping, { type MultiPolygon, type Polygon, type Ring } from 'polygon-clipping'

type P = [number, number]
const box: [number, number, number, number] = [-123.05, 37.2, -121.75, 38.25]
const [x0, y0, x1, y1] = box
const rect = (a: number, b: number, c: number, d: number): Polygon => [[[a, b], [c, b], [c, d], [a, d], [a, b]]]

function land(): MultiPolygon {
  const out: MultiPolygon = []
  for (const file of ['ne_10m_land.geojson', 'ne_10m_minor_islands.geojson']) {
    const data = JSON.parse(readFileSync(new URL(`../../.sources/${file}`, import.meta.url), 'utf8'))
    for (const f of data.features) {
      const g = f.geometry
      const polys: Polygon[] = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []
      for (const p of polys) {
        const ring = p[0] as P[]
        if (ring.some(([x, y]) => x > x0 - 2 && x < x1 + 2 && y > y0 - 2 && y < y1 + 2)) out.push(p as Polygon)
      }
    }
  }
  return polygonClipping.intersection(polygonClipping.union(...(out as [Polygon, ...Polygon[]])), rect(x0, y0, x1, y1))
}

// Sectors that together cover the box, cut along lines that run through water or along present-day limits. Each
// is clipped to land or to water below; a line through water leaves no land on the wrong side at this scale.
const sectors: { id: string, en: string, zh: string, land: boolean, poly: Polygon }[] = []
const L = (id: string, en: string, zh: string, ring: P[]) => sectors.push({ id, en, zh, land: true, poly: [[...ring, ring[0]] as Ring] })
const W = (id: string, en: string, zh: string, ring: P[]) => sectors.push({ id, en, zh, land: false, poly: [[...ring, ring[0]] as Ring] })

// Land: cut along lines through water (the Golden Gate, San Pablo Bay, the Carquinez Strait, the bay) and along
// present-day limits, roughly: San Francisco ends at 37.708° N, the Peninsula meets Santa Clara Valley by Palo
// Alto, the East Bay meets the South Bay near Milpitas, Marin meets Sonoma along the Petaluma River.
const sfSouth = 37.708
L('san-francisco', 'San Francisco', '旧金山', [[x0, 37.8125], [-122.478, 37.8125], [-122.44, 37.83], [-122.41, 37.835], [-122.35, 37.835], [-122.355, 37.8], [-122.33, sfSouth], [x0, sfSouth]])
L('marin', 'Marin', '马林', [[x0, y1], [-122.47, y1], [-122.5, 38.1], [-122.43, 37.98], [-122.42, 37.92], [-122.44, 37.845], [-122.478, 37.8125], [x0, 37.8125]])
L('north-bay', 'North Bay', '北湾', [[-122.47, y1], [x1, y1], [x1, 38.06], [-122.02, 38.065], [-122.13, 38.045], [-122.24, 38.06], [-122.33, 38.04], [-122.43, 37.98], [-122.5, 38.1]])
L('peninsula', 'Peninsula', '半岛', [[x0, y0], [-122.25, y0], [-122.17, 37.4], [-122.1, 37.49], [-122.2, 37.58], [-122.3, 37.72], [-122.33, sfSouth], [x0, sfSouth]])
L('east-bay', 'East Bay', '东湾', [[-122.478, 37.8125], [-122.44, 37.845], [-122.42, 37.92], [-122.43, 37.98], [-122.33, 38.04], [-122.24, 38.06], [-122.13, 38.045], [-122.02, 38.065], [x1, 38.06], [x1, 37.43], [-121.95, 37.43], [-122.02, 37.44], [-122.1, 37.49], [-122.2, 37.58], [-122.3, 37.72], [-122.33, sfSouth], [-122.36, 37.805]])
L('south-bay', 'South Bay', '南湾', [[-122.25, y0], [x1, y0], [x1, 37.43], [-121.95, 37.43], [-122.02, 37.44], [-122.1, 37.49], [-122.17, 37.4]])

// Water: the ocean is cut from the bays along a line over land (the Peninsula's spine, the Golden Gate, Marin);
// San Pablo Bay from San Francisco Bay at 37.95° N; the Carquinez Strait and Suisun Bay from San Pablo Bay at
// 122.25° W.
W('pacific-ocean', 'Pacific Ocean', '太平洋', [[x0, y0], [-122.25, y0], [-122.35, 37.5], [-122.45, 37.7], [-122.478, 37.79], [-122.478, 37.835], [-122.53, 37.9], [-122.6, y1], [x0, y1]])
W('san-pablo-bay', 'San Pablo Bay', '圣巴勃罗湾', [[-122.6, y1], [-122.53, 37.9], [-122.52, 37.95], [-122.25, 37.95], [-122.25, y1]])
W('suisun-bay', 'Carquinez Strait and Suisun Bay', '卡奎内斯海峡与苏伊桑湾', [[-122.25, y1], [-122.25, 37.95], [x1, 37.95], [x1, y1]])
W('san-francisco-bay', 'San Francisco Bay', '旧金山湾', [[-122.25, y0], [x1, y0], [x1, 37.95], [-122.52, 37.95], [-122.53, 37.9], [-122.478, 37.835], [-122.478, 37.79], [-122.45, 37.7], [-122.35, 37.5]])

const landShape = land()
const water = polygonClipping.difference(rect(x0, y0, x1, y1), landShape)

const features = []
let covered: MultiPolygon = []
for (const s of sectors) {
  const piece = polygonClipping.intersection(s.poly, s.land ? landShape : water)
  // Give the sectors drawn earlier the overlap, so that the parts tile the box.
  const own = covered.length ? polygonClipping.difference(piece, covered) : piece
  covered = polygonClipping.union(covered, own)
  const parts = own.filter(p => Math.abs(area(p[0] as P[])) > 1e-6)
  if (!parts.length) throw Error(`${s.id}: empty`)
  features.push({
    type: 'Feature',
    properties: { id: s.id, name: { en: s.en, zh: s.zh }, kind: s.land ? 'land' : 'water' },
    geometry: { type: 'MultiPolygon', coordinates: parts.map(p => p.map(r => (r as P[]))) },
  })
}
const gap = polygonClipping.difference(rect(x0, y0, x1, y1), covered)
const gapArea = gap.reduce((sum, p) => sum + Math.abs(area(p[0] as P[])), 0)
if (gapArea > 1e-4) throw Error(`sectors leave ${gapArea.toFixed(5)} square degrees uncovered`)

function area(r: P[]): number {
  let a = 0
  for (let i = 0; i < r.length - 1; i++) a += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]
  return a / 2
}

// The pieces come from separate clipping operations, so a coast vertex of a land part can sit a hair off its
// water neighbour's edge. Snap them onto each other (Orbcraft snapRegionLayer: vertices within 1e-7° merge and
// edges gain the vertices that lie on them) so that shared boundaries match exactly.
const raw: RegionLayer = {
  id: 'grayshore-raw', title: { en: 'raw' }, claims: [],
  regions: features.map(f => ({ id: f.properties.id, name: f.properties.name, kind: f.properties.kind, geometry: f.geometry as any })),
}
const snapped = snapRegionLayer(raw, 1e-7)
const problems = checkRegionTopology(snapped)
if (problems.length) throw Error(`topology: ${JSON.stringify(problems.slice(0, 3))}`)
features.forEach((f, i) => { f.geometry = snapped.regions[i].geometry as any })

const out = {
  type: 'FeatureCollection',
  frame: { id: 'earth', shape: 'sphere', radiusM: 6371008.8 },
  box,
  nature: 'scientific coast, editorial division',
  note: 'Coast: Natural Earth 1:10m land and minor islands (public domain, naturalearthdata.com), clipped. Division into parts: open-worlds-atlas, after present-day geography; Grayshore names no regions.',
  license: 'CC0 1.0 (division); Natural Earth is public domain',
  features,
}
writeFileSync(new URL('../../worlds/grayshore/map/regions.json', import.meta.url), JSON.stringify(out) + '\n')
console.log(`grayshore: ${features.length} parts, uncovered ${gapArea.toExponential(2)} sq deg`)
