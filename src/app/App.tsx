// The shell shared by the two worlds (Orbcraft SiteShell): header with the world switcher, search and language; the page; the
// footer with the notice and the current world's attribution. Changing world or page swaps the page in place.
import { lazy, useEffect, useState } from 'react'
import type { Lang, SiteIndex, WorldId } from '../data/types'
import { loadIndex } from '../data/load'
import { href, useRoute, type Route } from './route'
import { localized } from '@dajiaohuang/orbcraft/content'
import { LanguageToggle, navigate, SearchBox, SiteShell, useLanguage, type LanguageOption } from '@dajiaohuang/orbcraft/react/shell'
import { StateMessage } from '@dajiaohuang/orbcraft/react/ui'
import { LangContext, Link, T } from './ui'
import { HomePage, WorldPage } from './pages/WorldPage'
import { AboutPage } from './pages/AboutPage'

const EntryPage = lazy(() => import('./pages/EntryPage'))
const TimelinePage = lazy(() => import('./pages/TimelinePage'))
const SearchPage = lazy(() => import('./pages/SearchPage'))
const MapPage = lazy(() => import('../map/MapPage'))

// Kept under the key the site has always used; a browser whose language is Chinese starts in Chinese.
const LANGUAGES: readonly LanguageOption<Lang>[] = [{ id: 'en', label: 'EN', name: 'English' }, { id: 'zh', label: '中文', name: '中文', lang: 'zh-Hans' }]

export function App() {
  const route = useRoute()
  const [lang, setLang] = useLanguage({ languages: LANGUAGES, storageKey: 'lang' })
  const [index, setIndex] = useState<SiteIndex | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => { loadIndex().then(setIndex, e => setError(String(e))) }, [])
  const world = 'world' in route ? route.world : undefined
  const info = index?.worlds.find(w => w.id === world)
  useEffect(() => {
    const base = lang === 'zh' ? '开放世界图集' : 'Open Worlds Atlas'
    document.title = info ? `${localized(info.title, lang)} · ${base}` : base
  }, [info, lang])
  const loading = <StateMessage kind="loading" language={lang} />

  return (
    <LangContext.Provider value={lang}>
      <SiteShell className="atlas"
        brand={<T en="Open Worlds Atlas" zh="开放世界图集" />}
        nav={(index?.worlds ?? []).map(w => ({ to: href(switchTo(route, w.id)), label: localized(w.title, lang), match: (path: string) => path === `/${w.id}` || path.startsWith(`/${w.id}/`) }))}
        search={<HeaderSearch initial={route.page === 'search' ? route.query : ''} lang={lang} />}
        language={<LanguageToggle languages={LANGUAGES} value={lang} onChange={setLang}
          labels={{ switchTo: option => lang === 'zh' ? `切换到${option.name}` : `Switch to ${option.name}` }} />}
        labels={lang === 'zh' ? { skip: '跳到正文', navigation: '世界', loading: '加载中…' } : { navigation: 'Worlds' }}
        fallback={loading}
        notice={<>
          <p><T en="An unofficial, non-commercial fan atlas. Not affiliated with or endorsed by the creators of Grayshore or Valdris."
            zh="非官方、非商业的爱好者图集，与灰岸、瓦尔德里斯的创作者无关联，也未获其认可。" /></p>
          {info ? <p className="attribution">{localized(info.attribution, lang)}</p> : (index?.worlds ?? []).map(w => <p key={w.id} className="attribution">{localized(w.attribution, lang)}</p>)}
          <p><Link to={{ page: 'about' }}><T en="Licences, sources and how to reuse this atlas" zh="许可、来源与复用方法" /></Link></p>
        </>}>
        {error ? <StateMessage kind="error" language={lang}>{error}</StateMessage> : !index ? loading : <Page route={route} index={index} />}
      </SiteShell>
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

function HeaderSearch({ initial, lang }: { initial: string, lang: Lang }) {
  const [q, setQ] = useState(initial)
  useEffect(() => setQ(initial), [initial])
  return (
    <SearchBox value={q} onChange={value => { setQ(value); void import('./pages/SearchPage') }}
      onSubmit={value => { if (value.trim()) navigate(href({ page: 'search', query: value.trim() })) }}
      placeholder="Search · 搜索" labels={{ search: lang === 'zh' ? '搜索' : 'Search' }} />
  )
}
