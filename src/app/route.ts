// Paths the site answers, read from and written by Orbcraft's shell history (./react/shell navigate, usePath, Link):
// switching worlds or pages never reloads.
import { navigate, usePath, useSearch } from '@dajiaohuang/orbcraft/react/shell'
import { WORLD_IDS, type WorldId } from '../data/types'

export type Route =
  | { page: 'home' }
  | { page: 'about' }
  | { page: 'search', query: string }
  | { page: 'world', world: WorldId }
  | { page: 'map', world: WorldId, focus?: string }
  | { page: 'entry', world: WorldId, id: string }
  | { page: 'timeline', world: WorldId }
  | { page: 'missing' }

export function parse(path: string, search = ''): Route {
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent)
  if (!parts.length) return { page: 'home' }
  if (parts[0] === 'about' && parts.length === 1) return { page: 'about' }
  if (parts[0] === 'search') return { page: 'search', query: new URLSearchParams(search).get('q') ?? '' }
  const world = parts[0] as WorldId
  if (!WORLD_IDS.includes(world)) return { page: 'missing' }
  if (parts.length === 1) return { page: 'world', world }
  if (parts[1] === 'map' && parts.length === 2) return { page: 'map', world, focus: new URLSearchParams(search).get('at') ?? undefined }
  if (parts[1] === 'timeline' && parts.length === 2) return { page: 'timeline', world }
  if (parts[1] === 'entries' && parts.length === 3) return { page: 'entry', world, id: parts[2] }
  return { page: 'missing' }
}

export function href(route: Route): string {
  switch (route.page) {
    case 'home': return '/'
    case 'about': return '/about'
    case 'search': return `/search?q=${encodeURIComponent(route.query)}`
    case 'world': return `/${route.world}`
    case 'map': return `/${route.world}/map${route.focus ? `?at=${encodeURIComponent(route.focus)}` : ''}`
    case 'timeline': return `/${route.world}/timeline`
    case 'entry': return `/${route.world}/entries/${encodeURIComponent(route.id)}`
    case 'missing': return '/'
  }
}

/** The route of the address bar, kept current by the library's history (`navigate`, `Link`, back and forward). */
export function useRoute(): Route {
  return parse(usePath(), useSearch())
}

/** Go to a route without a reload. */
export const go = (route: Route) => navigate(href(route))
