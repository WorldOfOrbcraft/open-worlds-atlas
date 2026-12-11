// Recreates .sources/ (not in git): the two setting repositories at the commits the entries were written from,
// the Elegor pages as text, and the Natural Earth files the Grayshore map is cut from. Writers and the copy check
// in check-content read these files; the site build does not need them.
//
//   bun scripts/fetch-sources.ts
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'

const dir = new URL('../.sources/', import.meta.url)
const path = (p: string) => decodeURIComponent(new URL(p, dir).pathname).replace(/^\/([A-Za-z]:)/, '$1')
mkdirSync(dir, { recursive: true })

const repos = [
  ['grayshore', 'https://github.com/filiph/grayshore', 'c57024cbf6894bfed3083014211b89684109ff9d'],
  ['valdris', 'https://github.com/offendingcommit/valdris', 'd6f34e37df54aed4c37dd8d251289d7ce3b3139a'],
]
for (const [name, url, commit] of repos) {
  if (!existsSync(path(name))) execFileSync('git', ['clone', '--quiet', url, path(name)], { stdio: 'inherit' })
  execFileSync('git', ['-C', path(name), 'fetch', '--quiet', 'origin', commit], { stdio: 'inherit' })
  execFileSync('git', ['-C', path(name), 'checkout', '--quiet', commit], { stdio: 'inherit' })
}

// Elegor: main_<page> is elegor.world/<page>, any other a_b is lore.elegor.world/a/b. Fetched one at a time with
// a pause: the pages are read for reference (see docs/licensing.md on the site's content signals).
const main = ['index', 'license', 'faq', 'about', 'setting', 'elegor']
const lore = ['', 'world', 'life', 'history', 'nexus', 'divinity', 'societies', 'glossary',
  'history/ages/age-of-faith', 'history/ages/age-of-severance', 'history/ages/age-of-resurgence', 'history/ages/modern-age',
  'history/ages/contemporary-age', 'history/ages/age-of-faith/eras/the-warmongering-era',
  'nexus/magic/psionic', 'nexus/magic/natural', 'nexus/magic/occult', 'nexus/magic/divine', 'societies/arc-syndicate',
  'life/effectus/naturaelis/laynics/awokenkind', ...['orcs', 'trows', 'humans', 'dwarves', 'piros-elves', 'umbral-elves', 'elves'].map(s => `life/effectus/naturaelis/laynics/awokenkind/${s}`),
  'life/devarra/devagenai/devacheos/paymonkin/asarkai', 'life/devarra/devagenai/devacheos/paymonkin/zaergarai', 'life/devarra/darukin']
mkdirSync(path('elegor/'), { recursive: true })
const text = (html: string) => html.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '\n')
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&nbsp;/g, ' ')
  .split('\n').map(l => l.trim()).filter(Boolean).join('\n')
const pages: [string, string][] = [
  ...main.map(p => [`main_${p}`, `https://elegor.world/${p === 'index' ? '' : p}`] as [string, string]),
  ...lore.map(p => [p ? p.split('/').join('_') : 'lore_index', `https://lore.elegor.world/${p}`] as [string, string]),
]
for (const [name, url] of pages) {
  const res = await fetch(url, { headers: { 'user-agent': 'open-worlds-atlas source fetch' } })
  if (!res.ok) { console.warn(`${url}: ${res.status}`); continue }
  writeFileSync(path(`elegor/${name}.html.txt`), text(await res.text()))
  await new Promise(r => setTimeout(r, 2000))
}

// Natural Earth, at the commit the Grayshore map was cut from.
const ne = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/ca96624a56bd078437bca8184e78163e5039ad19/geojson/'
for (const f of ['ne_10m_land.geojson', 'ne_10m_minor_islands.geojson']) {
  if (existsSync(path(f))) continue
  const res = await fetch(ne + f)
  if (!res.ok) throw Error(`${f}: ${res.status}`)
  writeFileSync(path(f), new Uint8Array(await res.arrayBuffer()))
}
console.log('.sources/ ready')
