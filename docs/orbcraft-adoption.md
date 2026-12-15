# Orbcraft adoption

What each Orbcraft release offered this site, and whether the site uses it. Newest first.

## 0.17.0 (from 0.15.9; 2026-12-11)

The site started on 0.15.9, so this section covers 0.16.0 and 0.17.0.

### Behaviour changes, checked

| Change | Effect here |
| --- | --- |
| 0.16.0 `featurePaths` winds polygons for the sphere | None. The only polygons drawn with it are none: it draws graticule lines and routes (LineStrings). Regions go through the region painter. |
| 0.16.0 `auditContentPack` accepts `regionLayers/<id>` | Used: the claim about each region layer now has `regionLayers/<id>-regions` as its subject, and the two dangling-reference warnings are gone (audit: Grayshore 1 → 0 notes, Valdris 5 → 4, the 4 left are orphan sea entries, info). |
| 0.16.0 import weights (`drawRegions` seams, painter +241 B) | Measured below. |
| 0.17.0 `ringWinding` and polar rings | None. No ring here goes round a pole. |
| 0.17.0 new model fields need `modelProfile` | The pack now uses locators and placements, so they are checked: `modelProblems` beside `validateContentPack`, `modelRules` in the audit. No `textPolicy` is declared (this site has prose). |

After the upgrade alone, `public/data` was byte-identical and all 8 fixed-view screenshots were byte-identical to
0.15.9.

### New capabilities: adopted or not

| Capability | Here | Why |
| --- | --- | --- |
| `/site`, `orbcraft-site` (vercel.json, precompress, serve, smoke, checks) | **Adopted** | `site.config.mjs` replaces `scripts/vercel-config.ts`, `scripts/serve.ts`, the precompression in `postbuild.ts`, `scripts/perf/shots.ts` (smoke screenshots). `bun run check` runs `orbcraft-site vercel --check` and `orbcraft-site check`. |
| `/bundler` `precompressAssets({extensions})`, `.bin` | **Adopted** (through the site kit) | The encoded maps are now precompressed: `regions.bin` 21,076 → 13,550 B (Valdris), 4,611 → 2,896 B (Grayshore). Before, they were served as they were. |
| `/perf`, `orbcraft-phone-perf` | **Adopted** | Replaces `scripts/perf/lighthouse.ts` (and the `lighthouse` dev dependency). The map page sets `performance.mark('map-drawn')`, which it reads. |
| `/view/interact` `mountCameraView`, `mapCameras`, `planeCameras`, `tapPick` | **Adopted** | Replaces the map page's own pointer, wheel and plane pan/zoom code. Gains pinch zoom (phones had none), inertia, keys. |
| `/view` `fitPlaneCamera`, `fitPlaneZoom`, `planeScaleBar` | **Adopted** | The plane camera starts on the fitted frame (24 px margin, as before) and the site's `planeScale` is gone. |
| `/overlays/pick` `pickFirst`, `pointPicker`, `regionPicker` | **Adopted** | Replaces the site's nearest-point loop and painter fallback (a place within 9 px first, then the region). |
| `/labels` `layoutLabels`, `pointLabelCandidates`, `graticuleLabelRequests`, `placedLabelBoxes` | **Adopted** for place and graticule labels | One layout for both; place markers are kept clear; graticule labels no longer need the invert-based placement. Region labels stay in the region painter, which keeps clear of the placed boxes (see library needs). |
| `/content/model` `ClaimLink.locator`, `formatLocator` | **Adopted** | Replaces `pages: 'file § section'`; the entry page links the file from `locator.title`. |
| `/content/model` `Placement` | **Adopted** on places | `measured` for Grayshore's real-world positions, `inferred` for Valdris (from the setting's directions); the note from `map/places.json`, dropped before, is now kept and shown. |
| `Placement` on region layers | Not used | Grayshore's layer mixes a measured coast with an editorial division, so no single basis is true; the layer claim already carries its nature. |
| `textPolicy: names-only`, `NameRecord.verification` | Not applicable | Both worlds have prose entries under their licences; names are not in dispute. |
| `/content/seeds` `seedPartition` (and 0.17 masks) | Not applicable | Grayshore's parts are hand-drawn sectors clipped to the Natural Earth coast, not seeds; a seed partition would draw other borders and change the source data. `polygon-clipping` stays in `scripts/maps/grayshore.ts` (build-time only). |
| `/content/antimeridian`, `splitLayerAtAntimeridian({caps: 'd3'})`, `windForSphere` | Not applicable | Nothing crosses ±180° or surrounds a pole (the Bay Area, and a plane frame). |
| `/content/repair`, `roundingGuard`, `EncodeOptions.verify` | Not needed | Grayshore encodes at 5 digits, Valdris at whole metres; `checkRegionTopology` passes before encoding and the decoded maps draw without gaps. Worth adding if digits drop. |
| `/content/levels` | Not used | The maps are 4.6 and 21 kB encoded and already carry in-file levels of detail (`rankRegionTopology`); a file per level would add requests for nothing. |
| `RefineOptions.surface`, `/content/sphere-surface` | Not applicable | Only Valdris is refined, and it is a plane. |
| `borderClasses` | Not used yet | Possible for Grayshore's water–water borders (bay from bay); a styling choice, not a replacement of site code. |
| `/content/frames` (`FrameLink`, nested layout), `/content/days`, ordinal eras, relative times, realms, levels | Not applicable | One frame per world, year-only calendars, no nested worlds or stacked places. |
| `/content/nearest`, `/content/transform`, `/content/union`, `outlineContentPack({datings})` | Not needed | No feature asks for them yet. |
| `/data/shapefile`, `/data/contours`, `/geodesy/locate`, `/geodesy/triaxial`, `/raster` | Not applicable | No shapefiles, elevation, stated-distance placing, triaxial bodies, or frames heavy enough for a Worker. |
| `afterFirstPaint` | Not used | The map chunk already loads lazily after the shell. |

