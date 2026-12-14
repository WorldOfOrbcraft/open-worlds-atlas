// The shell shared by the two worlds: header with the world switcher, language and search; the page; the
// footer with the notice and the current world's attribution. Changing world or page swaps the page in place.
import { lazy, Suspense, useEffect, useState, type FormEvent } from 'react'
import type { Lang, SiteIndex, WorldId } from '../data/types'
import { loadIndex } from '../data/load'
import { go, href, useRoute, type Route } from './route'
import { localized } from '@dajiaohuang/orbcraft/content'
import { LangContext, Link, T } from './ui'
import { HomePage, WorldPage } from './pages/WorldPage'
import { AboutPage } from './pages/AboutPage'

const EntryPage = lazy(() => import('./pages/EntryPage'))
const TimelinePage = lazy(() => import('./pages/TimelinePage'))
const SearchPage = lazy(() => import('./pages/SearchPage'))
const MapPage = lazy(() => import('../map/MapPage'))

const initialLang = (): Lang => {
  const saved = localStorage.getItem('lang')
  if (saved === 'en' || saved === 'zh') return saved
  return navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en'
}

export function App() {
  const route = useRoute()
  const [lang, setLang] = useState<Lang>(initialLang)
  const [index, setIndex] = useState<SiteIndex | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => { loadIndex().then(setIndex, e => setError(String(e))) }, [])
  useEffect(() => { document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : 'en'; localStorage.setItem('lang', lang) }, [lang])
  const world = 'world' in route ? route.world : undefined
  const info = index?.worlds.find(w => w.id === world)
  useEffect(() => {
    const base = lang === 'zh' ? '开放世界图集' : 'Open Worlds Atlas'
    document.title = info ? `${localized(info.title, lang)} · ${base}` : base
  }, [info, lang])

  return (
    <LangContext.Provider value={lang}>
      <header className="top">
        <Link to={{ page: 'home' }} className="brand"><T en="Open Worlds Atlas" zh="开放世界图集" /></Link>
        <nav className="worlds" aria-label={lang === 'zh' ? '世界' : 'Worlds'}>
          {(index?.worlds ?? []).map(w => (
            <a key={w.id} href={href(switchTo(route, w.id))} className={w.id === world ? 'on' : ''}
              onClick={e => { if (e.button === 0 && !e.metaKey && !e.ctrlKey) { e.preventDefault(); go(href(switchTo(route, w.id))) } }}>
              {localized(w.title, lang)}
            </a>
          ))}
        </nav>
        <SearchBox initial={route.page === 'search' ? route.query : ''} />
        <button className="lang" onClick={() => setLang(lang === 'zh' ? 'en' : 'zh')} aria-label="Language">
          {lang === 'zh' ? 'EN' : '中文'}
        </button>
      </header>
      <main>
        {error ? <p className="error">{error}</p> : !index ? <p className="loading">…</p> : (
          <Suspense fallback={<p className="loading">…</p>}>
            <Page route={route} index={index} />
          </Suspense>
        )}
      </main>
      <footer className="foot">
        <p><T en="An unofficial, non-commercial fan atlas. Not affiliated with or endorsed by the creators of Grayshore or Valdris."
          zh="非官方、非商业的爱好者图集，与灰岸、瓦尔德里斯的创作者无关联，也未获其认可。" /></p>
        {info ? <p className="attribution">{localized(info.attribution, lang)}</p> : (index?.worlds ?? []).map(w => <p key={w.id} className="attribution">{localized(w.attribution, lang)}</p>)}
        <p><Link to={{ page: 'about' }}><T en="Licences, sources and how to reuse this atlas" zh="许可、来源与复用方法" /></Link></p>
      </footer>
    </LangContext.Provider>
  )
}

// Switching world keeps the kind of page where the other world has it.
function switchTo(route: Route, world: WorldId): Route {
  if (route.page === 'map') return { page: 'map', world }
  if (route.page === 'timeline') return { page: 'timeline', world }
  return { page: 'world', world }
}

function Page({ route, index }: { route: Route, index: SiteIndex }) {
  switch (route.page) {
    case 'home': return <HomePage index={index} />
    case 'about': return <AboutPage index={index} />
    case 'search': return <SearchPage index={index} query={route.query} />
    case 'world': return <WorldPage index={index} world={route.world} />
    case 'map': return <MapPage index={index} world={route.world} focus={route.focus} />
    case 'entry': return <EntryPage index={index} world={route.world} id={route.id} />
    case 'timeline': return <TimelinePage index={index} world={route.world} />
    case 'missing': return <p><T en="Nothing here." zh="此页不存在。" /> <Link to={{ page: 'home' }}><T en="Home" zh="首页" /></Link></p>
  }
}

function SearchBox({ initial }: { initial: string }) {
  const [q, setQ] = useState(initial)
  useEffect(() => setQ(initial), [initial])
  const submit = (e: FormEvent) => { e.preventDefault(); if (q.trim()) go(href({ page: 'search', query: q.trim() })) }
  return (
    <form className="search" role="search" onSubmit={submit}>
      <input value={q} onChange={e => setQ(e.target.value)} onFocus={() => void import('./pages/SearchPage')}
        placeholder="Search · 搜索" aria-label="Search" />
    </form>
  )
}
