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