### Site code removed or replaced

| File | Lines | Now |
| --- | --- | --- |
| `scripts/vercel-config.ts` | 32 (deleted) | `site.config.mjs` + `orbcraft-site vercel` |
| `scripts/serve.ts` | 34 (deleted) | `orbcraft-site serve`; the interaction test uses `serveVercel` on a free port (it used a fixed port) |
| `scripts/perf/lighthouse.ts` | 27 (deleted) | `orbcraft-phone-perf` |
| `scripts/perf/shots.ts` | 26 (deleted) | `orbcraft-site smoke --shots` |
| `scripts/postbuild.ts` | 37 → 31 | precompression moved to `orbcraft-site precompress` |
| `src/map/MapPage.tsx` | pointer/wheel handlers, `zoomBy`, plane view state, resize observer, picking loop, `planeScale`, graticule label placement | `mountCameraView`, `pickFirst`, `planeScaleBar`, `layoutLabels` |
| `vite.config.ts` | the `copySharedChunks() as unknown as Plugin` cast | not needed since 0.16.0 (#84) |

### Fixed views compared

Eight screenshots at 1280 × 860 (zh-CN), served by each build's own vercel.json:

- Upgrade alone, and the site kit: all 8 byte-identical to 0.15.9.
- After the model and map changes: 5 identical (home, Grayshore, Valdris, timeline, search); 3 differ, each on
  purpose:
  - **Valdris map**: regions, routes, points, frame and scale bar identical; place labels sit where the new layout
    puts them (east of the point first, markers kept clear), all 25 shown as before.
  - **Grayshore map**: same, and 4 of 4 place labels shown where 0.15.9 dropped one (Alcatraz) in the cluster at the
    Golden Gate; graticule labels placed by `graticuleLabelRequests` (one more parallel label at 37.25° N).
  - **Entry (Grimhaven)**: a new line "地图上的位置: …", the placement note that was dropped before; the citations
    below read `file, #section` (formatLocator) instead of `file § section`.

### Sizes and measurements

Build (`.tmp` copies of each dist, Brotli 11): first-screen JS 64,670 → 64,695 B (budget 160 KB); map chunk
37,101 → 42,474 B (interact, labels, pick); entry chunk 1,736 → 2,382 B (`formatLocator`); encoded maps now served
Brotli: 26,339 → 16,891 B. Per map visit: Valdris 58.2 → 56.0 kB (chunk + map), Grayshore 41.7 → 45.4 kB.

Phone (`orbcraft-phone-perf`, mobile preset, median of 3, old then new per page; **one round only** — the second
round was stopped when the machine slowed under other sites' browsers, so these are indicative):

| Page | LCP old → new (ms) | TBT old → new (ms) | Transfer old → new (kB) | `map-drawn` new (ms) |
| --- | --- | --- | --- | --- |
| / | 1,112 → 1,128 | 24 → 25 | 67.5 → 67.5 | – |
| /valdris/map | 996 → 948 | 72 → 177 | 154.0 → 151.8 | 1,846 |
| /grayshore/map | 1,408 → 1,392 | 158 → 214 | 114.8 → 118.4 | 1,784 |
| /valdris/entries/grimhaven | 1,968 → 1,944 | 105 → 105 | 121.3 → 122.1 | – |

LCP within budget (≤ 2.5 s) everywhere. Map TBT rose (one round; the new map draws its first frame through the
camera view's frame scheduler and lays out labels in one pass) — to re-measure with several rounds on a quiet machine
before acting on it. Interaction timings (pan/zoom frame cost) were not measured this round.

## 0.24.0 (from 0.23.0; 2026-12-15)

### Behaviour changes, checked

| Change | Effect here |
| --- | --- |
| Local servers send `Content-Encoding` only with a stored copy | `orbcraft-site serve`/`smoke` serve an unprecompressed build correctly; no switch needed. |
| One rule set for a folder both precompressed and data | `/data` is both; vercel.json is byte-identical without `data: []`. |
| `NameList` shows verification, `detailPixels`, antimeridian split | Not used here. |

### Adopted

| Capability | Replaces |
| --- | --- |
| Painter `labelCandidates` + `labelLayout`, `/labels` `regionLabelCandidates`, `nudgeOffsets` | the second label layout chained by `placedLabelBoxes` (`src/map/MapPage.tsx`) |
| `/guides` `viewGraticule`, `/view` `viewExtent` | the ±3° graticule window round the camera |
| `createRegistry([coreProfile, modelProfile, siteProfile], {open: true})` | `modelProblems` + `modelRules` by hand (`scripts/build-data.ts`) |
| `orbcraft-site size` (`firstScreen`) | `scripts/postbuild.ts` (31 lines, deleted) and `dist/budget.json` |
| `/react/model` `PlacementBadge`, `VerificationMark`, `LocatorCite` | the "position illustrative" tag and `formatLocator` on the entry page |


## 0.25.0 (from 0.24.0; 2026-12-15)

### Behaviour changes, checked

| Change | Effect here |
| --- | --- |
| `captureAfter` (5 px before a gesture takes the pointer) | `mountCameraView` on the map: a tap on a place no longer starts a pan; no switch. |
| Wider citation locator (`CitationLocatorInput`) | `sourceHref` reads locators with `citationLocator`. |
| `NameCard` cites, `Datings` clash marks, stricter names-only | Not used here. |
| `formatTime` word order | Chinese timeline years read 「AS 1000 年」/「新纪元前 300 年」 (was "1000 AS"); English unchanged. |

### Adopted

| Capability | Replaces |
| --- | --- |
| `/labels` `createMapLabels`, `drawMapLabel`, point `marker` | marker keep-out boxes and the hand-built request lists in `src/map/MapPage.tsx` (24+/34−) |
| `claimNatureLabel` + `relabel.claimNatures` | the entry page's `NATURE` table (10+/11−) |
| `fictionalTimeSystem` + `formatTime` | the timeline's own year formatting (7+/8−) |
| `smoke.baseline` / `orbcraft-site smoke --baseline` | the outside 1280 × 860 screenshot script |
| `firstScreen` without `budget` | the 160 KiB first-screen limit |

Fixed views after the change (against the 0.24 build): map pages 0.03–0.18 % of pixels differ (region names a few
pixels off), all other views identical.

## 0.26.0 (from 0.25.0; 2026-12-15)

### Behaviour changes, checked

| Change | Effect here |
| --- | --- |
| `serveSite` on port 0 skips unsafe and Windows-reserved ports | the smoke server can no longer be handed 6669 (the last round's failure); no switch. |
| `projectionReady`, `mountMapView` `inputTime`, `Element` gestures, source short names, graticule `rim` | not used here; fixed views identical (16 of 16, 0.00 %). |

### Adopted

| Capability | Replaces / adds |
| --- | --- |
| `searchFacetsOf` + `fieldFacet` + `mergeSearchFacets`, `parseSearchFacets`, `facetFilter`, `facetCounts`, `FacetFilter` | search filters by claim nature, placement, open questions and world (new); `data/facets.json` |
| Calendar `yearFormat` | Valdris' Chinese years read 「1000 AS」 again (0.25 had 「AS 1000 年」) |
| `TimeText` | the timeline's bare `formatTime` call |

Not adopted: `EraList` (neither world's sources name ages, so there is no ordinal calendar).
