// Builds what the site delivers for each world from worlds/<id>/: a content pack (entries, events, places,
// sources and the claims that tie them), checked with Orbcraft's validator and audit; its outline for the first
// screen and its chunks for entry pages (splitContentPack, contentPackManifest); the region partition as an
// encoded topology with levels of detail (orbcraft.regions); and the map's lines and sub-areas as records
// (orbcraft.records/v1). Inputs are never changed: refinement and simplification work on copies.
//
//   bun scripts/build-data.ts            writes public/data/
//   bun scripts/build-data.ts --dry      checks only
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import {
  auditContentPack, buildRegionTopology, coreProfile, createRegistry, checkRegionTopology, contentPackManifest, CONTENT_PACK_FORMAT,
  encodeRecords, encodeRegionTopology, outlineContentPack, rankRegionTopology, refineRegionLayer,
  serializeContentPack, splitContentPack, topologyStats, validateContentPack,
  type Claim, type ContentEntity, type ContentProfile, type ContentEvent, type ContentPack, type ContentRelation, type Region, type RegionLayer, type SourceRecord,
} from '@dajiaohuang/orbcraft/content'
import { modelProfile } from '@dajiaohuang/orbcraft/content/model'
import { fieldFacet, mergeSearchFacets, natureFacet, placementFacet, searchFacetsOf, type SearchFacets } from '@dajiaohuang/orbcraft/content/search-facets'
import {
  ENTITY_TYPE, WORLD_IDS, refOf, type DraftEntry, type DraftEvent, type DraftFile, type DraftPlace, type DraftRoute,
  type PlacedPoint, type SiteIndex, type WorldSpec,
} from '../src/data/types'
import { sourceFor } from '../src/data/sources'

const root = new URL('../', import.meta.url)
// The core and model profiles, open (the site's other types and attributes need no declaration), plus the two
// types that relations check: a faction is a group and a character a person.
const siteProfile: ContentProfile = {
  id: 'open-worlds', label: { en: 'Open Worlds Atlas', zh: '开放世界图集' },
  entityTypes: [
    { id: 'faction', label: { en: 'Faction', zh: '派系' }, extends: 'group' },
    { id: 'character', label: { en: 'Character', zh: '人物' }, extends: 'person' },
  ],
}
const REGISTRY = createRegistry([coreProfile, modelProfile, siteProfile], { open: true })
const dry = process.argv.includes('--dry')
const out = new URL('public/data/', root)
const generatedAt = '2026-12-11T00:00:00Z' // fixed, so that builds of the same inputs give the same bytes
const read = <T>(path: string): T => JSON.parse(readFileSync(new URL(path, root), 'utf8'))

const index: SiteIndex = { generatedAt, worlds: [] }
// Search filters (orbcraft.facets/v1, data/facets.json): each entry's claim natures (real-world data, from the setting,
// illustrative), its placement basis, whether it lists open questions, and its world; one table for both worlds.
const facetTables: SearchFacets[] = []
let failed = false
if (!dry) { rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true }) }

