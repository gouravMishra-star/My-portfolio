import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { PerformanceMonitor, Sparkles } from '@react-three/drei'
import { Group, NoToneMapping, PCFShadowMap, Plane, Raycaster, Vector2, Vector3 } from 'three'
import { useStore } from '../state/store'
import { TIERS, detectInitialTier, higherTier, lowerTier } from '../lib/quality'
import { WATER_Y, TORII_GATE_U, TORII_SHRINE_U } from '../lib/path'
import { addRipple, triggerGust, world } from '../state/world'
import { damp } from '../lib/rng'
import { Atmosphere } from './Atmosphere'
import { Sky } from './Sky'
import { Backdrop } from './Backdrop'
import { Terrain, PathRibbon } from './Terrain'
import { Water } from './Water'
import { Torii, ShrineHall, EmaRack } from './Torii'
import { StoneLanterns, lanternSpots, ChochinCables } from './Lanterns'
import { SakuraTrees } from './Sakura'
import { Petals } from './Petals'
import { Bamboo } from './Bamboo'
import { Grass, Mist } from './Grass'
import { Samurai } from './Samurai'
import { CameraRig } from './CameraRig'
import { PostFX } from './PostFX'

const raw = { x: 0, y: 0 }
if (import.meta.env.DEV) (window as unknown as { __world: typeof world }).__world = world
const plane = new Plane(new Vector3(0, 1, 0), -WATER_Y)
const ray = new Raycaster()
const ndc = new Vector2()
const hit = new Vector3()

/** Advances world time + smoothed pointer, signals readiness once shaders are compiled. */
function Ticker() {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  const setSceneReady = useStore((s) => s.setSceneReady)
  const reduced = useStore((s) => s.reduced)

  useEffect(() => {
    let alive = true
    const done = () => alive && setSceneReady(true)
    // warm up every shader program so the first scroll never hitches
    const r = gl as unknown as { compileAsync?: (s: unknown, c: unknown) => Promise<void> }
    if (r.compileAsync) r.compileAsync(scene, camera).then(done, done)
    else done()
    return () => {
      alive = false
    }
  }, [gl, scene, camera, setSceneReady])

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.1)
    world.time += reduced ? dt * 0.35 : dt
    world.pointer.x = damp(world.pointer.x, raw.x, 5, dt)
    world.pointer.y = damp(world.pointer.y, raw.y, 5, dt)
  }, -10)
  return null
}

/** Pointer: petals swirl around the cursor, ripples on water, clicks throw a gust of petals. */
function Interaction() {
  const camera = useThree((s) => s.camera)
  const reduced = useStore((s) => s.reduced)
  useEffect(() => {
    let last = 0
    const toWater = (cx: number, cy: number) => {
      ndc.set((cx / window.innerWidth) * 2 - 1, -(cy / window.innerHeight) * 2 + 1)
      ray.setFromCamera(ndc, camera)
      const p = ray.ray.intersectPlane(plane, hit)
      return p && p.distanceTo(camera.position) < 70 ? p : null
    }
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      raw.x = (e.clientX / window.innerWidth) * 2 - 1
      raw.y = -(e.clientY / window.innerHeight) * 2 + 1
      world.pointer.down = e.buttons > 0
      const now = performance.now()
      if (!reduced && now - last > 160 && (world.samurai.u < 92 || world.samurai.u > 160)) {
        last = now
        const p = toWater(e.clientX, e.clientY)
        if (p) addRipple(p.x, p.z)
      }
    }
    const down = (e: PointerEvent) => {
      const el = e.target as HTMLElement | null
      if (el?.closest('dialog,a,button,input,textarea,select,label,[data-no-gust]')) return
      const wp = toWater(e.clientX, e.clientY)
      if (wp) addRipple(wp.x, wp.z)
      ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1)
      ray.setFromCamera(ndc, camera)
      const g = ray.ray.at(7, new Vector3())
      triggerGust(g, 1)
    }
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerdown', down, { passive: true })
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', down)
    }
  }, [camera, reduced])
  return null
}

function Fireflies() {
  const g = useRef<Group>(null)
  const tier = useStore((s) => s.tier)
  const n = TIERS[tier].sparkles
  useFrame(() => {
    if (!g.current) return
    g.current.position.copy(world.samurai.pos)
    g.current.position.y += 1.6
  })
  return (
    <group ref={g}>
      <Sparkles count={n} scale={[26, 6, 26]} size={5} speed={0.35} opacity={0.9} color="#ffd98a" noise={0.8} />
    </group>
  )
}

export function Experience() {
  const tier = useStore((s) => s.tier)
  const setTier = useStore((s) => s.setTier)
  const started = useStore((s) => s.sceneReady)
  const paused = useStore((s) => s.project !== null)
  useEffect(() => {
    const capQuality = () => {
      const ceiling = detectInitialTier()
      if (ceiling === 'low' || (ceiling === 'medium' && useStore.getState().tier === 'high')) setTier(ceiling)
    }
    capQuality()
    window.addEventListener('resize', capQuality)
    return () => window.removeEventListener('resize', capQuality)
  }, [setTier])
  const t = TIERS[tier]
  const spots = useMemo(lanternSpots, [])

  return (
    <Canvas
      className="stage"
      aria-hidden="true"
      style={{ opacity: started ? 1 : 0 }}
      frameloop={paused ? 'never' : 'always'}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', () => {
          if (gl.domElement.isConnected) useStore.getState().setWebgl(false)
        }, { once: true })
      }}
      shadows={t.shadowMap > 0 ? { type: PCFShadowMap } : false}
      dpr={t.dpr}
      camera={{ fov: 42, near: 0.1, far: 1200, position: [0, 3, 12] }}
      gl={{ antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false, toneMapping: NoToneMapping }}
    >
      <color attach="background" args={['#070b1e']} />
      <PerformanceMonitor
        flipflops={3}
        onDecline={() => started && setTier(lowerTier(useStore.getState().tier))}
        onIncline={() => started && useStore.getState().tier !== detectInitialTier() && setTier(higherTier(useStore.getState().tier))}
        onFallback={() => setTier('low')}
      />
      <Suspense fallback={null}>
        <Ticker />
        <Interaction />
        <Atmosphere />
        <Sky />
        <Backdrop />
        <Terrain />
        <PathRibbon />
        <Water />
        <Mist />

        <Torii u={TORII_GATE_U} scale={1.5} />
        <Torii u={TORII_SHRINE_U} scale={1.15} />
        <Torii u={30} offset={34} scale={1.9} flip={0.35} />
        <ShrineHall />
        <EmaRack />
        <StoneLanterns spots={spots} />
        <ChochinCables />

        <SakuraTrees />
        <Bamboo />
        <Grass />
        <Petals />
        <Fireflies />

        <Samurai />
        <CameraRig />
        <PostFX />
      </Suspense>
    </Canvas>
  )
}
