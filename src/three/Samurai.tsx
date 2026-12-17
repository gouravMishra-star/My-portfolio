import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { AnimationMixer, Bone, CanvasTexture, Group, LoopRepeat, Mesh, Object3D, Quaternion, Vector3 } from 'three'
import { world } from '../state/world'
import { damp, smooth } from '../lib/rng'
import { placeAt, tangentAt, targetU, SAMURAI_END_U } from '../lib/path'
import { groundY } from './Terrain'

const URL = `${import.meta.env.BASE_URL}models/samurai.glb`
/** If the model faces the wrong way along the path, tweak this (radians). */
const FACING = 0
/** Phase of the walk cycle used as the standing pose. */
const IDLE_PHASE = 0.0
const SCALE = 1.04
const MAX_SPEED = 6.2

const _t = new Vector3()
const _qi = new Quaternion()
const _qb = new Quaternion()
const AX = new Vector3(1, 0, 0)
const AY = new Vector3(0, 1, 0)

function angleDelta(a: number, b: number) {
  let d = (b - a) % (Math.PI * 2)
  if (d > Math.PI) d -= Math.PI * 2
  if (d < -Math.PI) d += Math.PI * 2
  return d
}

export function Samurai() {
  const gltf = useGLTF(URL)
  const contact = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 64
    const ctx = canvas.getContext('2d')!
    const shade = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    shade.addColorStop(0, 'rgba(10,5,14,.67)')
    shade.addColorStop(1, 'rgba(10,5,14,0)')
    ctx.fillStyle = shade
    ctx.fillRect(0, 0, 64, 64)
    return new CanvasTexture(canvas)
  }, [])
  const group = useRef<Group>(null)
  const offs = useRef({ Spine01: new Quaternion(), Head: new Quaternion() }).current
  const state = useRef({ phase: IDLE_PHASE, v: 0, run: 0, moving: false, yaw: 0, init: false, breath: 0 })

  const { scene, mixer, walk, run, bones } = useMemo(() => {
    const scene = gltf.scene
    const mixer = new AnimationMixer(scene)
    const find = (n: string) => gltf.animations.find((a) => a.name === n)!
    const walk = mixer.clipAction(find('walk'))
    const run = mixer.clipAction(find('run'))
    for (const a of [walk, run]) {
      a.setLoop(LoopRepeat, Infinity)
      a.timeScale = 0
      a.play()
    }
    const bones: Record<string, Bone | undefined> = {}
    scene.traverse((o: Object3D) => {
      if ((o as Bone).isBone) bones[o.name] = o as Bone
      const m = o as Mesh
      if (m.isMesh) {
        m.castShadow = true
        m.receiveShadow = true
        m.frustumCulled = false
      }
    })
    return { scene, mixer, walk, run, bones }
  }, [gltf])

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 1 / 20)
    const s = state.current
    const S = world.samurai
    const target = Math.min(targetU(world.progress), SAMURAI_END_U)

    if (!s.init) {
      S.u = target
      s.init = true
      s.yaw = Math.atan2(tangentAt(S.u, _t).x, _t.z)
    }

    // ---- follower chase with hysteresis (starts moving beyond 0.7m, stops inside 0.06m)
    let diff = target - S.u
    // a very long jump (chapter nav, dragging the scrollbar): warp to just behind the target and run the rest
    if (Math.abs(diff) > 34) {
      S.u = target - Math.sign(diff) * 34
      diff = target - S.u
    }
    const ad = Math.abs(diff)
    if (!s.moving && ad > 0.7) s.moving = true
    if (s.moving && ad < 0.06) s.moving = false
    const wantDir = diff >= 0 ? 1 : -1
    let desired = 0
    if (s.moving) desired = Math.min(MAX_SPEED, 0.7 + ad * 1.25)
    // turn before walking, so he never moonwalks
    const baseYaw = Math.atan2(tangentAt(S.u, _t).x, _t.z) + (wantDir < 0 ? Math.PI : 0)
    const turnErr = Math.abs(angleDelta(s.yaw, baseYaw))
    if (turnErr > 0.9) desired *= 0.15
    s.yaw += angleDelta(s.yaw, baseYaw) * (1 - Math.exp(-(s.moving ? 6 : 4) * dt))
    s.v = damp(s.v, desired, desired > s.v ? 3.2 : 5.5, dt)
    if (s.v < 0.02 && desired === 0) s.v = 0
    if (s.v > 0) {
      S.dir = turnErr < 1.4 ? wantDir : S.dir
      S.u += S.dir * Math.min(s.v * dt, ad)
    }
    S.speed = s.v
    S.walking = s.v > 0.12
    S.yaw = s.yaw

    // ---- pose
    s.run = smooth(2.5, 3.7, s.v)
    if (S.walking) {
      const cycleLen = 1.7 + s.run * 1.35
      s.phase = (s.phase + (s.v / cycleLen) * dt) % 1
    } else {
      // ease back to the standing phase
      const d = angleDelta(s.phase * Math.PI * 2, IDLE_PHASE * Math.PI * 2) / (Math.PI * 2)
      s.phase = (s.phase + d * (1 - Math.exp(-5 * dt)) + 1) % 1
    }
    // undo last frame's procedural offsets (the mixer only rewrites a bone when its clip value changes)
    for (const k of ['Spine01', 'Head'] as const) {
      const bn = bones[k]
      if (bn) bn.quaternion.multiply(_qi.copy(offs[k]).invert())
    }
    walk.time = s.phase * walk.getClip().duration
    run.time = s.phase * run.getClip().duration
    walk.weight = 1 - s.run
    run.weight = s.run
    mixer.update(0)

    // ---- placement
    placeAt(S.u, 0, S.pos)
    S.pos.y = groundY(S.pos.x, S.pos.z) + 0.05
    tangentAt(S.u, S.tangent)
    const g = group.current
    if (g) {
      g.position.copy(S.pos)
      g.rotation.y = s.yaw + FACING
      g.scale.setScalar(SCALE)
    }

    // ---- procedural life on top of the clip pose (clips rewrite these bones every frame)
    s.breath += dt * (S.walking ? 0 : 1.3)
    const b = Math.sin(s.breath) * (1 - Math.min(1, s.v))
    const still = 1 - Math.min(1, s.v)
    const sp = bones['Spine01']
    if (sp) {
      offs.Spine01.setFromAxisAngle(AX, b * 0.012)
      sp.quaternion.multiply(offs.Spine01)
    }
    const hd = bones['Head']
    if (hd) {
      offs.Head.setFromAxisAngle(AY, world.pointer.x * 0.28 * still)
      offs.Head.multiply(_qb.setFromAxisAngle(AX, -world.pointer.y * 0.08 * still))
      hd.quaternion.multiply(offs.Head)
    }
  })

  return (
    <group ref={group}>
      <mesh position={[0, .008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.36, 1.04]} />
        <meshBasicMaterial map={contact} transparent depthWrite={false} />
      </mesh>
      <primitive object={scene} />
    </group>
  )
}

useGLTF.preload(URL)
