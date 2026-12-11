// Fetches what the build delivers (public/data/), once per file: the site index, a world's outline, its manifest
// and the chunk that holds an entry. Nothing here imports Orbcraft, so the shell stays small: the outline is read
// as plain JSON with the content pack's types.
import type { ContentEntity, ContentEvent, ContentPack, PackManifest } from '@dajiaohuang/orbcraft/content'
import type { SiteIndex, WorldId } from './types'

const cache = new Map<string, Promise<unknown>>()
export function fetchJson<T>(path: string): Promise<T> {
  let hit = cache.get(path)
  if (!hit) {
    hit = fetch('/' + path).then(r => {
      if (!r.ok) throw Error(`${path}: ${r.status}`)
      return r.json()
    })
    hit.catch(() => cache.delete(path))
    cache.set(path, hit)
  }
  return hit as Promise<T>
}
export function fetchBytes(path: string): Promise<Uint8Array> {
  let hit = cache.get(path)
  if (!hit) {
    hit = fetch('/' + path).then(async r => {
      if (!r.ok) throw Error(`${path}: ${r.status}`)
      return new Uint8Array(await r.arrayBuffer())
    })
    cache.set(path, hit)
  }
  return hit as Promise<Uint8Array>
}

export const loadIndex = () => fetchJson<SiteIndex>('data/index.json')
export const loadOutline = (world: WorldId) => fetchJson<ContentPack>(`data/${world}/outline.json`)

/** The full entity of a ref, from the chunk the manifest's index names. */
export async function loadEntity(world: WorldId, ref: string): Promise<{ entity: ContentEntity | undefined, pack: ContentPack | undefined }> {
  const manifest = await fetchJson<PackManifest>(`data/${world}/manifest.json`)
  const chunk = manifest.index?.[ref]
  if (!chunk) return { entity: undefined, pack: undefined }
  const pack = await fetchJson<ContentPack>(`data/${world}/chunks/${chunk.slice(chunk.lastIndexOf('#') + 1)}.json`)
  return { entity: pack.entities?.find(e => e.ref === ref), pack }
}

export async function loadEvents(world: WorldId): Promise<ContentEvent[]> {
  const outline = await loadOutline(world)
  return outline.events ?? []
}
