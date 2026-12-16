import { CatmullRomCurve3, Vector3 } from 'three'
import { clamp, fbm2, smooth, lerp } from './rng'
import { chapterAt } from '../state/world'

// The one path through the whole world. u = distance along it in metres.
const pts = [
  [0, 8],
  [0, -30],
  [7, -75],
  [3, -120],
  [-8, -165],
  [-3, -210],
  [0, -250],
  [0, -310],
].map(([x, z]) => new Vector3(x, 0, z))

const curve = new CatmullRomCurve3(pts, false, 'centripetal')
curve.arcLengthDivisions = 1200
export const PATH_LENGTH = curve.getLength()

// Where things live along u (metres)
export const ZONES = {
  gate: { u0: 0, u1: 38 },
  path: { u0: 38, u1: 100 },
  dojo: { u0: 100, u1: 158 },
  shrine: { u0: 158, u1: 214 },
  dawn: { u0: 214, u1: 252 },
}
export const TORII_GATE_U = 15
export const TORII_SHRINE_U = 162
export const SAMURAI_END_U = 241

export function pointAt(u: number, out = new Vector3()) {
  return curve.getPointAt(clamp(u / PATH_LENGTH), out)
}
export function tangentAt(u: number, out = new Vector3()) {
  curve.getTangentAt(clamp(u / PATH_LENGTH), out)
  out.y = 0
  return out.normalize()
}
const _t = new Vector3()
export function placeAt(u: number, offset: number, out = new Vector3()) {
  pointAt(u, out)
  tangentAt(u, _t)
  out.x += -_t.z * offset
  out.z += _t.x * offset
  return out
}
export function yawAt(u: number) {
  tangentAt(u, _t)
  return Math.atan2(_t.x, _t.z)
}

// -- path samples for distance queries -------------------------------------------------------
const SAMPLES = 420
const samples: Vector3[] = []
for (let i = 0; i <= SAMPLES; i++) samples.push(curve.getPointAt(i / SAMPLES))

/** Nearest point on the path: distance in metres and the arc-length u of that point. */
export function pathInfo(x: number, z: number) {
  let best = 1e9
  let bi = 0
  for (let i = 0; i <= SAMPLES; i++) {
    const p = samples[i]
    const d = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z)
    if (d < best) {
      best = d
      bi = i
    }
  }
  return { d: Math.sqrt(best), u: (bi / SAMPLES) * PATH_LENGTH }
}
export function distToPath(x: number, z: number) {
  return pathInfo(x, z).d
}

// -- terrain -----------------------------------------------------------------------------------
export const LAKE_A = { cx: 0, cz: 14, ax: 92, az: 46 }
export const LAKE_B = { cx: 0, cz: -290, ax: 96, az: 76 }
export const WATER_Y = -0.28

/** Small islands that carry the hero cherry trees in the lakes. */
export const ISLANDS = [
  { x: 12, z: 3, r: 10 },
  { x: -14, z: -16, r: 6.5 },
  { x: 13, z: -262, r: 8 },
  { x: -15, z: -240, r: 6 },
]
function islandMask(x: number, z: number) {
  let m = 0
  for (const i of ISLANDS) {
    const wob = (fbm2(x * 0.15 + i.x, z * 0.15 + i.z) - 0.5) * 0.35
    const d = Math.hypot(x - i.x, z - i.z) / i.r + wob
    m = Math.max(m, smooth(1.0, 0.55, d))
  }
  return m
}

function lakeDepth(x: number, z: number, l: { cx: number; cz: number; ax: number; az: number }) {
  const wob = (fbm2(x * 0.02 + 11, z * 0.02 + 3) - 0.5) * 0.22
  const d = Math.sqrt(((x - l.cx) / l.ax) ** 2 + ((z - l.cz) / l.az) ** 2) + wob
  return smooth(1.0, 0.8, d) // 0 on land .. 1 deep in lake
}

/** Returns terrain height. `dike` keeps a raised causeway under the path through the lakes. */
export function terrainHeight(x: number, z: number, dPath?: number) {
  const rolling = (fbm2(x * 0.035, z * 0.035) - 0.5) * 1.1 + (fbm2(x * 0.12, z * 0.12) - 0.5) * 0.25
  let h = rolling * smooth(3, 14, dPath ?? 99) // flat near the path
  const depth = Math.max(lakeDepth(x, z, LAKE_A), lakeDepth(x, z, LAKE_B))
  h = lerp(h, -1.6, depth)
  h = lerp(h, 0.14, islandMask(x, z))
  const d = dPath ?? distToPath(x, z)
  const dike = 1 - smooth(2.4, 6.5, d)
  h = lerp(h, 0, dike)
  return h
}

export function inLake(x: number, z: number) {
  return terrainHeight(x, z) < WATER_Y + 0.05
}

// -- walking anchors per chapter ------------------------------------------------------------------
const WALK = [
  { u0: 0, u1: 36, m0: 0.22, m1: 0.96 },
  { u0: 36, u1: 100, m0: 0, m1: 1 },
  { u0: 100, u1: 158, m0: 0, m1: 1 },
  { u0: 158, u1: 214, m0: 0, m1: 1 },
  { u0: 214, u1: SAMURAI_END_U, m0: 0, m1: 0.6 },
]

export function targetU(p: number) {
  const { i, t } = chapterAt(p)
  const c = WALK[i]
  const k = clamp((t - c.m0) / (c.m1 - c.m0))
  return lerp(c.u0, c.u1, i === 0 ? smooth(0, 1, k) : k)
}
