import { Vector3, Vector4 } from 'three'

// Hot, per-frame shared state. Deliberately NOT in React state: it is written/read inside rAF loops.

import { scrollState } from './chapters'
export { chapterAt } from './chapters'

export const world = {
  get progress() { return scrollState.progress },
  get velocity() { return scrollState.velocity },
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
