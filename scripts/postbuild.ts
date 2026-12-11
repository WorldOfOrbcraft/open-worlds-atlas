// After vite build: checks the first-screen budget (the entry chunk and every chunk it imports statically, Brotli
// at quality 11, at most 160 KB) and writes dist/budget.json with the numbers. Precompression for Vercel follows
// in `orbcraft-site precompress` (site.config.mjs), with the extensions vercel.json serves.
import { readFileSync, writeFileSync } from 'node:fs'
import { brotliCompressSync, constants } from 'node:zlib'

const dist = new URL('../dist/', import.meta.url)
const html = readFileSync(new URL('index.html', dist), 'utf8')
const entry = /<script type="module" crossorigin src="\/(assets\/[^"]+\.js)"/.exec(html)?.[1]
if (!entry) throw Error('no entry script in dist/index.html')
const css = [...html.matchAll(/<link rel="stylesheet" crossorigin href="\/(assets\/[^"]+\.css)"/g)].map(m => m[1])
const preloads = [...html.matchAll(/<link rel="modulepreload" crossorigin href="\/(assets\/[^"]+\.js)"/g)].map(m => m[1])
// Static imports of the entry, followed through the chunks.
const seen = new Set<string>()
const visit = (file: string) => {
  if (seen.has(file)) return
  seen.add(file)
  const code = readFileSync(new URL(file, dist), 'utf8')
  for (const m of code.matchAll(/(?:^|[;\n])\s*import\s*(?:[\w${},\s*]+from\s*)?["']\.\/([^"']+\.js)["']/g)) visit('assets/' + m[1])
}
visit(entry)
preloads.forEach(visit)
const br = (file: string) => brotliCompressSync(readFileSync(new URL(file, dist)), { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }).length
const js = [...seen].map(f => ({ file: f, brotli: br(f) }))
const first = js.reduce((s, f) => s + f.brotli, 0)
const styles = css.reduce((s, f) => s + br(f), 0)
const budget = { firstScreenJsBrotli: first, limit: 160 * 1024, files: js, cssBrotli: styles }
writeFileSync(new URL('budget.json', dist), JSON.stringify(budget, null, 1))
console.log(`first screen: ${js.length} scripts, ${(first / 1024).toFixed(1)} KB brotli (+ css ${(styles / 1024).toFixed(1)} KB)`)
if (first > budget.limit) { console.error('first-screen JS over 160 KB brotli'); process.exit(1) }

