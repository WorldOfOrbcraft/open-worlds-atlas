// The home page (the two worlds) and a world's page (what it is, its licence, its entries by kind).
import { useEffect, useState } from 'react'
import { localized, type ContentEntity, type ContentPack } from '@dajiaohuang/orbcraft/content'
import { loadOutline } from '../../data/load'
import { ENTRY_KINDS, idOfRef, type SiteIndex, type WorldId } from '../../data/types'
import { Link, T, useLang } from '../ui'
import { StateMessage } from '@dajiaohuang/orbcraft/react/ui'

export function HomePage({ index }: { index: SiteIndex }) {
  const lang = useLang()
  return (
    <>
      <section className="intro">
        <h1><T en="Open Worlds Atlas" zh="开放世界图集" /></h1>
        <p><T en="Two small fantasy worlds whose creators released them under open licences, mapped and described in English and Chinese. Each world keeps its own sources, licence and attribution."
          zh="两个以开放许可发布的小型奇幻世界，以中英双语绘图与介绍。每个世界各自保留来源、许可与署名。" /></p>
      </section>
      <div className="cards">
        {index.worlds.map(w => (
          <Link key={w.id} to={{ page: 'world', world: w.id }} className="card">
            <h2>{localized(w.title, lang)}</h2>
            <p>{localized(w.tagline, lang)}</p>
            <p className="meta">{w.license.content} · {w.counts.entries + w.counts.places} <T en="entries" zh="条目" />
              {w.counts.regions ? <> · {w.counts.regions} <T en="map parts" zh="地图分区" /></> : null}</p>
          </Link>
        ))}
      </div>
    </>
  )
}

export function useOutline(world: WorldId) {
  const [outline, setOutline] = useState<ContentPack | null>(null)
  useEffect(() => { let live = true; setOutline(null); loadOutline(world).then(o => { if (live) setOutline(o) }); return () => { live = false } }, [world])
  return outline
}

export const kindOf = (e: ContentEntity) => String(e.attributes?.kind ?? 'concept')

export function WorldPage({ index, world }: { index: SiteIndex, world: WorldId }) {
  const lang = useLang()
  const info = index.worlds.find(w => w.id === world)!
  const outline = useOutline(world)
  const [showPlaces, setShowPlaces] = useState(false)
  const entities = outline?.entities ?? []
  const groups = new Map<string, ContentEntity[]>()
  for (const e of entities) {
    const k = kindOf(e)
    if (k === 'place' && !showPlaces) continue
    groups.set(k, [...(groups.get(k) ?? []), e])
  }
  const order = Object.keys(ENTRY_KINDS)
  const sorted = [...groups].sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]))
  const placeCount = entities.filter(e => kindOf(e) === 'place').length
  return (
    <>
      <section className="intro">
        <h1>{localized(info.title, lang)}</h1>
        <p>{localized(info.tagline, lang)}</p>
        <p className="actions">
          {info.map.kind !== 'none' && <Link to={{ page: 'map', world }} className="button"><T en="Map" zh="地图" /></Link>}
          {info.counts.events > 0 && <Link to={{ page: 'timeline', world }} className="button"><T en="Timeline" zh="年表" /></Link>}
        </p>
        <p className="note">{localized(info.map.note, lang)}</p>
        <p className="license"><T en="Licence" zh="许可" />: <a href={info.license.url} rel="license">{info.license.content}</a> — {localized(info.attribution, lang)}</p>
      </section>
      {!outline ? <StateMessage kind="loading" language={lang} /> : sorted.map(([kind, list]) => (
        <section key={kind} className="group">
          <h2>{localized(ENTRY_KINDS[kind] ?? { en: kind, zh: kind }, lang)} <span className="count">{list.length}</span></h2>
          <ul className="entries">
            {list.map(e => (
              <li key={e.id}>
                <Link to={{ page: 'entry', world, id: idOfRef(e.ref) }}>{localized(e.name, lang)}</Link>
                {e.summary && <span className="summary">{localized(e.summary, lang)}</span>}
              </li>
            ))}
          </ul>
        </section>
      ))}
      {placeCount > 0 && (
        <p><button className="link" onClick={() => setShowPlaces(!showPlaces)}>
          {showPlaces ? <T en="Hide the gazetteer" zh="收起地名录" /> : <><T en="Show the gazetteer" zh="展开地名录" /> ({placeCount})</>}
        </button></p>
      )}
    </>
  )
}
