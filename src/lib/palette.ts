import { Color } from 'three'
import { clamp, lerp } from './rng'

export type Palette = {
  skyTop: Color
  skyMid: Color
  skyHorizon: Color
  fog: Color
  fogDensity: number
  hemiSky: Color
  hemiGround: Color
  hemiI: number
  keyColor: Color
  keyI: number
  fillColor: Color
  fillI: number
  moonColor: Color
  moonAlpha: number
  sunAmount: number
  stars: number
  bloom: number
  env: number
  lantern: number // how strongly lanterns glow (they need to be seen at night)
  ridge: Color // dark colour of mountain silhouettes
  grade: Color // custom shader lighting tint (petals, blossoms, grass)
  gradeI: number
}

const c = (hex: string) => new Color(hex)

const mk = (o: Partial<Record<keyof Palette, any>>): Palette => ({
  skyTop: c('#000000'),
  skyMid: c('#000000'),
  skyHorizon: c('#000000'),
  fog: c('#000000'),
  fogDensity: 0.012,
  hemiSky: c('#000000'),
  hemiGround: c('#000000'),
  hemiI: 0.5,
  keyColor: c('#ffffff'),
  keyI: 1,
  fillColor: c('#ffffff'),
  fillI: 0.5,
  moonColor: c('#fff1cf'),
  moonAlpha: 1,
  sunAmount: 0,
  stars: 1,
  bloom: 0.8,
  env: 0.6,
  lantern: 1,
  ridge: c('#10142e'),
  grade: c('#ffffff'),
  gradeI: 1,
  ...o,
})

export const PALETTES = {
  dusk: mk({
    skyTop: c('#1b1a4a'),
    skyMid: c('#6b3f86'),
    skyHorizon: c('#f08a74'),
    fog: c('#6a4a7d'),
    fogDensity: 0.0125,
    hemiSky: c('#8f7ac4'),
    hemiGround: c('#2a2038'),
    hemiI: 0.9,
    keyColor: c('#ffd8b0'),
    keyI: 2.2,
    fillColor: c('#b9a0ff'),
    fillI: 0.9,
    moonColor: c('#fff0cc'),
    moonAlpha: 1,
    stars: 0.35,
    bloom: 0.95,
    env: 0.75,
    lantern: 0.9,
    ridge: c('#221a40'),
    grade: c('#e2c4ff'),
    gradeI: 1.0,
  }),
  night: mk({
    skyTop: c('#04071b'),
    skyMid: c('#0c1744'),
    skyHorizon: c('#2f4390'),
    fog: c('#14214f'),
    fogDensity: 0.0145,
    hemiSky: c('#5a73c8'),
    hemiGround: c('#14182a'),
    hemiI: 0.85,
    keyColor: c('#a9c1ff'),
    keyI: 2.4,
    fillColor: c('#7f8fe6'),
    fillI: 0.8,
    moonColor: c('#f4f1e0'),
    moonAlpha: 1,
    stars: 1,
    bloom: 0.8,
    env: 0.55,
    lantern: 1.15,
    ridge: c('#0b1030'),
    grade: c('#a9bbff'),
    gradeI: 0.95,
  }),
  predawn: mk({
    skyTop: c('#1b2152'),
    skyMid: c('#5b4d94'),
    skyHorizon: c('#e29aa8'),
    fog: c('#7a6aa0'),
    fogDensity: 0.0125,
    hemiSky: c('#9c8ad8'),
    hemiGround: c('#2a2440'),
    hemiI: 0.95,
    keyColor: c('#ffd4b8'),
    keyI: 2.0,
    fillColor: c('#a9b0ff'),
    fillI: 0.8,
    moonColor: c('#fff0e0'),
    moonAlpha: 0.7,
    sunAmount: 0.15,
    stars: 0.4,
    bloom: 0.9,
    env: 0.7,
    lantern: 0.8,
    ridge: c('#2a2250'),
    grade: c('#ffd0e8'),
    gradeI: 1.0,
  }),
  dawn: mk({
    skyTop: c('#3a5da8'),
    skyMid: c('#e59db2'),
    skyHorizon: c('#ffd29a'),
    fog: c('#f0bfae'),
    fogDensity: 0.0105,
    hemiSky: c('#ffd4c0'),
    hemiGround: c('#5a4558'),
    hemiI: 1.25,
    keyColor: c('#ffc890'),
    keyI: 3.0,
    fillColor: c('#a8bcff'),
    fillI: 0.7,
    moonColor: c('#ffffff'),
    moonAlpha: 0,
    sunAmount: 1,
    stars: 0,
    bloom: 0.8,
    env: 0.85,
    lantern: 0.35,
    ridge: c('#6d5a8c'),
    grade: c('#ffe0d0'),
    gradeI: 1.25,
  }),
  sumi: mk({
    skyTop: c('#e7e0cf'),
    skyMid: c('#eee8d9'),
    skyHorizon: c('#f6f1e4'),
    fog: c('#e4dccb'),
    fogDensity: 0.0165,
    hemiSky: c('#f2ecde'),
    hemiGround: c('#8f887a'),
    hemiI: 1.4,
    keyColor: c('#fff7e8'),
    keyI: 2.4,
    fillColor: c('#e8e0cf'),
    fillI: 0.9,
    moonColor: c('#d2321f'), // the moon becomes the red hanko disc
    moonAlpha: 1,
    stars: 0,
    bloom: 0.2,
    env: 0.7,
    lantern: 0.2,
    ridge: c('#8d8779'),
    grade: c('#f7f2e5'),
    gradeI: 1.1,
  }),
}

