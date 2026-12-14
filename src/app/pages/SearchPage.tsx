// Search across the two worlds with Orbcraft's scan search (no index to build or ship; it finds a word
// anywhere inside names, aliases and summaries, in either language, Chinese included).
import { useEffect, useState } from 'react'
import { createScanSearch, localized, searchDocumentsOf, type ContentEntity, type ScanSearch } from '@dajiaohuang/orbcraft/content'
import { loadOutline } from '../../data/load'
import { ENTRY_KINDS, idOfRef, WORLD_IDS, type SiteIndex, type WorldId } from '../../data/types'
import { Link, T, useLang } from '../ui'

interface Catalogue { search: ScanSearch, byRef: Map<string, { world: WorldId, entity: ContentEntity }> }
let catalogue: Promise<Catalogue> | null = null
function load(): Promise<Catalogue> {
  catalogue ??= Promise.all(WORLD_IDS.map(async w => [w, await loadOutline(w)] as const)).then(outlines => {
    const byRef = new Map<string, { world: WorldId, entity: ContentEntity }>()
    const docs = outlines.flatMap(([world, outline]) => {
      for (const entity of outline.entities ?? []) byRef.set(entity.ref, { world, entity })
      return searchDocumentsOf(outline, { fields: ['name', 'alias', 'summary'] }).filter(d => byRef.has(d.ref))
    })
    return { search: createScanSearch(docs), byRef }
  })
  return catalogue
}

export default function SearchPage({ index, query }: { index: SiteIndex, query: string }) {
  const lang = useLang()
  const [hits, setHits] = useState<{ world: WorldId, entity: ContentEntity }[] | null>(null)
  useEffect(() => {
    let live = true
    setHits(null)
    load().then(c => { if (live) setHits(c.search.search(query, { limit: 60 }).map(h => c.byRef.get(h.ref)!)) })
    return () => { live = false }
  }, [query])
  return (
    <section>
      <h1><T en="Search" zh="搜索" />: {query}</h1>
      {!hits ? <p className="loading">…</p> : !hits.length ? <p><T en="Nothing found." zh="没有找到。" /></p> : (
        <ul className="entries">
          {hits.map(({ world, entity }) => (
            <li key={entity.ref}>
              <Link to={{ page: 'entry', world, id: idOfRef(entity.ref) }}>{localized(entity.name, lang)}</Link>
              <span className="tag">{localized(index.worlds.find(w => w.id === world)!.title, lang)} · {localized(ENTRY_KINDS[String(entity.attributes?.kind)] ?? { en: '', zh: '' }, lang)}</span>
              {entity.summary && <span className="summary">{localized(entity.summary, lang)}</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
