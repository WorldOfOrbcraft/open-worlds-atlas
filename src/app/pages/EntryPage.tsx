// An entry: its text, where it is on the map, what it rests on (claims, each with its nature and source) and
// what the sources leave open.
import { useEffect, useState } from 'react'
import { claimNatureLabel, isLocalizedText, localized, type CitationLocator, type CitationLocatorInput, type ContentEntity, type ContentPack, type SourceRecord } from '@dajiaohuang/orbcraft/content'
import { citationLocator } from '@dajiaohuang/orbcraft/content/model'
import { LocatorCite, PlacementBadge, VerificationMark } from '@dajiaohuang/orbcraft/react/model'
import { Badge, StateMessage } from '@dajiaohuang/orbcraft/react/ui'
import { loadEntity } from '../../data/load'
import { ENTRY_KINDS, idOfRef, refOf, type SiteIndex, type WorldId } from '../../data/types'
import { Breadcrumbs } from '@dajiaohuang/orbcraft/react/shell'
import { Link, Markdown, T, useLang, useT } from '../ui'
import { href } from '../route'
import { useOutline } from './WorldPage'
import { SITE_WORDS } from '../../data/words'

export default function EntryPage({ index, world, id }: { index: SiteIndex, world: WorldId, id: string }) {
  const lang = useLang(), t = useT()
  const info = index.worlds.find(w => w.id === world)!
  const outline = useOutline(world)
  const [state, setState] = useState<{ entity?: ContentEntity, pack?: ContentPack, done: boolean }>({ done: false })
  useEffect(() => {
    let live = true
    setState({ done: false })
    loadEntity(world, refOf(world, id)).then(r => { if (live) setState({ ...r, done: true }) }, () => live && setState({ done: true }))
    return () => { live = false }
  }, [world, id])
  const e = state.entity
  useEffect(() => { if (e) document.title = `${localized(e.name, lang)} · ${localized(info.title, lang)}` }, [e, lang, info])
  if (!state.done) return <StateMessage kind="loading" language={lang} />
  if (!e) return <p><T en="No such entry." zh="没有这个条目。" /> <Link to={{ page: 'world', world }}>{localized(info.title, lang)}</Link></p>

  const pack = state.pack!
  const claims = (pack.claims ?? []).filter(c => e.claims.includes(c.id))
  const sources = new Map<string, SourceRecord>((pack.sources ?? []).map(s => [s.id, s]))
  const kind = String(e.attributes?.kind ?? '')
  const names = new Map((outline?.entities ?? []).map(x => [x.ref, x]))
  const related = ((e.attributes?.related as string[] | undefined) ?? []).filter(r => names.has(r))
  const region = e.regions?.[0]?.split('/').pop()
  const regionEntity = region ? names.get(refOf(world, region)) : undefined
  const pending = typeof e.attributes?.pending === 'string' ? e.attributes.pending.split('\n') : []
  const files = (e.attributes?.sources as string[] | undefined) ?? []
  const placed = !!e.places?.length
  // How the position was arrived at (Orbcraft Placement): measured for real-world places, else inferred from the
  // setting's directions on an illustrative map.
  const placement = e.places?.[0]?.placement
  // Entries that point here.
  const backlinks = (outline?.entities ?? []).filter(x => x.ref !== e.ref && ((x.attributes?.related as string[] | undefined) ?? []).includes(e.ref))
  const inRegion = (outline?.entities ?? []).filter(x => x.ref !== e.ref && x.regions?.some(r => r.endsWith('/' + id)))

  return (
    <article className="entry">
      <Breadcrumbs className="crumbs" separator="·" label={lang === 'zh' ? '路径' : 'Breadcrumb'} items={[{ label: localized(info.title, lang), href: href({ page: 'world', world }) }, { label: localized(ENTRY_KINDS[kind] ?? { en: kind, zh: kind }, lang) }]} />
      <h1>{localized(e.name, lang)}{lang === 'zh' && e.name.zh && <span className="original"> {e.name.en}</span>}</h1>
      {e.aliases?.length ? <p className="aliases"><T en="Also" zh="又名" />: {e.aliases.map(a => localized(a, lang)).join(' · ')}</p> : null}
      {e.summary && <p className="lede">{localized(e.summary, lang)}</p>}
      <p className="actions">
        {regionEntity && <><T en="Region" zh="所在地区" />: <Link to={{ page: 'entry', world, id: idOfRef(regionEntity.ref) }}>{localized(regionEntity.name, lang)}</Link> </>}
        {(placed || (info.map.kind !== 'none' && region === undefined && kind === 'region')) &&
          <Link to={{ page: 'map', world, focus: id }} className="button"><T en="Show on the map" zh="在地图上查看" /></Link>}
        {e.attributes?.mappedRoute === true &&
          <Link to={{ page: 'map', world, focus: id }} className="button"><T en="Show route on the map" zh="在地图上查看路线" /></Link>}
        {placed && placement && <PlacementBadge placement={placement} language={lang} registry={SITE_WORDS} className="tag" />}
      </p>
      {placement?.note && <p className="note"><T en="Placed on the map" zh="地图上的位置" />: <span lang="en">{localized(placement.note, 'en')}</span></p>}
      {e.body ? <div className="body"><Markdown text={localized(e.body, lang)} /></div>
        : <p className="note"><T en="Only a gazetteer line so far." zh="目前只有地名录中的一句说明。" /></p>}
      {isLocalizedText(e.attributes?.hint) && <p className="note"><T en="Where the sources put it" zh="原作中的方位" />: {localized(e.attributes.hint, lang)}</p>}

      {pending.length > 0 && (
        <section className="pending">
          <h2><T en="Open questions in the sources" zh="原作中的矛盾与待核" /> <VerificationMark verification="unverified" language={lang} /></h2>
          <ul>{pending.map((p, i) => <li key={i} lang="en">{p}</li>)}</ul>
          {lang === 'zh' && <p className="note">以上为编者笔记，暂仅英文。</p>}
        </section>
      )}

      {related.length + backlinks.length + inRegion.length > 0 && (
        <section className="related">
          <h2><T en="See also" zh="相关条目" /></h2>
          <ul className="inline">{[...new Set([...related, ...backlinks.map(b => b.ref), ...inRegion.filter(x => x.body !== undefined || String(x.attributes?.kind) !== 'place').map(b => b.ref)])].map(r => (
            <li key={r}><Link to={{ page: 'entry', world, id: idOfRef(r) }}>{localized(names.get(r)?.name, lang)}</Link></li>
          ))}</ul>
        </section>
      )}

      <section className="claims">
        <h2><T en="What this entry rests on" zh="依据" /></h2>
        <ul>{claims.map(c => {
          const link = c.links[0], src = link && sources.get(link.sourceId)
          return (
            <li key={c.id}>
              <Badge className={`nature ${c.nature}`} tone={c.nature === 'illustrative' ? 'illustrative' : undefined}>{claimNatureLabel(c.nature, lang, SITE_WORDS)}</Badge> {localized(c.statement, lang)}
              {src && <span className="src"> — {src.url ? <a href={sourceHref(src, link.locator)}>{src.title}</a> : src.title}{link.locator ? <>, <LocatorCite locator={link.locator} language={lang} /></> : null}</span>}
            </li>
          )
        })}</ul>
        <p className="note">{t('Written for this atlas in our own words from: ', '本站据以下来源以自己的话写成：')}{files.join('; ')}</p>
      </section>
    </article>
  )
}

// 0.25: a link's locator may be a one-line string; citationLocator reads it as a `note` (no file title).
function sourceHref(src: SourceRecord, input?: CitationLocatorInput) {
  const locator: CitationLocator | undefined = input === undefined ? undefined : citationLocator(input)
  const file = locator?.title
  if (!file) return src.url!
  if (/^https?:/.test(file)) return file
  if (src.url?.startsWith('https://github.com/') && src.locator?.startsWith('commit ')) {
    return `${src.url}/blob/${src.locator.slice(7)}/${file.split('/').map(encodeURIComponent).join('/')}`
  }
  return src.url!
}
