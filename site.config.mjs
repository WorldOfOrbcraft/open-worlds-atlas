// The site kit's configuration (Orbcraft ./site, `orbcraft-site`): the first-screen size (`orbcraft-site size`, printed),
// vercel.json (`bun run vercel`), precompression with exactly the extensions those rules serve (`orbcraft-site
// precompress`, run by `bun run build`), serving as Vercel would (`bun run serve`), smoke tests in headless Chrome
// (`bun run smoke`), and checks (`bun run site:check`: vercel.json, .vercelignore, docs/licensing.md).
import { defineSite } from '@dajiaohuang/orbcraft/site'

const worlds = 'grayshore|valdris'

export default defineSite({
  // `orbcraft-site size` (run by `bun run build`): what index.html loads at once, its scripts and their static imports
  // plus the stylesheets, at Brotli 11, printed. No budget: sizes do not block (2026-12-15).
  firstScreen: { from: 'html' },
  vercel: {
    buildCommand: 'bun run build',
    // /assets: hashed names, immutable. /data: the packs and maps, unhashed names, revalidated on every visit.
    precompressed: ['/assets', { path: '/data', hashed: false }],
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
      // The filters (orbcraft 0.26 facets): real-world data lists Grayshore's real places; adding Valdris leaves none.
      { path: '/search', name: 'search-filters', selector: '.facets', viewports: ['desktop'], steps: [
        { name: 'tick real-world data', kind: 'click', target: '.facets fieldset[data-facet="nature"] label:has-text("real-world data") input' },
        { name: 'real places listed', kind: 'expect', target: '.entries li', count: { min: 3 } },
        { name: 'they are Grayshore\'s', kind: 'expect', target: '.entries', text: 'Golden Gate' },
        { name: 'tick Valdris', kind: 'click', target: '.facets fieldset[data-facet="world"] label:has-text("Valdris") input' },
        { name: 'none left', kind: 'expect', target: 'main', text: 'Nothing found' },
      ] },
      { path: '/grayshore', text: 'Grayshore' },
    ],
    waitUntil: 'networkidle',
    // Fixed views of the upgrade check (orbcraft 0.25 baselines): `bun run smoke --baseline` stores each route's ready
    // view the first time and compares later runs pixel by pixel (a channel moved by more than 24 of 255 counts; more
    // than 0.2 % of the pixels fails, with a picture of the difference in .local/baseline/diff); after a change that is
    // meant, `bun run smoke --baseline --update-baseline`. The baselines are local (.local/ is not committed).
    baseline: { dir: '.local/baseline', threshold: 24, maxRatio: 0.002 },
  },
})
