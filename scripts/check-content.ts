// Checks the reviewed entries of every world (worlds/<id>/entries/*.json), or the drafts when given --drafts:
// shape, both languages, unique ids, links that resolve, regions the map has, sources the world lists, and that
// no passage is copied from a source: any run of 12 words an entry shares with the source files is reported.
//
//   bun scripts/check-content.ts [--drafts]
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { sourceFor } from '../src/data/sources'
import { ENTRY_KINDS, WORLD_IDS, type DraftFile, type PlacedPoint, type WorldSpec } from '../src/data/types'

const root = new URL('../', import.meta.url)
const drafts = process.argv.includes('--drafts')
const read = <T>(path: string): T => JSON.parse(readFileSync(new URL(path, root), 'utf8'))
const problems: string[] = []
const RUN = 12

const words = (text: string) => text.toLowerCase().replace(/[*_#>`\[\]()]/g, ' ').split(/[^a-z0-9'’-]+/).filter(Boolean)
const sourceText = new Map<string, Set<string>>()
function shingles(file: string): Set<string> | null {
  if (sourceText.has(file)) return sourceText.get(file)!
  const url = new URL(`.sources/${file}`, root)
  if (!existsSync(url)) return null
  const w = words(readFileSync(url, 'utf8'))
  const set = new Set<string>()
  for (let i = 0; i + RUN <= w.length; i++) set.add(w.slice(i, i + RUN).join(' '))
  sourceText.set(file, set)
  return set
}

let total = 0
for (const id of WORLD_IDS) {
  const spec = read<WorldSpec>(`worlds/${id}/world.json`)
  const dir = drafts ? `content-drafts/${id}/` : `worlds/${id}/entries/`
  if (!existsSync(new URL(dir, root))) continue
  const files = readdirSync(new URL(dir, root)).filter(f => f.endsWith('.json'))
  const all = files.map(f => [f, read<DraftFile>(dir + f)] as const)
  const ids = new Set<string>()
  const regionIds = new Set<string>(spec.map.regions ? read<any>(`worlds/${id}/${spec.map.regions}`).features.map((f: any) => f.properties.id) : [])
  const placed: Record<string, PlacedPoint> = existsSync(new URL(`worlds/${id}/map/places.json`, root)) ? read(`worlds/${id}/map/places.json`) : {}
  for (const [f, d] of all) {
    if (d.world !== id) problems.push(`${id}/${f}: world is ${d.world}`)
    // Entries must be unique; a place or event may share an entry's id (places with an entry are folded into it,
    // events have refs of their own).
    for (const e of d.entries) {
      if (ids.has(e.id)) problems.push(`${id}: duplicate entry id ${e.id}`)
      ids.add(e.id)
    }
  }
  for (const [, d] of all) for (const p of d.places ?? []) ids.add(p.id)
  for (const [f, d] of all) {
    for (const e of d.entries) {
      total++
      const where = `${id}/${f}#${e.id}`
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(e.id)) problems.push(`${where}: id is not kebab-case`)
      if (!ENTRY_KINDS[e.type]) problems.push(`${where}: unknown type ${e.type}`)
      for (const [k, t] of Object.entries({ name: e.name, summary: e.summary, body: e.body })) {
        if (!t?.en?.trim() || !t?.zh?.trim()) problems.push(`${where}: ${k} lacks en or zh`)
      }
      if (!/[一-鿿]/.test(e.body?.zh ?? '')) problems.push(`${where}: zh body has no Chinese`)
      if (e.region && !regionIds.has(e.region) && spec.map.kind !== 'none') problems.push(`${where}: region ${e.region} is not on the map`)
      for (const r of e.related ?? []) if (!ids.has(r)) problems.push(`${where}: related ${r} does not resolve`)
      if (!e.claims?.length) problems.push(`${where}: no claims`)
      for (const c of e.claims ?? []) {
        if (c.file === 'real-world') continue
        if (!sourceFor(spec, c.file)) problems.push(`${where}: claim source ${c.file} is not a source of ${id}`)
        if (!c.en || !c.zh) problems.push(`${where}: claim lacks en or zh`)
      }
      // Copying: a run of RUN words shared with any source file the entry names.
      const body = words(e.body.en)
      for (const s of e.sources) {
        const set = shingles(s.file)
        if (!set) { if (s.file !== 'real-world') problems.push(`${where}: source file ${s.file} not found under .sources/`); continue }
        for (let i = 0; i + RUN <= body.length; i++) {
          const run = body.slice(i, i + RUN).join(' ')
          if (set.has(run)) { problems.push(`${where}: shares ${RUN} words with ${s.file}: "${run}"`); break }
        }
      }
    }
    for (const p of d.places ?? []) if (p.region && !regionIds.has(p.region) && p.region !== 'sea' && spec.map.kind !== 'none') problems.push(`${id}/${f}#${p.id}: region ${p.region} is not on the map`)
  }
  for (const key of Object.keys(placed)) if (!ids.has(key)) problems.push(`${id}: map/places.json places ${key}, which no entry or place has`)
}

console.log(`${total} entries checked${drafts ? ' (drafts)' : ''}`)
if (problems.length) { console.log(problems.join('\n')); process.exit(1) }
