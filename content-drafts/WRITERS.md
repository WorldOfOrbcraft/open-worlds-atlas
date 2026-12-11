# Writer brief (shared by every drafting batch)

You draft reader entries for an unofficial, non-commercial fan atlas of three openly licensed fantasy
settings. Editors check and merge your drafts; you only write the JSON file you are given.

## Sources

Read only the files you are told to read under `D:\repo\open-worlds-atlas\.sources\`. Do not browse the web.

- Valdris: `.sources/valdris/` (Markdown, CC BY-SA 4.0, "the Valdris community", github.com/offendingcommit/valdris).
- Grayshore: `.sources/grayshore/` (Markdown, CC0, Filip Hracek, github.com/filiph/grayshore).
- Elegor: `.sources/elegor/*.txt` are text dumps of web pages (CC BY 4.0, Davide Ravasi, Riccardo Ravasi and the
  Elegor Society). A file name maps to its URL: `main_<page>.html.txt` is `https://elegor.world/<page>`
  (`main_index` is the home page); any other `a_b_c.html.txt` is `https://lore.elegor.world/a/b/c` (underscores
  become slashes; `history_ages_modern-age` is `https://lore.elegor.world/history/ages/modern-age`). Ignore the
  page chrome (menus, "Cite this entry", footers, newsletter boxes).

## Rules

1. Write in your own words. Never copy a sentence or a paragraph from a source; short names and in-world terms are
   fine. Paraphrase, condense, reorganise.
2. Do not invent. Everything you state must be in the files you were given. If the sources disagree, say so in
   `pending`. If something is unclear, leave it out or put it in `pending`. Never fill gaps with your own ideas.
3. Bilingual: every text has `en` and `zh` (Simplified Chinese). The Chinese is a faithful rendering of the same
   content, natural Chinese prose, not a word-for-word gloss. Proper names: keep the English form in `en`; in `zh`
   give a Chinese transliteration or translation the first time with the English in parentheses, e.g.
   「格里姆黑文（Grimhaven）」. Use the same Chinese name for the same thing everywhere in your file.
4. Lengths: `summary` 1–2 sentences. `body` is Markdown, 180–450 English words (the Chinese body covers the same
   content), with `###` subheadings where it helps. No images, no HTML, no links.
5. `claims`: 3–6 short factual statements that the body rests on, each with the source file (relative to
   `.sources/`) and, where the file has one, the heading it is under.
6. Output: exactly one JSON file at the path you are given, UTF-8, valid JSON (no comments, no trailing commas).
   Validate it before you finish by running `bun -e "JSON.parse(require('fs').readFileSync(process.argv[1],'utf8'))" <path>`
   (use the Bash tool). Write nothing else anywhere.

## JSON shape

```json
{
  "world": "valdris",
  "entries": [
    {
      "id": "grimhaven",
      "type": "settlement",
      "name": { "en": "Grimhaven", "zh": "格里姆黑文" },
      "aliases": [ { "en": "…", "zh": "…" } ],
      "summary": { "en": "…", "zh": "…" },
      "body": { "en": "…", "zh": "…" },
      "region": "cerulean-coast",
      "related": [ "eternal-lighthouse", "aurelia-brass-heart" ],
      "sources": [ { "file": "valdris/Settlements/Grimhaven.md" } ],
      "claims": [ { "en": "…", "zh": "…", "file": "valdris/Settlements/Grimhaven.md", "section": "Overview" } ],
      "pending": [ "World Map.md puts the Quiet Lands in the east; Player Map.md calls them western." ]
    }
  ]
}
```

`id`: lower-case kebab-case of the English name, unique. `aliases`, `region`, `related`, `pending` may be omitted
when empty. `related` uses ids of other entries (yours or ones listed in your task). Extra arrays your task asks
for (places, events) go beside `entries` in the same object.

When you are done, reply with: the file path, the number of entries (and places/events if asked), and the
`pending` items, one line each.
