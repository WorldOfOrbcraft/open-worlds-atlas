// Writes vercel.json: Brotli rewrites for the precompressed /assets and /data (Orbcraft vercelBrotliRoutes, the
// same js|css|json the build moves), long caching for hashed assets only, no-cache for index.html and the data
// (unhashed names), and the site's routes to index.html.
//
//   bun scripts/vercel-config.ts
import { writeFileSync } from 'node:fs'
import { vercelBrotliRoutes } from '@dajiaohuang/orbcraft/bundler'

const extensions = ['js', 'css', 'json']
const assets = vercelBrotliRoutes({ path: '/assets', extensions })
const data = vercelBrotliRoutes({ path: '/data', extensions, cacheControl: 'public, max-age=0, must-revalidate' })
const config = {
  $schema: 'https://openapi.vercel.sh/vercel.json',
  framework: 'vite',
  installCommand: 'bun install --frozen-lockfile',
  buildCommand: 'bun run build',
  rewrites: [
    ...assets.rewrites, ...data.rewrites,
    { source: '/about', destination: '/index.html' },
    { source: '/search', destination: '/index.html' },
    { source: '/:world(grayshore|valdris|elegor)', destination: '/index.html' },
    { source: '/:world(grayshore|valdris|elegor)/:rest*', destination: '/index.html' },
  ],
  headers: [
    ...assets.headers, ...data.headers,
    { source: '/data/(.*)\\.bin', headers: [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }] },
    { source: '/', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
    { source: '/index.html', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
  ],
}
writeFileSync(new URL('../vercel.json', import.meta.url), JSON.stringify(config, null, 2) + '\n')
console.log(`vercel.json: ${config.rewrites.length} rewrites, ${config.headers.length} header rules`)