// Which palette plays at which scroll progress in the (default) night theme.
const TIMELINE: [number, Palette][] = [
  [0.0, PALETTES.dusk],
  [0.16, PALETTES.dusk],
  [0.3, PALETTES.night],
  [0.62, PALETTES.night],
  [0.82, PALETTES.predawn],
  [0.96, PALETTES.dawn],
  [1.0, PALETTES.dawn],
]

/** The live, blended palette every renderer reads from. */
export const atmo: Palette = mk({})

const NUM_KEYS = ['fogDensity', 'hemiI', 'keyI', 'fillI', 'moonAlpha', 'sunAmount', 'stars', 'bloom', 'env', 'lantern', 'gradeI'] as const
const COL_KEYS = ['skyTop', 'skyMid', 'skyHorizon', 'fog', 'hemiSky', 'hemiGround', 'keyColor', 'fillColor', 'moonColor', 'ridge', 'grade'] as const

function mixInto(out: Palette, a: Palette, b: Palette, t: number) {
  for (const k of NUM_KEYS) out[k] = lerp(a[k], b[k], t)
  for (const k of COL_KEYS) out[k].copy(a[k]).lerp(b[k], t)
}

const scratch = mk({})
/**
 * weights: night/dawn/sumi, summing to 1. In `night` the palette follows the scroll
 * (dusk -> night -> dawn); `dawn` locks a golden morning; `sumi` locks the paper palette.
 */
export function updateAtmosphere(p: number, w: { night: number; dawn: number; sumi: number }) {
  p = clamp(p)
  let i = 0
  while (i < TIMELINE.length - 2 && p > TIMELINE[i + 1][0]) i++
  const [p0, a] = TIMELINE[i]
  const [p1, b] = TIMELINE[i + 1]
  const t = clamp((p - p0) / Math.max(1e-5, p1 - p0))
  const k = t * t * (3 - 2 * t)
  mixInto(atmo, a, b, k)
  if (w.dawn > 0.001) {
    mixInto(scratch, atmo, PALETTES.dawn, w.dawn)
    copyPalette(atmo, scratch)
  }
  if (w.sumi > 0.001) {
    mixInto(scratch, atmo, PALETTES.sumi, w.sumi)
    copyPalette(atmo, scratch)
  }
}

function copyPalette(dst: Palette, src: Palette) {
  for (const k of NUM_KEYS) dst[k] = src[k]
  for (const k of COL_KEYS) dst[k].copy(src[k])
}
