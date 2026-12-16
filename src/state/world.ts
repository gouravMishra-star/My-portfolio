import { Vector3, Vector4 } from 'three'

// Hot, per-frame shared state. Deliberately NOT in React state: it is written/read inside rAF loops.

export const CHAPTERS = [
  { id: 'gate', kanji: '壱', jp: '門', en: 'Gate', label: 'Home', minVh: 150 },
  { id: 'path', kanji: '弐', jp: '道', en: 'Path', label: 'About', minVh: 270 },
  { id: 'dojo', kanji: '参', jp: '技', en: 'Dojo', label: 'Skills', minVh: 240 },
  { id: 'shrine', kanji: '肆', jp: '作', en: 'Shrine', label: 'Work', minVh: 320 },
  { id: 'dawn', kanji: '伍', jp: '暁', en: 'Dawn', label: 'Contact', minVh: 190 },
] as const

export const world = {
  /** raw scroll progress 0..1 */
  progress: 0,
  /** scroll velocity in progress/s (signed) */
  velocity: 0,
  /** chapter boundaries as progress fractions, length = CHAPTERS.length + 1 */
  starts: [0, 0.18, 0.4, 0.6, 0.8, 1] as number[],
  time: 0,
  samurai: {
    u: 0,
    speed: 0,
    dir: 1, // +1 walking forward along the path, -1 backward
    yaw: 0,
    pos: new Vector3(),
    tangent: new Vector3(0, 0, -1),
    walking: false,
  },
  camera: { pos: new Vector3(), dist: 0 },
  pointer: { x: 0, y: 0, down: false, world: new Vector3() },
  gust: { pos: new Vector3(), t: 99, power: 0 },
  // x,y,z = position, w = start time; used by the water overlay
  ripples: Array.from({ length: 8 }, () => new Vector4(0, -999, 0, -999)),
  rippleIdx: 0,
}

export function addRipple(x: number, z: number) {
  const r = world.ripples[world.rippleIdx++ % world.ripples.length]
  r.set(x, 0, z, world.time)
}

export function triggerGust(pos: Vector3, power = 1) {
  world.gust.pos.copy(pos)
  world.gust.t = 0
  world.gust.power = power
}

export function chapterAt(p: number) {
  const s = world.starts
  let i = 0
  for (let k = 0; k < CHAPTERS.length; k++) if (p >= s[k]) i = k
  const a = s[i]
  const b = s[i + 1]
  return { i, t: b > a ? Math.min(1, Math.max(0, (p - a) / (b - a))) : 0 }
}
