// Serves dist/ as vercel.json does: /assets and /data from <dir>-br when the request accepts Brotli (with
// Content-Encoding: br), else from <dir>-identity; the site's routes answer with index.html.
//
//   bun scripts/serve.ts [port] [dir]
import { existsSync, statSync } from 'node:fs'
import { join } from 'node:path'

const dist = process.argv[3] ? join(process.cwd(), process.argv[3]) : join(import.meta.dir, '..', 'dist')
const port = Number(process.argv[2] ?? 4317)
const types: Record<string, string> = { js: 'text/javascript', css: 'text/css', json: 'application/json', html: 'text/html; charset=utf-8', bin: 'application/octet-stream' }
const file = (p: string) => existsSync(p) && statSync(p).isFile() ? p : null

Bun.serve({
  port,
  fetch(req) {
    const url = new URL(req.url)
    const path = decodeURIComponent(url.pathname)
    const br = /\bbr\b/.test(req.headers.get('accept-encoding') ?? '')
    const m = /^\/(assets|data)\/(.+\.(js|css|json))$/.exec(path)
    let found: string | null = null, encoded = false
    if (m) {
      if (br && (found = file(join(dist, `${m[1]}-br`, m[2])))) encoded = true
      else found = file(join(dist, `${m[1]}-identity`, m[2])) ?? file(join(dist, m[1], m[2]))
    } else found = file(join(dist, path))
    if (!found && !/\.\w+$/.test(path)) found = join(dist, 'index.html')
    if (!found) return new Response('not found', { status: 404 })
    const ext = found.split('.').pop()!
    const headers: Record<string, string> = { 'content-type': types[ext] ?? 'application/octet-stream', vary: 'accept-encoding' }
    if (encoded) headers['content-encoding'] = 'br'
    headers['cache-control'] = path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache'
    return new Response(Bun.file(found), { headers })
  },
})
console.log(`http://localhost:${port}/`)
