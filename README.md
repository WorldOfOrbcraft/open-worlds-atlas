# Open Worlds Atlas · 开放世界图集

An unofficial, non-commercial, bilingual (English and Chinese) atlas of two openly licensed fantasy worlds.
One site shell serves both, and switching between them never reloads the page.

| World | Licence | Source | Map |
| --- | --- | --- | --- |
| **Grayshore** 灰岸 | CC0 | [filiph/grayshore](https://github.com/filiph/grayshore) | Real San Francisco Bay coastline (Natural Earth), divided into parts by this site |
| **Valdris** 瓦尔德里斯 | CC BY-SA 4.0 | [offendingcommit/valdris](https://github.com/offendingcommit/valdris) | Illustrative plane map drawn by this site from the vault's directions |

The repository also serves as a public example for [Orbcraft](https://github.com/WorldOfOrbcraft/orbcraft) 0.26.0:
a small site that uses the library's content packs, region topology, encodings and map drawing instead of
writing its own, and that you can copy to start a new world atlas (see below).

Licences: the code is MIT ([LICENSE](LICENSE)). Each world's content keeps its own licence in
`worlds/<id>/LICENSE.md`, and this site's text and maps for that world are shared under the same terms. The
licensing check is in [docs/licensing.md](docs/licensing.md).

## Layout

```
worlds/<id>/                one directory per world, and nothing else from that world lives elsewhere
  world.json                title, tagline, licence, attribution, sources, coordinate frame, calendar, map settings
  LICENSE.md                the world's licence and attribution, and the licence of this site's version
  entries/*.json            reviewed entries, places, events and routes (format: src/data/types.ts, DraftFile)
  map/regions.json          the region partition as drawn (GeoJSON features with id, bilingual name, kind)
  map/places.json           where entries sit on the map, each marked scientific or illustrative
scripts/
  build-data.ts             worlds/ → public/data/: content pack, outline, chunks, manifest, encoded map
  check-content.ts          shape, both languages, links, sources, and the copy check (12-word runs)
  maps/valdris.ts           authors Valdris' coarse map (plane frame, metres)
  maps/grayshore.ts         cuts the Bay Area from Natural Earth and divides it into parts
  fetch-sources.ts          recreates .sources/ (setting repositories at pinned commits, Natural Earth)
site.config.mjs             the site kit (orbcraft-site): first-screen size, vercel.json, precompression, serve, smoke, checks
src/
  app/                      the shell, routes (History API) and pages; imports no Orbcraft drawing code
  map/MapPage.tsx           the map (lazy chunk): createRegionPainter, featurePaths, graticule, scaleBar
  data/                     types and loaders shared by the scripts and the site
content-drafts/WRITERS.md   the brief the drafting agents worked from
tests/                      data checks and browser interaction tests
```

## Commands

```sh
bun install --frozen-lockfile
bun run check        # typecheck, content check, data build dry run, vercel.json up to date, orbcraft-site check
bun run build        # data, site, first-screen size (orbcraft-site size, printed) and precompression → dist/
bun run test         # data tests and headless-Chrome interaction tests (needs a build and Chrome)
bun run smoke        # every route at desktop and phone size in headless Chrome (orbcraft-site smoke)
bun run serve        # serve dist/ as vercel.json says, on a free port (orbcraft-site serve)
bun run dev          # Vite dev server (run `bun run data` first)
bun run sources      # recreate .sources/ for writing or for the copy check
bun run maps         # redraw worlds/*/map/regions.json (Grayshore needs .sources/)
```

## What comes from Orbcraft

| Need | Orbcraft | Where |
| --- | --- | --- |
| Worlds, frames, calendars, entities, events, claims with `nature` (scientific / editorial / illustrative) | `/content` content packs | `scripts/build-data.ts` |
| Pack validation and audit | `validateContentPack`, `auditContentPack` with `createRegistry([coreProfile, modelProfile, siteProfile], {open: true})` (the site's profile declares only the types relations check) | build, tests |
| First-screen outline and on-demand entry chunks | `outlineContentPack`, `splitContentPack`, `contentPackManifest` | build, `src/data/load.ts` |
| Seamless partitions | `checkRegionTopology`, `snapRegionLayer` | `scripts/maps/grayshore.ts`, build |
| Illustrative coast detail on an authored map | `refineRegionLayer` (frame edges locked) | build (Valdris) |
| Arc topology, levels of detail, binary encoding | `buildRegionTopology`, `rankRegionTopology`, `encodeRegionTopology` / `decodeRegionTopology` | build, map |
| Lines that are not a partition (trade routes) | `encodeRecords` / `decodeRecords` (orbcraft.records/v1) | build, map |
| Drawing, picking, culling to the view | `createRegionPainter`, `featurePaths`, `visiblePointProjector`, `/overlays/pick` | map |
| Region, place and graticule labels in one layout, markers kept clear | `/labels` `createMapLabels` (`regions` from the painter, `graticule`, points with `marker`), `drawMapLabel` | map |
| Sphere and plane projections | `createProjection`, `panCamera`, `zoomCamera`, `planeFrameProjection` | map |
| Graticule that follows the view, scale bar | `/guides` `viewGraticule` with `/view` `viewExtent`, `scaleBar`, `planeScaleBar` | map |
| How a place was placed, open questions, citation places, claim natures | `/react/model` `PlacementBadge`, `VerificationMark`, `LocatorCite`; `claimNatureLabel` with the site's `relabel.claimNatures` | entry page |
| Years on the worlds' own calendars | `/time` `fictionalTimeSystem` (`grouping: false`, `yearFormat` for a Latin era in Chinese) and `/react/model` `TimeText` | timeline |
| Search in both languages without an index | `createScanSearch`, `searchDocumentsOf` | search page |
| Search filters: claim nature, placement, open questions, world | `/content/search-facets` `searchFacetsOf` with `natureFacet`, `placementFacet`, `fieldFacet`, `mergeSearchFacets` (build, `data/facets.json`); `parseSearchFacets`, `facetFilter`, `facetCounts` and `/react/content` `FacetFilter` (page) | build, search page |
| Bundling | `/bundler` `splitModules`, `copySharedChunks`, `firstScreenGuard` | `vite.config.ts` |
| First-screen size report (no limit), vercel.json, precompression, local serving, smoke test with fixed-view baselines, .vercelignore and licensing checks | `/site`, `orbcraft-site` (`size`, `vercel`, `precompress`, `serve`, `smoke --baseline`, `check`) | `site.config.mjs` |

## Starting a new world atlas from this repository

1. **Check the licence first.** Find the original source and its licence text, and write `docs/licensing.md`:
   the link, the date, short quotes of the key terms, and how the site complies. If the terms forbid this kind of
   use or AI-generated derivative work, stop there.
2. **Copy the shell.** Keep `src/`, `scripts/`, `tests/`, `vite.config.ts`, `package.json` and `vendor/`. Delete
   the worlds you do not need. A site with a single world can keep the switcher: it simply shows one tab.
3. **Describe the world** in `worlds/<id>/world.json`, modelled on the two here:
   - `frame`. A planet is `shape: 'sphere'` with an explicit `radiusM`, or with `radiusStatus: 'unknown'` when the
     source gives none. A flat map is `shape: 'plane'` with an `extent` in metres (x east, y north).
   - `time`. Choose a `fictional` axis: stored values are `epochOffset − year`.
   - `map.kind`. Use `sphere` (with a `projection` and `camera`), `plane`, or `none` when the source publishes no
     geography. Do not invent one.
   - `sources`. Give each source a `prefix` (the folder under `.sources/` its files are in) and a `fileUrl`, so that
     every claim links back.
   - Add the id to `WORLD_IDS` in `src/data/types.ts`.
4. **Draw or import the map** as `worlds/<id>/map/regions.json`: GeoJSON features whose `properties` are
   `{id, name: {en, zh}, kind: 'land' | 'water'}`, together forming a seamless partition (the build runs
   `checkRegionTopology`). Copy `scripts/maps/valdris.ts` for an authored map, or `scripts/maps/grayshore.ts` to
   cut real data. Set `map.regionsNature` honestly. For an authored coarse map, `map.refine` adds illustrative
   detail, and the coarse source stays the record.
5. **Write entries** in `worlds/<id>/entries/*.json` (see `content-drafts/WRITERS.md` for the brief and the
   format). Every entry needs both languages and 3–6 claims that cite a source file. Put places on the map in
   `map/places.json` only where the source says where they are, and mark them `illustrative` unless they are
   real-world data.
6. Add the world's id to `worlds` in `site.config.mjs` and run `bun run vercel` to regenerate `vercel.json`, then
   `bun run build`, `bun run check`, `bun run test` and `bun run smoke`. If your entries use entity types of their
   own in relations (here `faction` and `character`), declare them in `siteProfile` of `scripts/build-data.ts` as
   subtypes of a core type, so the registry can check them.

## Status

First version, 2026-12-11. What remains is listed in [docs/remaining.md](docs/remaining.md); library requests are
in [docs/library-needs.md](docs/library-needs.md); what each Orbcraft release brought and what the site adopted is in [docs/orbcraft-adoption.md](docs/orbcraft-adoption.md). The site is not deployed yet.
