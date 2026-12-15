# Library needs

What this site needed and did not find in Orbcraft, written as general capabilities (not patches for this site),
with the stand-in the site uses meanwhile.

## After 0.20.0 (2026-12-12)

- Met: 3 (the `LabelProjection` cast is gone). 4 is available as `createRegistry([...], {open: true})`; the site still
  calls `modelProblems`/`modelRules` directly, which gives the same checks.
- Still open: 1 (region labels in the shared layout), 2 (markers as layout obstacles), 5 (a folder both precompressed
  and data), 6 (fixed-view comparison as a command).
- Behaviour taken from 0.20.0: region topologies are encoded with `ringStarts: false` (same format, arcs split only at
  junctions; grayshore 56 arcs, valdris 18).

## Open (Orbcraft 0.17.0)

1. **A region painter that takes part in `layoutLabels`.** Point and graticule labels share one layout, but region
   labels are still placed by the painter afterwards, through `labelKeepOut: placedLabelBoxes(...)`. One ranking
   across regions, places and graticule (`REGIONS_FIRST` or `POINTS_FIRST`) needs the painter to emit label requests
   (`regionLabelAnchors` + `regionLabelCandidates` per region at its depth) and draw the placed ones, so a page lays
   out every kind once. The chain works; it is two layouts where one would do.
2. **Place markers as obstacles in the layout.** Labels must not cover other places' markers; the site passes every
   marker as a keep-out box. A point request that declares its marker (`marker: radius`), kept clear by every other
   label, would say it once. Without it, a cluster of four places at the Golden Gate lost labels under markers.
