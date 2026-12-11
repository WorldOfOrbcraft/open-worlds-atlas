// Turns a draft's source file (a path under .sources/) into the world's source record, the locator a claim
// names and a link a reader can follow.
import type { WorldSource, WorldSpec } from './types'

export interface SourceHit { source: WorldSource, locator?: string, url: string }

export function sourceFor(spec: Pick<WorldSpec, 'sources'>, file: string): SourceHit | undefined {
  const byId = spec.sources.find(s => s.id === file)
  if (byId) return { source: byId, url: byId.url }
  // The longest prefix wins.
  const source = [...spec.sources].filter(s => s.prefix && file.startsWith(s.prefix))
    .sort((a, b) => b.prefix!.length - a.prefix!.length)[0]
  if (!source) return undefined
  const rest = file.slice(source.prefix!.length)
  const url = source.fileUrl + rest.split('/').map(encodeURIComponent).join('/')
  return { source, locator: rest, url }
}
