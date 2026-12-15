// The map's look: Orbcraft's print palette (light) with this atlas's own colours over it — pale land tints, a blue-grey
// sea, brown borders and dashed red routes. The values are the ones the map drew before 0.27; only where they live moved.
import { mergeTheme, themeFor } from '@dajiaohuang/orbcraft/themes'

const SANS = 'system-ui, sans-serif'

export const OPEN_WORLDS_THEME = mergeTheme(themeFor('print', 'light'), {
  name: 'open-worlds',
  background: '#c9dbe6',
  ocean: '#c9dbe6',
  graticule: { stroke: 'rgba(60,80,100,0.18)', width: 0.6, label: { font: `10px ${SANS}`, fill: 'rgba(40,60,80,0.7)', halo: 'transparent', haloWidth: 0 } },
  region: {
    land: '#e9e2cf', water: '#c9dbe6', fillOpacity: 1,
    stroke: { stroke: '#8a7f6a', width: 0.8 },
    tints: ['#e8dcc0', '#dfe5c8', '#e6d3c3', '#d9e0d3', '#ece0cc', '#e1d6e2'],
  },
  label: {
    place: { font: `12px ${SANS}`, fill: '#1d1d1d', halo: 'rgba(255,255,255,0.85)', haloWidth: 3 },
    region: { font: `600 13px ${SANS}`, fill: '#4a4234', halo: 'transparent', haloWidth: 0 },
  },
  point: { fill: '#1f3b57', stroke: '#fff', radius: 4, selectedRadius: 6, selected: '#c0392b' },
  line: { road: { stroke: '#8b3a2e', width: 1.6, dash: [6, 4] } },
  scaleBar: { stroke: '#333', fill: 'rgba(255,255,255,0.7)', text: { font: `11px ${SANS}`, fill: '#333', halo: 'transparent', haloWidth: 0 } },
})

/** Ruins and landmarks: a second point colour the theme has no field for. */
export const LANDMARK_POINT = '#6c3483'
