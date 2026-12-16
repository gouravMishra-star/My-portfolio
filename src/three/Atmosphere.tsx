import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { Color, FogExp2, Object3D, type DirectionalLight, type HemisphereLight, type PointLight } from 'three'
import { atmo, updateAtmosphere } from '../lib/palette'
import { damp, smooth } from '../lib/rng'
import { useStore } from '../state/store'
import { world } from '../state/world'
import { MOON_DIR, SUN_DIR, U } from './shared'
import { TIERS } from '../lib/quality'

/** Theme weights, animated so switching themes cross-fades the whole world. */
export const themeWeights = { night: 1, dawn: 0, sumi: 0 }

const tmp = new Color()

export function Atmosphere() {
  const scene = useThree((s) => s.scene)
  const hemi = useRef<HemisphereLight>(null)
  const key = useRef<DirectionalLight>(null)
  const fill = useRef<DirectionalLight>(null)
  const warm = useRef<PointLight>(null)
  const target = useMemo(() => new Object3D(), [])
  const tier = useStore((s) => s.tier)
  const shadowSize = TIERS[tier].shadowMap

  useEffect(() => {
    scene.fog = new FogExp2('#101840', 0.012)
    scene.add(target)
    return () => {
      scene.fog = null
      scene.remove(target)
    }
  }, [scene, target])

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.1)
    const th = useStore.getState().theme
    const k = 2.2
    themeWeights.night = damp(themeWeights.night, th === 'night' ? 1 : 0, k, dt)
    themeWeights.dawn = damp(themeWeights.dawn, th === 'dawn' ? 1 : 0, k, dt)
    themeWeights.sumi = damp(themeWeights.sumi, th === 'sumi' ? 1 : 0, k, dt)

    updateAtmosphere(world.progress, themeWeights)

    // sun/moon directions
    const sunY = 0.015 + smooth(0.84, 1.0, world.progress) * 0.16
    const sy = sunY + (0.1 - sunY) * themeWeights.dawn
    SUN_DIR.set(0.12, sy, -1).normalize()

    // scene fog + background
    const fog = scene.fog as FogExp2 | null
    if (fog) {
      fog.color.copy(atmo.fog)
      fog.density = atmo.fogDensity
    }
    U.uFogDensity.value = atmo.fogDensity
    U.uFogColor.value.copy(atmo.fog)
    U.uTime.value = world.time
    tmp.copy(atmo.grade).multiplyScalar(atmo.gradeI)
    U.uLight.value.copy(tmp)
    scene.background = null
    scene.environmentIntensity = atmo.env

    const h = hemi.current
    if (h) {
      h.color.copy(atmo.hemiSky)
      h.groundColor.copy(atmo.hemiGround)
      h.intensity = atmo.hemiI
    }

    // key light: the moon (or the sun at dawn) positioned behind the samurai so he gets a rim
    const kl = key.current
    const s = world.samurai.pos
    const dirToLight = atmo.sunAmount > 0.5 ? SUN_DIR : MOON_DIR
    if (kl) {
      kl.color.copy(atmo.keyColor)
      kl.intensity = atmo.keyI
      // light comes from the far end of the path (where the moon/sun are) and a little from above
      kl.position.set(s.x + dirToLight.x * 40 - 6, s.y + 14 + dirToLight.y * 30, s.z + dirToLight.z * 40 + 2)
      target.position.copy(s)
      kl.target = target
    }
    const f = fill.current
    if (f) {
      f.color.copy(atmo.fillColor)
      f.intensity = atmo.fillI
      const cam = state.camera.position
      f.position.set(cam.x + 3, cam.y + 4, cam.z + 6)
      f.target = target
    }
    const w = warm.current
    if (w) {
      w.position.set(s.x + 1.4, s.y + 2.2, s.z - 1.2)
      w.intensity = 2.2 * atmo.lantern
    }
  })

  return (
    <>
      <hemisphereLight ref={hemi} />
      <directionalLight
        ref={key}
        castShadow={shadowSize > 0}
        shadow-mapSize={[Math.max(shadowSize, 16), Math.max(shadowSize, 16)]}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
        shadow-camera-near={1}
        shadow-camera-far={90}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
      <directionalLight ref={fill} />
      <pointLight ref={warm} color="#ffb070" distance={9} decay={1.6} />
      {/* Procedural IBL so the lacquered armour and water have something to reflect, no network needed */}
      <Environment resolution={128} frames={1} environmentIntensity={0.6}>
        <Lightformer form="rect" intensity={2.2} color="#bcd0ff" position={[-4, 5, -8]} scale={[8, 3, 1]} />
        <Lightformer form="rect" intensity={1.0} color="#ffcfa0" position={[5, 2, 6]} scale={[6, 4, 1]} />
        <Lightformer form="ring" intensity={1.2} color="#ffe6c4" position={[0, 6, -10]} scale={4} />
        <Lightformer form="rect" intensity={0.5} color="#7c6cff" position={[0, -2, 0]} rotation-x={Math.PI / 2} scale={[20, 20, 1]} />
      </Environment>
    </>
  )
}
