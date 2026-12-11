// Recreates .sources/ (not in git): the two setting repositories at the commits the entries were written from,
// and the Natural Earth files the Grayshore map is cut from. Writers and the copy check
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

// Natural Earth, at the commit the Grayshore map was cut from.
const ne = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/ca96624a56bd078437bca8184e78163e5039ad19/geojson/'
for (const f of ['ne_10m_land.geojson', 'ne_10m_minor_islands.geojson']) {
  if (existsSync(path(f))) continue
  const res = await fetch(ne + f)
  if (!res.ok) throw Error(`${f}: ${res.status}`)
  writeFileSync(path(f), new Uint8Array(await res.arrayBuffer()))
}
console.log('.sources/ ready')