3. **d3 projections typed as `LabelProjection`.** `graticuleLabelRequests(lines, projection)` does not accept a
   `GeoProjection` in 0.17.0 (its `stream` type is narrower); the site casts. (On `next` as #116/#136.)
4. **Adding `modelProfile` without closing the vocabulary.** `validateContentPack(pack, {registry:
   createRegistry([coreProfile, modelProfile])})` checks every entity attribute against the core profile, so a site
   with its own attributes (`kind`, `sources`, `related`, `pending`, `hint`) gets dozens of "not defined" errors. The
   site calls `modelProblems` and `modelRules` by hand instead. An open-attributes registry, or a way to add only the
   model checks to the default validation, would let a site opt in with one line.
5. **`vercelSiteConfig`: one folder both precompressed and data.** `/data` here is precompressed (unhashed names) and
   is the data folder; naming it in both (`data` defaults to `['/data']`) writes its `no-cache` rule twice, which the
   lint then reports. The site sets `data: []`. The generator should merge the rules of a folder named in both.
6. **Fixed-view comparison as a command.** The upgrade check compares screenshots of fixed views between two builds
   (here with a 1280 × 860 script kept outside the repository). `runSmoke` already serves builds and takes
   screenshots; a baseline folder to compare against (bytes, or pixels with a tolerance, after the paint mark) would
   make every site's upgrade check one command.

## Not done this round (site status)

- Phone measurements: one interleaved round only (see docs/orbcraft-adoption.md); the map pages' TBT rise
  (72 → 177 ms, 158 → 214 ms) is unconfirmed. Pan/zoom frame timings not measured.
- The final pixel comparison was not repeated after the last two small changes (region-layer claim subject in the
  data; the vite.config cast removed); typecheck and build passed.

## Resolved since 0.15.9

- `copySharedChunks()` did not type-check as a Vite 7 plugin → 0.16.0 (#84); the cast is gone.
- Pan and zoom for plane frames → `planeCameras` (0.16.0) and `mountCameraView` (0.17.0); the site's gesture code is
  gone.
- A claim about a region layer as a whole → `regionLayers/<id>` subjects (0.16.0, #86); used.
- A scale bar for plane frames → `planeScaleBar` (0.16.0); used.
- Point and region labels in one layout → `/labels` (0.17.0); used for places and the graticule, see 1 for regions.

## After the 0.23.0 upgrade (2026-12-15)

The site's bilingual reader `pick` is gone; pages and the map use `localized` of `./content`. Nothing else in the site
duplicates 0.23's unified code (gestures, serving and fetching were already the library's). Still open: region labels in
the shared `/labels` layout (1 above).

## After the 0.24.0 upgrade (2026-12-15)

Met and adopted:

- **1, region labels in the shared layout** → painter `labelCandidates` (`regionLabelCandidates` over
  `painter.labelAnchors(id, regionLabelAnchors)` with `nudgeOffsets`) and `labelLayout` (0.24): region, place and
  graticule labels are one `layoutLabels` call (`POINTS_FIRST`, as before); the second layout and `placedLabelBoxes`
  are gone.
- **3** (d3 projections as `LabelProjection`) has been met since 0.18; no cast is left.
- **4, model checks without closing the vocabulary** → `createRegistry([coreProfile, modelProfile, siteProfile], {open:
  true})` in `scripts/build-data.ts`. The registry also checks relation endpoints, so the site's profile declares its two
  types that relations use (`faction` extends `group`, `character` extends `person`); the dry run is unchanged.
- **5, one folder both precompressed and data** → merged by the 0.24 site kit: `data: []` is gone from
  `site.config.mjs`, vercel.json is byte-identical.
- First-screen budget → `orbcraft-site size` (`firstScreen: {from: 'html', budget: {js: 160 KiB}}`);
  `scripts/postbuild.ts` (31 lines) and `dist/budget.json` are gone.
- Graticule → `viewGraticule` + `viewExtent` in place of the ±3° window round the camera.
- Entry page → `PlacementBadge` (every placed entry, measured ones too), `VerificationMark` on the open questions,
  `LocatorCite` for claim locators (`formatLocator` dropped).

Still open:

- **2, a marker as an obstacle of its own point request**: the 0.24 content line left it (`keepOut: markers` stays).
- **6, fixed-view comparison as a command**: not in 0.24 (site line, "Not done").
- **A label table for claim natures** (scientific / editorial / illustrative): `./content/model` has placement,
  precision and verification labels but none for `Claim.nature`, so the entry page keeps its `NATURE` table.
- Deferred from the 0.24 plan: `TimeText`/`EraList` on the timeline (the worlds' calendars are `epochOffset − year`
  axes; a calendar definition for them is a step of its own), the nature/placement/verification search facets
  (`searchFacetsOf` needs the search page to load facet tables), Valdris' rivers and sub-regions (content).


## After the 0.25.0 upgrade (2026-12-15)

Met and adopted:

- **2, a marker as an obstacle of its own point request** → `/labels` `createMapLabels`: each place is a point with
  `marker: 4`, and the layout keeps every other label off it. The site's marker keep-out boxes are gone.
- **6, fixed-view comparison as a command** → `orbcraft-site smoke --baseline` with `smoke.baseline` in
  `site.config.mjs` (`.local/baseline`, 16 views, desktop and phone, threshold 24, at most 0.2 % of pixels).
- **A label table for claim natures** → `claimNatureLabel` with `relabel.claimNatures`; the entry page's `NATURE` table
  is gone (same words).
- **Timeline years** → `fictionalTimeSystem(..., {grouping: false})` and `formatTime`.
- **Budgets closed**: the first-screen `budget` is gone (`firstScreen: {from: 'html'}`); `orbcraft-site size` only
  reports. No other size or time limit is left in the site.

Still open (site, not library):

- Nature/placement/verification search facets (`searchFacetsOf` needs the search page to load facet tables; deferred
  again, medium).
- Valdris' rivers and sub-regions (content).

## After the 0.26.0 upgrade (2026-12-15)

Met and adopted:

- **Search facets** (deferred twice) → 0.26 `searchFacetsOf` with `natureFacet`, `placementFacet` and `fieldFacet`
  (`open` from the entries' open questions, `world`), joined by `mergeSearchFacets` into `data/facets.json`; the page
  reads it with `parseSearchFacets` and filters with `facetFilter`, `facetCounts` and `FacetFilter`.
- **Year word order** → calendar `yearFormat` (`{zh: '{year} {era}'}` where the era is the same Latin abbreviation in
  both languages); the timeline writes years with `TimeText`.
- **Ports** → `serveSite` avoids unsafe and reserved ports; the site had no helper of its own to delete.

Not done, and why:

- `EraList`: neither world's sources name ages; an ordinal calendar would be invented (fabrication).
- Valdris' rivers and sub-area outlines as records: the sources give the Silverfish only where it meets the sea
  (Saltmarsh Deltas) and the Goldwater only as the valley's river through Goldwater Crossing (not placed); the Ironwood
  Forests and the Frozen Marches only as "southern" and "northernmost" parts of the Reaches. Drawing a course or an
  outline would invent it (fabrication); the sub-areas stay as placed points.

New needs: none.

## After the 0.27.0 upgrade (2026-12-15)

Upgrade alone: every fixed view identical but the search filters, whose layout came from FacetFilter's inline styles
(0.27 moved them into classes, which `components.css` now gives); class lists without a trailing space and the removed
`./worlds/*` reach nothing here; the map is flat or a small sphere drawn by the painter (no thin rings); no
`fromLegacyView`.

Adopted:

- **Styles**: `tokens.css`, `base.css`, `components.css`, `ui.css`; the site's paper, text, line and link colours as
  `--oc-*` overrides, its brick red (`--brand`) for the brand, the world pills, buttons and years.
- **Shell**: `SiteShell` (header, skip link, footer notice, Suspense), `useLanguage` + `LanguageToggle` (same `lang`
  storage key), `SearchBox` in the header, the library history (`navigate`, `usePath`, `useSearch`, `Link`) in place of
  the site's listeners and click handler; `route.ts` keeps only the site's paths.
- **Map**: `ZoomControls`, `MapCard`, `StateMessage` while loading; the colours in `src/map/theme.ts` as
  `mergeTheme(themeFor('print', 'light'), …)` with the same values; `regionFill` for the tints; the scale bar drawn by
  `drawScaleBar` (now on a plate, with end ticks).
- **Badges and states**: claim natures through `Badge` (the site's three fills kept), loading through `StateMessage`.

Fixed views re-recorded (`smoke --baseline --update-baseline`) after a side-by-side check.

New needs (small):

- `MapTheme.point` has one fill; a second kind of place (ruins and landmarks here) keeps a site constant. A `kinds`
  map of point fills would cover it.
- `SiteShell` leaves out an empty `nav`; a site whose navigation arrives with its data reserves the header's height in
  its own CSS. An option to keep the (empty) row would do it.
