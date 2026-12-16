// The files a world keeps under worlds/<id>/ and the files the build delivers under public/data/<id>/.
// Shared by the build scripts and the site, so both read one definition.
import type { Camera, ProjectionId } from '@dajiaohuang/orbcraft'
import type { LocalizedText, TimeAxis, WorldFrame } from '@dajiaohuang/orbcraft/content'

export const WORLD_IDS = ['grayshore', 'valdris'] as const
export type WorldId = typeof WORLD_IDS[number]
export type Lang = 'en' | 'zh'

/** A source as world.json lists it: a SourceRecord, plus how to turn a draft's source file into a link. */
export interface WorldSource {
  id: string
  title: string
  authors?: string[]
  url: string
  locator?: string
  license: string
  accessed: string
  /** Draft source files starting with this prefix belong to this source. */
  prefix?: string
  /** Base of a link to one file: the rest of the file name after `prefix` is appended (see sourceLink). */
  fileUrl?: string
}

export interface MapSpec {
  kind: 'sphere' | 'plane' | 'none'
  projection?: ProjectionId
  camera?: Camera
  minZoom?: number
  maxZoom?: number
  regions?: string
  regionsNature?: 'scientific' | 'editorial' | 'illustrative'
  /** Boundaries densified for display (illustrative vertices), for authored coarse maps only. */
  refine?: { maxSegment: number, roughness: number, seed: string }
  /** Source file or source id the map's layer is drawn after. */
  source?: string
  note: LocalizedText
}

/** worlds/<id>/world.json */
export interface WorldSpec {
  id: WorldId
  title: LocalizedText
  tagline: LocalizedText
  license: { source: string, content: string, url: string }
  attribution: LocalizedText
  sources: WorldSource[]
  frame: WorldFrame
  time?: TimeAxis & { kind: 'fictional' }
  map: MapSpec
}

/** One entry as drafted and reviewed (worlds/<id>/entries/*.json). */
export interface DraftEntry {
  id: string
  type: string
  name: LocalizedText
  aliases?: LocalizedText[]
  summary: LocalizedText
  body: LocalizedText
  region?: string
  related?: string[]
  sources: { file: string, section?: string }[]
  claims: (LocalizedText & { file: string, section?: string })[]
  pending?: string[]
}

export interface DraftPlace {
  id: string
  kind: string
  name: LocalizedText
  region?: string
  note: LocalizedText
  hint?: LocalizedText
  file: string
}

export interface DraftEvent {
  id: string
  name: LocalizedText
  year: number
  yearText: string
  era?: string
  age?: string
  note: LocalizedText
  related?: string[]
  places?: string[]
  file: string
}

export interface DraftRoute {
  id: string
  name: LocalizedText
  stops: string[]
  note: LocalizedText
  file: string
}

export interface DraftFile {
  world: WorldId
  entries: DraftEntry[]
  places?: DraftPlace[]
  events?: DraftEvent[]
  routes?: DraftRoute[]
}

/** worlds/<id>/map/places.json: where the site puts an entry or place on its map. */
export interface PlacedPoint {
  at: [number, number]
  nature: 'scientific' | 'illustrative'
  note?: string
}

/** public/data/index.json: what the shell needs to list the worlds and open one. */
export interface SiteIndex {
  generatedAt: string
  worlds: {
    id: WorldId
    title: LocalizedText
    tagline: LocalizedText
    license: WorldSpec['license']
    attribution: LocalizedText
    map: Omit<MapSpec, 'refine'>
    time?: WorldSpec['time']
    frame: WorldFrame
    counts: { entries: number, events: number, places: number, regions: number }
    files: { outline: string, manifest: string, regions?: string, features?: string }
  }[]
}

/** The editorial kinds of entries, in the order lists show them, with their labels. */
export const ENTRY_KINDS: Record<string, LocalizedText> = {
  overview: { en: 'Overview', zh: '总览' },
  region: { en: 'Regions', zh: '地区' },
  settlement: { en: 'Settlements', zh: '聚落' },
  landmark: { en: 'Landmarks', zh: '地标' },
  ruin: { en: 'Ruins', zh: '遗迹' },
  place: { en: 'Places', zh: '地点' },
  route: { en: 'Routes', zh: '路线' },
  polity: { en: 'Polities', zh: '政体' },
  faction: { en: 'Factions', zh: '派系' },
  institution: { en: 'Institutions', zh: '机构' },
  person: { en: 'People', zh: '人物' },
  people: { en: 'Peoples', zh: '族群' },
  age: { en: 'Ages', zh: '时代' },
  era: { en: 'Eras', zh: '纪' },
  lore: { en: 'Lore', zh: '传说与设定' },
  concept: { en: 'Concepts', zh: '概念' },
  magic: { en: 'Magic', zh: '魔法' },
  technology: { en: 'Technology', zh: '技术' },
  economy: { en: 'Economy', zh: '经济' },
  society: { en: 'Society', zh: '社会' },
  language: { en: 'Languages', zh: '语言' },
}

/** Orbcraft entity type of each editorial kind (core and setting profiles). */
export const ENTITY_TYPE: Record<string, string> = {
  overview: 'continent', region: 'region', settlement: 'settlement', landmark: 'landmark', ruin: 'landmark',
  place: 'place', route: 'place', polity: 'polity', faction: 'faction', institution: 'organization', person: 'character',
  people: 'people', age: 'event-topic', era: 'event-topic', lore: 'concept', concept: 'concept', magic: 'concept',
  technology: 'concept', economy: 'concept', society: 'concept', language: 'concept',
}

export const refOf = (world: string, id: string) => `${world}:entry:${id}`
export const idOfRef = (ref: string) => ref.slice(ref.lastIndexOf(':') + 1)