for (const id of WORLD_IDS) {
  const spec = read<WorldSpec>(`worlds/${id}/world.json`)
  const dir = `worlds/${id}/`
  const files = existsSync(new URL(dir + 'entries/', root))
    ? readdirSync(new URL(dir + 'entries/', root)).filter(f => f.endsWith('.json')).sort() : []
  const drafts = files.map(f => read<DraftFile>(`${dir}entries/${f}`))
  const entries: DraftEntry[] = drafts.flatMap(d => d.entries)
  const places: DraftPlace[] = drafts.flatMap(d => d.places ?? [])
  const events: DraftEvent[] = drafts.flatMap(d => d.events ?? [])
  const routes: DraftRoute[] = drafts.flatMap(d => d.routes ?? [])
  const placed: Record<string, PlacedPoint> = existsSync(new URL(dir + 'map/places.json', root)) ? read(`${dir}map/places.json`) : {}

  // Sources: the world's records, one per source it lists. A claim links to the record and names the file or page.
  const sources: SourceRecord[] = spec.sources.map(({ prefix: _p, fileUrl: _f, ...s }) => ({ ...s, authors: s.authors }))
  const claims: Claim[] = []
  const claim = (subject: string, c: { en: string, zh?: string, file: string, section?: string }, nature: Claim['nature'] = 'editorial') => {
    const src = sourceFor(spec, c.file)
    if (!src) throw Error(`${id}: no source for ${c.file}`)
    const cid = `${subject.split(':').slice(1).join('-') || subject.replace(/\//g, '-')}-${claims.filter(x => x.subject === subject).length + 1}`
    claims.push({
      id: `${id}:claim:${cid}`, subject, nature, confidence: 'high',
      statement: { en: c.en, zh: c.zh },
      // Where in the source: the file of the repository (the source record names the commit) and its section.
      links: [{ sourceId: src.source.id, relation: 'supports', ...(src.locator || c.section ? { locator: { kind: 'page', ...(src.locator ? { title: src.locator } : {}), ...(c.section ? { anchor: c.section } : {}) } } : {}) }],
    })
    return `${id}:claim:${cid}`
  }

  const seen = new Set<string>()
  const entities: ContentEntity[] = []
  const mappedRoutes = routes.filter(r => r.stops.length >= 2 && r.stops.every(stop => placed[stop]))
  const mappedRouteIds = new Set(mappedRoutes.map(r => r.id))
  const regionIds = new Set<string>()
  const layerSource = spec.map.regions ? read<any>(dir + spec.map.regions) : null
  for (const f of layerSource?.features ?? []) regionIds.add(f.properties.id)

  for (const e of entries) {
    if (seen.has(e.id)) throw Error(`${id}: duplicate id ${e.id}`)
    seen.add(e.id)
    const ref = refOf(id, e.id)
    const claimIds = e.claims.map(c => claim(ref, c, c.file === 'real-world' ? 'scientific' : 'editorial'))
    const at = placed[e.id]
    const entity: ContentEntity = {
      id: e.id, ref, type: ENTITY_TYPE[e.type] ?? 'concept', name: e.name, summary: e.summary, body: e.body,
      claims: claimIds,
      attributes: {
        kind: e.type,
        ...(mappedRouteIds.has(e.id) ? { mappedRoute: true } : {}),
        sources: e.sources.map(s => s.file),
        ...(e.related?.length ? { related: e.related.map(r => refOf(id, r)) } : {}),
        ...(e.pending?.length ? { pending: e.pending.join('\n') } : {}),
      },
      ...(e.aliases?.length ? { aliases: e.aliases } : {}),
      ...(e.region && regionIds.has(e.region) ? { regions: [`regionLayers/${id}-regions/${e.region}`] } : {}),
    }
    if (regionIds.has(e.id)) entity.regions = [`regionLayers/${id}-regions/${e.id}`]
    if (at) entity.places = [placeOf(spec, ref, e.name, at, claimIds)]
    entities.push(entity)
  }
  // Places without an entry of their own become small entries: their note is the summary.
  for (const p of places) {
    if (seen.has(p.id)) continue
    seen.add(p.id)
    const ref = refOf(id, p.id)
    const claimIds = [claim(ref, { ...p.note, file: p.file })]
    const at = placed[p.id]
    entities.push({
      id: p.id, ref, type: 'place', name: p.name, summary: p.note, claims: claimIds,
      attributes: { kind: 'place', placeKind: p.kind, sources: [p.file], ...(p.hint ? { hint: p.hint } : {}) },
      ...(p.region && regionIds.has(p.region) ? { regions: [`regionLayers/${id}-regions/${p.region}`] } : {}),
      ...(at ? { places: [placeOf(spec, ref, p.name, at, claimIds)] } : {}),
    })
  }

  // Events on the world's own calendar: axis value = epochOffset - year, so larger is older.
  const offset = spec.time?.epochOffset ?? 0
  const contentEvents: ContentEvent[] = events.map(ev => {
    const ref = `${id}:event:${ev.id}`
    const axis = offset - ev.year
    return {
      id: ev.id, ref, kind: 'chronicle', title: ev.name, summary: ev.note,
      time: { older: axis, younger: axis, basis: 'fictional', qualifier: 'exact', display: spec.time?.id },
      claims: [claim(ref, { ...ev.note, file: ev.file })],
      ...(ev.related?.length ? { participants: ev.related.filter(r => seen.has(r)).map(r => ({ ref: refOf(id, r), role: 'context' })) } : {}),
    } as ContentEvent
  })

  // The region partition: the source layer as drawn, refined for display when the world asks for it.
  const layers: RegionLayer[] = []
  let regionsFile: string | undefined, featuresFile: string | undefined
  if (layerSource) {
    const layer: RegionLayer = {
      id: `${id}-regions`, title: { en: `${spec.title.en}: parts`, zh: `${spec.title.zh}：分区` }, frame: spec.frame.id,
      regions: layerSource.features.map((f: any): Region => ({
        id: f.properties.id, name: f.properties.name, kind: f.properties.kind, geometry: f.geometry,
        ...(seen.has(f.properties.id) ? { ref: refOf(id, f.properties.id) } : {}),
      })),
      // A claim about the layer as a whole: its subject is the layer's reference (regionLayers/<id>, Orbcraft 0.16).
      claims: [claim(`regionLayers/${id}-regions`, { en: spec.map.note.en, zh: spec.map.note.zh, file: spec.map.source ?? spec.sources[0].id }, spec.map.regionsNature === 'scientific' ? 'scientific' : 'illustrative')],
    }
    const problems = checkRegionTopology(layer)
    if (problems.length) { console.error(`${id}: source layer topology`, problems.slice(0, 5)); failed = true }
    let display = layer
    if (spec.map.refine) {
      // The frame's own edge stays straight: it is the edge of the map, not a coast or a border.
      const [ex0, ey0, ex1, ey1] = spec.frame.extent ?? [NaN, NaN, NaN, NaN]
      const onFrame = (p: number[]) => p[0] === ex0 || p[0] === ex1 || p[1] === ey0 || p[1] === ey1
      const refined = refineRegionLayer(layer, {
        ...spec.map.refine, maxDeviation: spec.map.refine.maxSegment * 4,
        lock: edge => onFrame(edge.a) && onFrame(edge.b) && (edge.a[0] === edge.b[0] || edge.a[1] === edge.b[1]),
      })
      display = refined.layer
      console.log(`${id}: refined ${JSON.stringify(refined.stats)}`)
    }
    const topology = buildRegionTopology(display)
    const unit = spec.frame.shape === 'plane' ? 1000 : 0.001 // a kilometre, or about 100 m in degrees
    const detail = rankRegionTopology(topology, [unit * 0.5, unit * 2, unit * 8, unit * 32])
    const bytes = encodeRegionTopology(topology, { detail, digits: spec.frame.shape === 'plane' ? 0 : 5 })
    const stats = topologyStats(topology)
    console.log(`${id}: ${layer.regions.length} regions, ${stats.arcs} arcs, ${stats.points} points, ${bytes.length} B encoded`)
    layers.push(layer)
    regionsFile = `data/${id}/regions.bin`
    if (!dry) { mkdirSync(new URL(`${id}/`, out), { recursive: true }); writeFileSync(new URL(`${id}/regions.bin`, out), bytes) }
  }

  // Lines and points that are not a partition: routes between placed stops, as records.
  const lineRecords = mappedRoutes.map(r => ({
    id: r.id, kind: 'route', name: r.name, note: r.note,
    geometry: { type: 'LineString' as const, coordinates: r.stops.map(stop => placed[stop].at) },
  }))
  if (lineRecords.length) {
    const bytes = encodeRecords(lineRecords, { digits: spec.frame.shape === 'plane' ? 0 : 5 })
    featuresFile = `data/${id}/features.bin`
    if (!dry) writeFileSync(new URL(`${id}/features.bin`, out), bytes)
  }

  // Relations: an entry lies in its region (located-in), and the links writers gave (related-to). Both rest on
  // the entry's own claims.
  const relations: ContentRelation[] = []
  const byRef = new Map(entities.map(e => [e.ref, e]))
  for (const e of entities) {
    const region = e.regions?.[0]?.split('/').pop()
    if (region && region !== e.id && byRef.has(refOf(id, region))) {
      relations.push({ id: `${e.id}--in--${region}`, type: 'located-in', from: e.ref, to: refOf(id, region), claims: e.claims.slice(0, 1) })
    }
    for (const r of (e.attributes?.related as string[] | undefined) ?? []) {
      if (byRef.has(r)) relations.push({ id: `${e.id}--rel--${r.slice(r.lastIndexOf(':') + 1)}`, type: 'related-to', from: e.ref, to: r, claims: e.claims.slice(0, 1) })
    }
  }

  const pack: ContentPack = {
    format: CONTENT_PACK_FORMAT, id: `open-worlds-atlas/${id}`, version: '0.1.0', producer: 'open-worlds-atlas',
    generatedAt, license: spec.license.content, title: spec.title, world: id,
    ...(spec.time ? { timeAxis: spec.time } : {}),
    frames: [spec.frame], sources, claims, entities, relations, events: contentEvents,
    ...(layers.length ? { regionLayers: layers } : {}),
  }
  // The core validation and Orbcraft's model (claim locators, placements) in one registry; open, so the site's own
  // entity types and attributes need no declaration.
  const problems = validateContentPack(pack, { registry: REGISTRY })
  if (problems.length) { console.error(`${id}: pack problems`, problems.slice(0, 10)); failed = true }
  const audit = auditContentPack(pack, { registry: REGISTRY })
  const serious = audit.issues.filter(i => i.severity === 'error')
  console.log(`${id}: ${entities.length} entities, ${contentEvents.length} events, ${claims.length} claims, audit ${audit.issues.length} notes (${serious.length} errors)`)
  if (serious.length) { console.error(serious.slice(0, 10)); failed = true }

  facetTables.push(searchFacetsOf(pack, [natureFacet, placementFacet,
    fieldFacet('open', 'attributes.pending', { on: ['entity'], present: 'open' }), fieldFacet('world', () => id, { on: ['entity'] })]))

  // Delivery: the outline (names, kinds, summaries, places) for lists, search and the map; the full items in
  // chunks of about twelve entries, found through the manifest's index.
  const outline = outlineContentPack(pack, { regions: false })
  const order = entities.map(e => e.id)
  const chunks = splitContentPack(pack, {
    chunkOf: item => item.kind === 'entity' ? `e${Math.floor(order.indexOf(item.id) / 12)}`
      : item.kind === 'event' ? 'events' : item.kind === 'regionLayer' ? 'map'
      : item.kind === 'source' || item.kind === 'claim' || item.kind === 'relation' ? null : undefined,
  })
  const manifest = await contentPackManifest(chunks, { index: true })
  if (!dry) {
    mkdirSync(new URL(`${id}/chunks/`, out), { recursive: true })
    writeFileSync(new URL(`${id}/outline.json`, out), JSON.stringify(outline))
    for (const [key, chunk] of chunks) writeFileSync(new URL(`${id}/chunks/${key}.json`, out), serializeContentPack(chunk))
    writeFileSync(new URL(`${id}/manifest.json`, out), JSON.stringify(manifest))
    // The whole pack, for people who want the data rather than the site.
    writeFileSync(new URL(`${id}/pack.json`, out), serializeContentPack(pack, 1))
  }
  index.worlds.push({
    id, title: spec.title, tagline: spec.tagline, license: spec.license, attribution: spec.attribution,
    map: (({ refine: _r, ...m }) => m)(spec.map),
    ...(spec.time ? { time: spec.time } : {}),
    frame: spec.frame,
    counts: { entries: entries.length, events: contentEvents.length, places: places.length, regions: layers[0]?.regions.length ?? 0 },
    files: { outline: `data/${id}/outline.json`, manifest: `data/${id}/manifest.json`, regions: regionsFile, features: featuresFile },
  })
}

if (!dry) writeFileSync(new URL('index.json', out), JSON.stringify(index))
if (!dry) writeFileSync(new URL('facets.json', out), JSON.stringify(mergeSearchFacets(...facetTables)))
if (failed) process.exit(1)

// A place on the map and how its position was arrived at (Orbcraft Placement): real-world coordinates are
// measured; a position on an authored map is inferred from the directions the setting gives (the note says which).
function placeOf(spec: WorldSpec, ref: string, label: ContentEntity['name'], at: PlacedPoint, claimIds: string[]) {
  const measured = at.nature === 'scientific'
  return {
    kind: 'place' as const, position: at.at, label, ref, frame: spec.frame.id,
    placement: { basis: measured ? 'measured' : 'inferred', ...(at.note ? { note: { en: at.note } } : {}), ...(measured ? { claims: claimIds } : {}) },
    claims: measured ? claimIds : [],
  }
}
