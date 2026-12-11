# Library requests (Orbcraft 0.15.9)

Things this site needed and did not find in the library, with the small stand-in it uses for now.

1. **`copySharedChunks()` does not type-check as a Vite 7 plugin.** Its `generateBundle` hook declares
   `this: { parse, meta?: { rolldownVersion? } }`, which does not accept Vite 7's `PluginContext`: `meta` has no
   properties in common. `vite.config.ts` casts it to `Plugin`; at run time it works. `splitModules()` and
   `firstScreenGuard()` type-check.
2. **Pan and zoom for plane frames.** `panCamera` and `zoomCamera` exist for spheres. For `planeFrameProjection`,
   the site scales and translates the projection itself (`src/map/MapPage.tsx`, `zoomBy`). A `panPlane` and
   `zoomPlane` pair, or a camera for plane frames, would let one gesture handler serve both.
3. **A claim about a region layer as a whole.** `RegionLayer.claims` names claims, but a claim's `subject` must be
   a ContentRef, and a layer has none. So `auditContentPack` reports the layer's claim as a dangling reference
   (one warning each for Grayshore and Valdris). A `ref` on `RegionLayer`, or an accepted `regionLayers/<id>`
   subject, would fix it.
4. **A scale bar for plane frames.** `scaleBar` takes a planet radius. The site computes a round length from
   `projection.invert` for its plane map (`planeScale`). A plane variant that reads the frame's unit would do.
5. **Point labels and region labels in one layout.** The site places point labels with `placeMapLabels`, then
   passes `mapLabelBoxes` as `labelKeepOut` to the region painter. That works. A painter option that takes the
   points itself would save each site the two steps and the font bookkeeping.
