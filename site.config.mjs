// The site kit's configuration (Orbcraft ./site, `orbcraft-site`): vercel.json is written from it
// (`bun run vercel`), the build is precompressed with exactly the extensions those rules serve
// (`orbcraft-site precompress`, run by `bun run build`), served as Vercel would (`bun run serve`), smoke-tested
// in headless Chrome (`bun run smoke`), and checked (`bun run site:check`: vercel.json, .vercelignore,
// docs/licensing.md).
import { defineSite } from '@dajiaohuang/orbcraft/site'

const worlds = 'grayshore|valdris'

export default defineSite({
  vercel: {
    buildCommand: 'bun run build',
    // /assets: hashed names, immutable. /data: the packs and maps, unhashed names, revalidated on every visit.
    precompressed: ['/assets', { path: '/data', hashed: false }],
    // /data is a precompressed folder already (no-cache, never the fallback); listing it again as a data folder
    // would write its no-cache rule twice.
    data: [],
    // The app's routes only; any other path is a 404 rather than the page.
    spa: ['/about', '/search', `/:world(${worlds})`, `/:world(${worlds})/:rest*`],
  },
  routes: [
    '/', '/about', '/search', '/grayshore', '/grayshore/map', '/valdris', '/valdris/map',
    '/valdris/entries/grimhaven', '/valdris/timeline',
  ],
  smoke: {
    routes: [
      { path: '/', selector: 'main' },
      { path: '/valdris', text: 'Valdris' },
      { path: '/valdris/map', mark: 'map-drawn', canvas: true },
      { path: '/grayshore/map', mark: 'map-drawn', canvas: true },
      { path: '/valdris/entries/grimhaven', selector: 'main h1' },
      { path: '/valdris/timeline', selector: 'main' },
      { path: '/search?q=%E7%81%AF%E5%A1%94', name: 'search', selector: 'main' },
    ],
    waitUntil: 'networkidle',
  },
})
