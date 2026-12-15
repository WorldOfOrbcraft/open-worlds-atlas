// A world's dated events on its own calendar, oldest first. Axis values are "larger is older"
// (axis = epochOffset - year); the library's fictional year-count calendar writes the year (formatTime), without digit
// groups ("1000 AS") as the sources write them.
import { useMemo } from 'react'
import { fictionalTimeSystem, formatTime, localized } from '@dajiaohuang/orbcraft/content'
import { idOfRef, type SiteIndex, type WorldId } from '../../data/types'
import { Link, T, useLang } from '../ui'
import { useOutline } from './WorldPage'

export default function TimelinePage({ index, world }: { index: SiteIndex, world: WorldId }) {
  const lang = useLang()
  const info = index.worlds.find(w => w.id === world)!
  const outline = useOutline(world)
  const time = info.time
  const system = useMemo(() => time && fictionalTimeSystem(time.id, time.label, { id: time.id, label: time.label, era: time.era, eraBefore: time.eraBefore, epochOffset: time.epochOffset ?? 0, grouping: false }), [time])
  const names = new Map((outline?.entities ?? []).map(e => [e.ref, e]))
  const events = [...(outline?.events ?? [])].sort((a, b) => b.time.older - a.time.older)
  return (
    <section>
      <p className="crumbs"><Link to={{ page: 'world', world }}>{localized(info.title, lang)}</Link></p>
      <h1><T en="Timeline" zh="年表" /></h1>
      <p className="note"><T en="Dates as the sources give them; where the sources disagree, the entries say so." zh="日期按原作所载；原作自相矛盾之处见各条目说明。" /></p>
      {!outline ? <p className="loading">…</p> : (
        <ol className="timeline">
          {events.map(ev => (
            <li key={ev.id}>
              <span className="year">{formatTime(ev.time, system, { language: lang })}</span>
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
