# Licensing check (step 0)

Checked on 2026-12-11, before any content was written. Each world was checked against its own original source and
the licence text found there. All three passed. None of them forbids this use, and none of them forbids
AI-assisted or AI-generated derivative work. One flag for the owner's decision is recorded under Elegor (robots.txt
content signals).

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

## Elegor: CC BY 4.0

- Sources: <https://elegor.world/license> and the Compendium <https://lore.elegor.world/>, both read on 2026-12-11.
  Original creators: Davide Ravasi and Riccardo Ravasi. Curated by the Elegor Society.
- Licence grant, from elegor.world/license: "The official Elegor canon is released under the Creative Commons
  Attribution 4.0 International license (CC BY 4.0), free to use in any form and for any purpose. Attribution is the
  only requirement."
- Derivatives, from the same page: "Your derivative work carries whatever license you choose". The CC BY obligation
  "applies only to the original Elegor canon material you incorporate or reference".
- The attribution template, used word for word in the site footer and in `worlds/elegor/LICENSE.md`: "Based on
  Elegor (https://elegor.world), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Original
  creators: Davide Ravasi and Riccardo Ravasi. Canon and seals curated by the Elegor Society." We add "Changes were
  made", as the page asks, and say that the Elegor Society does not endorse this site, as CC BY requires.
- The content standards on the same page, covering what the Society will recognise (no sexual content, no
  gratuitous gore, no hate), are met. This site does not apply for Seals and does not call itself canon.
- **Flag for the owner, robots.txt content signals.** lore.elegor.world/robots.txt sets
  `Content-Signal: search=yes,ai-train=no,use=reference` for all agents. It disallows named AI crawlers, ClaudeBot
  and anthropic-ai among them, and it declares these to be reservations under EU Directive 2019/790 Art. 4
  (text-and-data mining). It does not set `ai-input`, and its own key says that an unset signal "neither grants nor
  restricts permission". What we did: we fetched 36 pages once by hand, plus robots.txt and sitemap.xml (curl, with 2-second pauses between Compendium pages), not with a
  crawler. We used them as reference to write short entries in our own words, each linking back. Nothing was used
  for training. The CC BY 4.0 licence permits sharing and adapting the canon. Whether reading these pages with an AI
  model is "reference" or "ai-input" is for the owner to judge. If in doubt, ask the Elegor Society, whose license
  page invites questions about edge cases.
- No geography: the Compendium's Worlds pillar says "Geography records are being staged for the initial Compendium
  release." No map or coordinates exist, so this site draws no map of Elegor and places nothing.
- Images on elegor.world (illustrations credited to Mattias Saraceno) are not used.

## Common to all three

- The site is unofficial and non-commercial: no ads, no sales, no affiliate links. Every page carries that notice
  and the current world's attribution.
- The site uses no official images, logos or fonts.
- Entries are written in our own words. `bun run check` fails when an entry shares a run of 12 words with the source
  file it cites.
- Scientific data (the real coastline and the landmark positions), authored setting text ("from the setting") and
  this site's illustrative drawings (all of the Valdris map) are kept apart in the data (`Claim.nature`,
  `WorldFrame.nature`, the refinement marks on region layers) and labelled on every page.
