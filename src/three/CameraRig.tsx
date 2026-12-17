import { useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { PerspectiveCamera, Vector3 } from 'three'
import { useStore } from '../state/store'
import { chapterAt, world } from '../state/world'
import { clamp, damp, lerp, smooth } from '../lib/rng'
import { groundY } from './Terrain'

type Shot = { back: number; side: number; up: number; ahead: number; lookY: number; fov: number }

// Camera shots in the samurai's path frame (T = direction of travel, R = to his right).
const SHOTS: Shot[] = [
  /* 壱 gate  */ { back: 6.25, side: -1.65, up: 1.35, ahead: 16, lookY: 3.8, fov: 48 },
  /* 弐 path  */ { back: 4.6, side: 1.6, up: 1.9, ahead: 7, lookY: 1.7, fov: 46 },
  /* 参 dojo  */ { back: 3.6, side: -2.3, up: 1.15, ahead: 5, lookY: 2.6, fov: 50 },
  /* 肆 shrine */ { back: 7.8, side: 3.2, up: 3.0, ahead: 11, lookY: 3.0, fov: 44 },
  /* 伍 dawn  */ { back: 8.6, side: 0.4, up: 2.0, ahead: 14, lookY: 4.4, fov: 40 },
]

const T = new Vector3()
const R = new Vector3()
const want = new Vector3()
const look = new Vector3()
const tmp: Shot = { back: 0, side: 0, up: 0, ahead: 0, lookY: 0, fov: 0 }
const keys = Object.keys(SHOTS[0]) as (keyof Shot)[]

export function CameraRig() {
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const size = useThree((s) => s.size)
  const state = useMemo(() => ({ pos: new Vector3(), look: new Vector3(), intro: 0, init: false }), [])

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 1 / 20)
    const S = world.samurai
    const { i, t } = chapterAt(world.progress)
    const a = SHOTS[i]
    const b = SHOTS[Math.min(i + 1, SHOTS.length - 1)]
    const k = smooth(0.62, 1, t)
    for (const key of keys) tmp[key] = lerp(a[key], b[key], k)

    const started = useStore.getState().sceneReady
    state.intro = damp(state.intro, started ? 1 : 0, 0.9, dt)
    const aspect = size.width / Math.max(1, size.height)
    const narrow = aspect < 1 ? 1 + (1 - aspect) * 0.9 : 1

    T.copy(S.tangent)
    R.set(-T.z, 0, T.x)

    const back = (tmp.back + (1 - state.intro) * 5.5) * narrow
    const up = tmp.up + (1 - state.intro) * 0.6
    const px = world.pointer.x
    const py = world.pointer.y
    want.copy(S.pos).addScaledVector(T, -back).addScaledVector(R, tmp.side * (aspect < 1 ? 0.18 : 1) + px * 0.42)
    want.y += up + py * 0.17 + Math.sin(world.time * 0.35) * 0.05
    want.y = Math.max(want.y, groundY(want.x, want.z) + 0.8)

    look.copy(S.pos).addScaledVector(T, tmp.ahead).addScaledVector(R, -px * 0.9)
    look.y += tmp.lookY + (aspect < 1 && i === 0 ? 1.55 * (1 - k) : 0) + py * 0.5

    if (!state.init) {
      state.pos.copy(want)
      state.look.copy(look)
      state.init = true
    }
    const lam = 3.2
    state.pos.x = damp(state.pos.x, want.x, lam, dt)
    state.pos.y = damp(state.pos.y, want.y, lam, dt)
    state.pos.z = damp(state.pos.z, want.z, lam, dt)
    state.look.x = damp(state.look.x, look.x, lam * 1.3, dt)
    state.look.y = damp(state.look.y, look.y, lam * 1.3, dt)
    state.look.z = damp(state.look.z, look.z, lam * 1.3, dt)

    camera.position.copy(state.pos)
    camera.lookAt(state.look)
    const fov = tmp.fov + (1 - state.intro) * 6 + clamp(Math.abs(world.velocity) * 60, 0, 6)
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = damp(camera.fov, fov, 4, dt)
      camera.updateProjectionMatrix()
    }
    world.camera.pos.copy(camera.position)
    world.camera.dist = camera.position.distanceTo(S.pos)
  })
  return null
}
