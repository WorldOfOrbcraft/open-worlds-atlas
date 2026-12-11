// Turns a draft's source file (a path under .sources/) into the world's source record, the locator a claim
// names and a link a reader can follow.
import type { WorldSource, WorldSpec } from './types'

export interface SourceHit { source: WorldSource, locator?: string, url: string }

export function sourceFor(spec: Pick<WorldSpec, 'sources'>, file: string): SourceHit | undefined {
  const byId = spec.sources.find(s => s.id === file)
  if (byId) return { source: byId, url: byId.url }
  // The longest prefix wins: "elegor/main_" before "elegor/".
  const source = [...spec.sources].filter(s => s.prefix && file.startsWith(s.prefix))
    .sort((a, b) => b.prefix!.length - a.prefix!.length)[0]
  if (!source) return undefined
  const rest = file.slice(source.prefix!.length)
  if (file.startsWith('elegor/')) {
    // Text dumps of web pages: main_<page>.html.txt is elegor.world/<page>; a_b_c.html.txt is lore.elegor.world/a/b/c.
    const page = rest.replace(/\.html\.txt$/, '')
    const path = source.id === 'elegor-site' ? (page === 'index' ? '' : page) : page.split('_').join('/')
    const url = source.fileUrl + path
    return { source, locator: url, url }
  }
  const url = source.fileUrl + rest.split('/').map(encodeURIComponent).join('/')
  return { source, locator: rest, url }
}
