// Search across the two worlds with Orbcraft's scan search (no index to build or ship; it finds a word
// anywhere inside names, aliases and summaries, in either language, Chinese included), with filters from the facet
// table the build writes (data/facets.json, orbcraft 0.26 parseSearchFacets, facetFilter, facetCounts and FacetFilter):
// what an entry's claims are (real-world data, from the setting, illustrative), how its place was arrived at, whether
// it lists open questions, and its world. With filters ticked and no words, every entry they let through is listed.
import { useEffect, useMemo, useState } from 'react'
import { createScanSearch, localized, searchDocumentsOf, type ContentEntity, type ScanSearch } from '@dajiaohuang/orbcraft/content'
import { facetCounts, facetFilter, parseSearchFacets, type FacetSelection, type SearchFacets } from '@dajiaohuang/orbcraft/content/search-facets'
import { FacetFilter } from '@dajiaohuang/orbcraft/react/content'
import { fetchJson, loadOutline } from '../../data/load'
import { ENTRY_KINDS, idOfRef, WORLD_IDS, type SiteIndex, type WorldId } from '../../data/types'
import { SITE_WORDS } from '../../data/words'
import { Link, T, useLang, useT } from '../ui'
import { StateMessage } from '@dajiaohuang/orbcraft/react/ui'

interface Catalogue { search: ScanSearch, refs: string[], byRef: Map<string, { world: WorldId, entity: ContentEntity }>, facets: SearchFacets }
let catalogue: Promise<Catalogue> | null = null
function load(): Promise<Catalogue> {
  catalogue ??= Promise.all([
    Promise.all(WORLD_IDS.map(async w => [w, await loadOutline(w)] as const)),
    fetchJson<unknown>('data/facets.json').then(parseSearchFacets),
  ]).then(([outlines, facets]) => {
    const byRef = new Map<string, { world: WorldId, entity: ContentEntity }>()
    const docs = outlines.flatMap(([world, outline]) => {
      for (const entity of outline.entities ?? []) byRef.set(entity.ref, { world, entity })
      return searchDocumentsOf(outline, { fields: ['name', 'alias', 'summary'] }).filter(d => byRef.has(d.ref))
    })
    return { search: createScanSearch(docs), refs: docs.map(d => d.ref), byRef, facets }
  })
  return catalogue
}

export default function SearchPage({ index, query }: { index: SiteIndex, query: string }) {
  const lang = useLang()
  const t = useT()
  const [catalogue, setCatalogue] = useState<Catalogue | null>(null)
  const [selection, setSelection] = useState<FacetSelection>({})
  useEffect(() => { let live = true; load().then(c => { if (live) setCatalogue(c) }); return () => { live = false } }, [])
  const where = useMemo(() => catalogue ? facetFilter(catalogue.facets, catalogue.refs, selection) : undefined, [catalogue, selection])
  const picked = Object.values(selection).some(values => values?.length)
  const words = query.trim()
  const hits = useMemo(() => {
    if (!catalogue) return null
    const refs = words ? catalogue.search.search(words, { limit: 60, where }).map(h => h.ref)
      : where ? catalogue.refs.filter((_, position) => where(position)) : []
    return refs.map(ref => catalogue.byRef.get(ref)!)
  }, [catalogue, words, where])
  // The counts beside the choices follow the words' hits (all entries with no words).
  const counts = useMemo(() => catalogue ? facetCounts(catalogue.facets, words ? catalogue.search.search(words, { limit: Infinity }).map(h => h.ref) : catalogue.refs) : undefined, [catalogue, words])
  const worldName = (id: string) => localized(index.worlds.find(w => w.id === id)?.title ?? { en: id }, lang)
  return (
    <section>
      <h1><T en="Search" zh="搜索" />{words && <>: {words}</>}</h1>
      {catalogue && <FacetFilter className="facets" facets={catalogue.facets} selection={selection} onChange={setSelection} language={lang} registry={SITE_WORDS} counts={counts}
        only={['nature', 'placement', 'open', 'world']}
        headings={{ nature: t('Claims', '陈述性质'), placement: t('Place on the map', '地图位置'), open: t('Open questions', '待核问题'), world: t('World', '世界') }}
        labels={{ open: () => t('Lists open questions', '列有待核问题'), world: worldName }} />}
      {!hits ? <StateMessage kind="loading" language={lang} /> : !words && !picked ? <p><T en="Type a word in the search box, or tick a filter." zh="在搜索框输入词语，或勾选筛选条件。" /></p>
        : !hits.length ? <p><T en="Nothing found." zh="没有找到。" /></p> : (
        <>
          <p className="note">{t(`${hits.length} entries`, `${hits.length} 条`)}</p>
          <ul className="entries">
            {hits.map(({ world, entity }) => (
              <li key={entity.ref}>
                <Link to={{ page: 'entry', world, id: idOfRef(entity.ref) }}>{localized(entity.name, lang)}</Link>
                <span className="tag">{worldName(world)} · {localized(ENTRY_KINDS[String(entity.attributes?.kind)] ?? { en: '', zh: '' }, lang)}</span>
                {entity.summary && <span className="summary">{localized(entity.summary, lang)}</span>}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
