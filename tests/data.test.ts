// What the build delivers: every world decodes, its partition is seamless, every outline entity resolves to a
// chunk, and links between entries point to entries that exist.
import { describe, expect, test } from 'bun:test'
import { existsSync, readFileSync } from 'node:fs'
import { checkRegionTopology, decodeRecords, decodeRegionTopology, topologyToLayers, validateContentPack, type ContentPack, type PackManifest } from '@dajiaohuang/orbcraft/content'
import { href, parse } from '../src/app/route'
import { sourceFor } from '../src/data/sources'
import type { SiteIndex, WorldSpec } from '../src/data/types'

const data = new URL('../public/data/', import.meta.url)
const json = <T>(p: string): T => JSON.parse(readFileSync(new URL(p, data), 'utf8'))
if (!existsSync(new URL('index.json', data))) throw Error('run `bun scripts/build-data.ts` first')
const index = json<SiteIndex>('index.json')

describe.each(index.worlds.map(w => [w.id, w] as const))('%s', (id, world) => {
  const outline = json<ContentPack>(`${id}/outline.json`)
  const manifest = json<PackManifest>(`${id}/manifest.json`)
  test('pack validates', () => expect(validateContentPack(json<ContentPack>(`${id}/pack.json`))).toEqual([]))
  test('every entity and event of the outline is in a chunk that has it', () => {
    for (const item of [...outline.entities ?? [], ...outline.events ?? []]) {
      const chunk = manifest.index?.[item.ref]
      expect(chunk).toBeDefined()
      const pack = json<ContentPack>(`${id}/chunks/${chunk!.slice(chunk!.lastIndexOf('#') + 1)}.json`)
      expect([...pack.entities ?? [], ...pack.events ?? []].some(x => x.ref === item.ref)).toBe(true)
    }
  })
  test('related links resolve', () => {
    const refs = new Set((outline.entities ?? []).map(e => e.ref))
    for (const e of outline.entities ?? []) for (const r of (e.attributes?.related as string[] | undefined) ?? []) expect(refs.has(r)).toBe(true)
  })
  test('the map decodes into a seamless partition', () => {
    if (!world.files.regions) return expect(world.map.kind).toBe('none')
    const { topology, detail } = decodeRegionTopology(new Uint8Array(readFileSync(new URL(world.files.regions.slice(5), data))))
    const [layer] = topologyToLayers(topology)
    expect(layer.regions.length).toBe(world.counts.regions)
    expect(checkRegionTopology(layer)).toEqual([])
    expect(detail?.tolerances.length).toBeGreaterThan(1)
  })
  test('routes decode as lines', () => {
    if (!world.files.features) return
    const records = decodeRecords(new Uint8Array(readFileSync(new URL(world.files.features.slice(5), data))))
    for (const r of records) expect(r.geometry?.type).toBe('LineString')
  })
  test('placed entities lie inside the frame', () => {
    for (const e of outline.entities ?? []) for (const p of e.places ?? []) {
      const [x, y] = p.position
      if (world.frame.shape === 'plane') {
        const [x0, y0, x1, y1] = world.frame.extent!
        expect(x >= x0 && x <= x1 && y >= y0 && y <= y1).toBe(true)
      } else expect(Math.abs(x) <= 180 && Math.abs(y) <= 90).toBe(true)
    }
  })
})

test('routes round-trip', () => {
  for (const path of ['/', '/about', '/valdris', '/valdris/map', '/elegor/timeline', '/grayshore/entries/alcatraz']) {
    expect(href(parse(path))).toBe(path)
  }
  expect(parse('/nowhere').page).toBe('missing')
})

test('source files map to the pages they came from', () => {
  const elegor = JSON.parse(readFileSync(new URL('../worlds/elegor/world.json', import.meta.url), 'utf8')) as WorldSpec
  expect(sourceFor(elegor, 'elegor/history_ages_modern-age.html.txt')?.url).toBe('https://lore.elegor.world/history/ages/modern-age')
  expect(sourceFor(elegor, 'elegor/main_license.html.txt')?.url).toBe('https://elegor.world/license')
  const valdris = JSON.parse(readFileSync(new URL('../worlds/valdris/world.json', import.meta.url), 'utf8')) as WorldSpec
  expect(sourceFor(valdris, 'valdris/World Map.md')?.url).toContain('/World%20Map.md')
})
