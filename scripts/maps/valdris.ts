// Authors the coarse map of Valdris: a plane frame in metres (x east, y north), the continent and its five
// regions as World Map.md of the Valdris vault places them (Cerulean Coast west, Quiet Lands east, Northern
// Reaches north, Whispering Valley at the heart, Singing Hills on the central plains), and the waters round it.
// The geometry is this site's own drawing: the vault has no map image and gives only directions and a size
// (Player Map.md: about 800 miles east to west and 600 north to south). Every line here is illustrative.
// Writes worlds/valdris/map/regions.json; build-data refines it for display and never changes this file.
//
//   bun scripts/maps/valdris.ts
import { writeFileSync } from 'node:fs'

type P = [number, number]
const km = (points: P[]): P[] => points.map(([x, y]) => [x * 1000, y * 1000])

// Junctions on the coast and inside, in kilometres.
const W1: P = [75, 760], E1: P = [1310, 760] // northern border meets the west and east coasts
const N2: P = [300, 730], N4: P = [760, 720], N3: P = [1000, 690] // where the inner borders leave it
const S2: P = [310, 100], S4: P = [600, 82], S3: P = [980, 95] // where they reach the south coast

// Coast, clockwise from the north-west, cut at the junctions.
const coastNorth: P[] = [W1, [50, 820], [110, 900], [120, 1000], [300, 1040], [520, 1020], [760, 1045], [980, 1010], [1180, 1030], [1300, 960], [1330, 820], E1]
const coastEast: P[] = [E1, [1290, 700], [1340, 560], [1300, 400], [1330, 260], [1250, 140], [1080, 80], S3]
const coastSouthEast: P[] = [S3, [880, 110], [700, 60], S4]
const coastSouthWest: P[] = [S4, [520, 100], [380, 70], S2]
const coastWest: P[] = [S2, [240, 130], [150, 230], [90, 380], [130, 470], [60, 560], [100, 700], W1]

// Inner borders.
const b1West: P[] = [W1, N2], b1Mid: P[] = [N2, [520, 700], N4], b1MidEast: P[] = [N4, N3], b1East: P[] = [N3, E1]
const b2: P[] = [N2, [260, 600], [280, 450], [240, 300], S2] // Cerulean Coast | Whispering Valley
const b4: P[] = [N4, [700, 560], [620, 420], [520, 260], S4] // Whispering Valley | Singing Hills
const b3: P[] = [N3, [960, 550], [990, 400], [940, 250], S3] // Singing Hills | Quiet Lands

const rev = (line: P[]) => [...line].reverse()
// A ring from pieces that each start where the last ended.
function ring(...pieces: P[][]): P[] {
  const out: P[] = []
  for (const piece of pieces) {
    const start = out.length ? 1 : 0
    if (out.length) {
      const [x, y] = out[out.length - 1]
      if (x !== piece[0][0] || y !== piece[0][1]) throw Error(`pieces do not meet at ${x},${y}`)
    }
    out.push(...piece.slice(start))
  }
  const [a, b] = [out[0], out[out.length - 1]]
  if (a[0] !== b[0] || a[1] !== b[1]) throw Error('ring is not closed')
  return out
}

// GeoJSON outer rings run counter-clockwise; these are drawn as plane polygons, where the winding does not matter
// to d3, but keep them counter-clockwise all the same.
function ccw(r: P[]): P[] {
  let area = 0
  for (let i = 0; i < r.length - 1; i++) area += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]
  return area < 0 ? rev(r) : r
}

const continent = ring(coastNorth, coastEast, coastSouthEast, coastSouthWest, coastWest)
const regions = {
  'northern-reaches': ring(coastNorth, rev(b1East), rev(b1MidEast), rev(b1Mid), rev(b1West)),
  'cerulean-coast': ring(b1West, b2, coastWest),
  'whispering-valley': ring(b1Mid, b4, coastSouthWest, rev(b2)),
  'singing-hills': ring(b1MidEast, b3, coastSouthEast, rev(b4)),
  'quiet-lands': ring(b1East, coastEast, rev(b3)),
}

// The waters: the frame less the continent, split at x = 400 km into the Endless Sea, which World Map.md puts
// along the west coast, and waters the vault does not name.
const frame: P = [1400, 1100]
const coastAll = continent.slice(0, -1)
const north = coastAll.findIndex(([x, y]) => x === 300 && y === 1040), south = coastAll.findIndex(([x, y]) => x === 380 && y === 70)
// Split the coast at the two points nearest x = 400 km on the north and south shores.
const westCoast = [...coastAll.slice(south), ...coastAll.slice(0, north + 1)] // from the south shore round the west to the north shore
const eastCoast = coastAll.slice(north, south + 1) // from the north shore round the east to the south shore
const endless = ring([[380, 70], [400, 0], [0, 0], [0, frame[1]], [400, frame[1]], [300, 1040]], rev(westCoast))
const open = ring([[300, 1040], [400, frame[1]], [frame[0], frame[1]], [frame[0], 0], [400, 0], [380, 70]], rev(eastCoast))

const name = (en: string, zh: string) => ({ en, zh })
const features = [
  { id: 'northern-reaches', name: name('Northern Reaches', '北境'), kind: 'land', ring: regions['northern-reaches'] },
  { id: 'cerulean-coast', name: name('Cerulean Coast', '蔚蓝海岸'), kind: 'land', ring: regions['cerulean-coast'] },
  { id: 'whispering-valley', name: name('Whispering Valley', '低语谷'), kind: 'land', ring: regions['whispering-valley'] },
  { id: 'singing-hills', name: name('Singing Hills', '歌唱丘陵'), kind: 'land', ring: regions['singing-hills'] },
  { id: 'quiet-lands', name: name('Quiet Lands', '静土'), kind: 'land', ring: regions['quiet-lands'] },
  { id: 'endless-sea', name: name('Endless Sea', '无尽之海'), kind: 'water', ring: endless },
  { id: 'unnamed-waters', name: name('Unnamed waters', '未命名海域'), kind: 'water', ring: open },
].map(f => ({
  type: 'Feature',
  properties: { id: f.id, name: f.name, kind: f.kind },
  geometry: { type: 'Polygon', coordinates: [ccw(km(f.ring))] },
}))

const out = {
  type: 'FeatureCollection',
  frame: { id: 'valdris-plane', shape: 'plane', unit: 'm', extent: [0, 0, frame[0] * 1000, frame[1] * 1000] },
  nature: 'illustrative',
  note: 'Drawn by open-worlds-atlas from the directions in World Map.md (Valdris vault, CC BY-SA 4.0). Not a map from the Valdris project.',
  license: 'CC BY-SA 4.0',
  features,
}
writeFileSync(new URL('../../worlds/valdris/map/regions.json', import.meta.url), JSON.stringify(out, null, 1) + '\n')
console.log(`valdris: ${features.length} regions`)
