// A world's dated events on its own calendar, oldest first. Axis values are "larger is older"
// (axis = epochOffset - year); the library's fictional year-count calendar writes the year (TimeText of ./react/model),
// without digit groups. An era that is the same Latin abbreviation in both languages (Valdris' "AS") follows the year
// in Chinese as the sources write it ("1000 AS", the calendar's yearFormat); a Chinese era name keeps the library's
// order (「新纪元 2000 年」).
import { useMemo } from 'react'
import { fictionalTimeSystem, localized } from '@dajiaohuang/orbcraft/content'
import { TimeText } from '@dajiaohuang/orbcraft/react/model'
import { idOfRef, type SiteIndex, type WorldId } from '../../data/types'
import { Breadcrumbs } from '@dajiaohuang/orbcraft/react/shell'
import { Link, T, useLang } from '../ui'
import { href } from '../route'
import { useOutline } from './WorldPage'
import { StateMessage } from '@dajiaohuang/orbcraft/react/ui'

export default function TimelinePage({ index, world }: { index: SiteIndex, world: WorldId }) {
  const lang = useLang()
  const info = index.worlds.find(w => w.id === world)!
  const outline = useOutline(world)
  const time = info.time
  const system = useMemo(() => time && fictionalTimeSystem(time.id, time.label, { id: time.id, label: time.label, era: time.era, eraBefore: time.eraBefore, epochOffset: time.epochOffset ?? 0, grouping: false,
    ...(time.era && time.era.en === time.era.zh ? { yearFormat: { zh: '{year} {era}' } } : {}) }), [time])
  const names = new Map((outline?.entities ?? []).map(e => [e.ref, e]))
  const events = [...(outline?.events ?? [])].sort((a, b) => b.time.older - a.time.older)
  return (
    <section>
      <Breadcrumbs className="crumbs" label={lang === 'zh' ? '路径' : 'Breadcrumb'} items={[{ label: localized(info.title, lang), href: href({ page: 'world', world }) }]} />
      <h1><T en="Timeline" zh="年表" /></h1>
      <p className="note"><T en="Dates as the sources give them; where the sources disagree, the entries say so." zh="日期按原作所载；原作自相矛盾之处见各条目说明。" /></p>
      {!outline ? <StateMessage kind="loading" language={lang} /> : (
        <ol className="timeline">
          {events.map(ev => (
            <li key={ev.id}>
              <TimeText className="year" time={ev.time} system={system || undefined} language={lang} />
              <div>
                <strong>{localized(ev.title, lang)}</strong>
                {ev.summary && <p>{localized(ev.summary, lang)}</p>}
                {ev.participants?.length ? <p className="inline-links">{ev.participants.filter(p => names.has(p.ref)).map(p => (
                  <Link key={p.ref} to={{ page: 'entry', world, id: idOfRef(p.ref) }}>{localized(names.get(p.ref)!.name, lang)}</Link>
                ))}</p> : null}
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
