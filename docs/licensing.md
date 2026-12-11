# Licensing check (step 0)

Checked on 2026-12-11, before any content was written. Each world was checked against its own original source and
the licence text found there. Both worlds published here passed. Neither forbids this use, and neither forbids
AI-assisted or AI-generated derivative work. A third world, Elegor, was considered and is not included (see below).

## Grayshore: CC0

- Source: <https://github.com/filiph/grayshore>, read at commit `c57024cbf6894bfed3083014211b89684109ff9d`
  (last push 2018-03-11). Author: Filip Hracek.
- Licence grant, from README.md: "The setting is licensed under CC0, which means you can freely use it, even in
  commercial works, with no strings attached."
- Note: the repository has no LICENSE file, and GitHub reports no licence for it. The README statement is the grant
  that this site relies on.
- How this site complies: CC0 needs nothing from us, but we credit the work anyway (see
  `worlds/grayshore/LICENSE.md`). This site's own Grayshore text is dedicated to the public domain under CC0 as well.
- Coastline: Natural Earth 1:10m land and minor islands, from <https://github.com/nvkelso/natural-earth-vector> at
  `ca96624a56bd078437bca8184e78163e5039ad19`. Terms (<https://www.naturalearthdata.com/about/terms-of-use/>): "All
  versions of Natural Earth raster + vector map data found on this website are in the public domain." Credit is
  given all the same.
- The real-world landmarks the setting names (Golden Gate Bridge, Alcatraz, the Bay Bridge, the Transamerica
  Pyramid) appear only as place names at their public coordinates. The site uses no images or marks of them.

## Valdris: CC BY-SA 4.0

- Source: <https://github.com/offendingcommit/valdris>, read at commit `d6f34e37df54aed4c37dd8d251289d7ce3b3139a`
  (2026-10-02). Credited as "the Valdris community". Online version: <https://offendingcommit.github.io/valdris/>.
- Licence grant, from README.md § License: "This work is licensed under a Creative Commons Attribution-ShareAlike
  4.0 International License". The terms it lists: "Attribution — Give appropriate credit to the Valdris community"
  and "ShareAlike — Distribute contributions under the same license". CONTRIBUTING.md says contributions are
  licensed "under the same CC BY-SA 4.0 license".
- Note: the README links to a `LICENSE` file that is missing at that commit, and GitHub reports no licence for the
  repository. The README's explicit statement is the grant. The full text is at
  <https://creativecommons.org/licenses/by-sa/4.0/legalcode>.
- How this site complies:
  - Every page credits the Valdris community and links the repository and the licence, as BY requires.
  - Every Valdris entry and claim names the vault file it rests on, so changes can be traced.
  - The attribution says that changes were made: the text is rewritten and condensed, and the map is drawn anew.
  - Everything this site derives from Valdris is released under CC BY-SA 4.0: the entry text, the map geometry in
    `worlds/valdris/map/`, and the delivered pack `data/valdris/pack.json`. See `worlds/valdris/LICENSE.md`. The
    site's code is not a derivative of Valdris and stays MIT.
  - The site adds no technical restrictions (DRM) and no terms beyond the licence.
- Excluded: D&D game statistics and mechanics. The vault marks itself "D&D 5E compatible", and this atlas keeps only
  setting text.

## Elegor: considered, not included

Elegor (elegor.world, CC BY 4.0) was considered for this atlas and is not included. Its Compendium's robots.txt
(lore.elegor.world/robots.txt, accessed 2026-12-11) disallows AI agents, ClaudeBot and anthropic-ai among them, and
declares `ai-train=no`. This site is written with AI assistance, and we do not work around a site's refusal of AI
agents, whatever its content licence allows. An earlier draft fetched 36 of its pages by hand; that was a mistake.
Those copies, the entries drafted from them and the fetch script's Elegor list have been deleted, and the site does
not fetch Elegor pages any more.

## robots.txt of the sources (checked 2026-12-11)

Each host the site's sources come from, read for its rules on AI agents before anything was taken from it
(common rule: a host that refuses AI agents is not used, and no other route around the refusal is tried).

| Source | robots.txt | Result | Use |
| --- | --- | --- | --- |
| github.com (filiph/grayshore, offendingcommit/valdris, nvkelso/natural-earth-vector) | <https://github.com/robots.txt>, accessed 2026-12-11 | allowed: ClaudeBot has its own group with `Crawl-delay: 1` and path rules (`Disallow: /*/raw/`, `/*/tree/`, `/*/*/commits/`, …); repository pages are not refused, and there is no `Disallow: /` or `ai-train=no` for it | the two setting repositories, cloned once at pinned commits (`bun run sources`) |
| raw.githubusercontent.com (Natural Earth GeoJSON) | <https://raw.githubusercontent.com/robots.txt>, accessed 2026-12-11 | none (HTTP 404) | two GeoJSON files at a pinned commit |
| www.naturalearthdata.com (terms of use) | <https://www.naturalearthdata.com/robots.txt>, accessed 2026-12-11 | allowed: `User-agent: *` with only `Disallow: /wp-admin/` | the terms page, read once |
| offendingcommit.github.io (Valdris online version) | <https://offendingcommit.github.io/robots.txt>, accessed 2026-12-11 | none (HTTP 404) | linked only; nothing fetched |
| lore.elegor.world (Elegor) | <https://lore.elegor.world/robots.txt>, accessed 2026-12-11 | disallowed: ClaudeBot and anthropic-ai refused, `ai-train=no` | not used (see above) |

## Common to both worlds

- The site is unofficial and non-commercial: no ads, no sales, no affiliate links. Every page carries that notice
  and the current world's attribution.
- The site uses no official images, logos or fonts.
- Entries are written in our own words. `bun run check` fails when an entry shares a run of 12 words with the source
  file it cites.
- Scientific data (the real coastline and the landmark positions), authored setting text ("from the setting") and
  this site's illustrative drawings (all of the Valdris map) are kept apart in the data (`Claim.nature`,
  `WorldFrame.nature`, the refinement marks on region layers) and labelled on every page.
