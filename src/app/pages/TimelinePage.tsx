// A world's dated events on its own calendar, oldest first. Axis values are "larger is older"
// (axis = epochOffset - year), so the year shown is epochOffset - axis.
import { localized, type ContentEvent } from '@dajiaohuang/orbcraft/content'
import { idOfRef, type SiteIndex, type WorldId } from '../../data/types'
import { Link, T, useLang } from '../ui'
import { useOutline } from './WorldPage'

export default function TimelinePage({ index, world }: { index: SiteIndex, world: WorldId }) {
  const lang = useLang()
  const info = index.worlds.find(w => w.id === world)!
  const outline = useOutline(world)
  const cal = { offset: info.time?.epochOffset ?? 0, era: info.time?.era ?? { en: '', zh: '' }, before: info.time?.eraBefore }
  const names = new Map((outline?.entities ?? []).map(e => [e.ref, e]))
  const events = [...(outline?.events ?? [])].sort((a, b) => b.time.older - a.time.older)
  const year = (ev: ContentEvent) => {
    const y = cal.offset - ev.time.older
    return y < 0 && cal.before ? `${-y} ${localized(cal.before, lang)}` : `${y} ${localized(cal.era, lang)}`
  }
  return (
    <section>
      <p className="crumbs"><Link to={{ page: 'world', world }}>{localized(info.title, lang)}</Link></p>
      <h1><T en="Timeline" zh="年表" /></h1>
      <p className="note"><T en="Dates as the sources give them; where the sources disagree, the entries say so." zh="日期按原作所载；原作自相矛盾之处见各条目说明。" /></p>
      {!outline ? <p className="loading">…</p> : (
        <ol className="timeline">
          {events.map(ev => (
            <li key={ev.id}>
              <span className="year">{year(ev)}</span>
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
