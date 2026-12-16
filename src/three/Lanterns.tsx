import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  AdditiveBlending,
  BoxGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  InstancedMesh,
  Matrix4,
  Object3D,
  PlaneGeometry,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
} from 'three'
import { cylinderBetween, merge } from './geo'
import { placeAt, tangentAt } from '../lib/path'
import { atmo } from '../lib/palette'
import { mulberry32, smooth } from '../lib/rng'
import { world } from '../state/world'
import { groundY } from './Terrain'
import { stoneMat, woodMat } from './Torii'

function radial() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grd.addColorStop(0, 'rgba(255,255,255,1)')
  grd.addColorStop(0.25, 'rgba(255,255,255,0.45)')
  grd.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grd
  g.fillRect(0, 0, 128, 128)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}

type Spot = { u: number; side: number; off: number; s: number }

function stoneLanternParts() {
  const stone = [
    (() => { const g = new CylinderGeometry(0.34, 0.4, 0.22, 6); g.translate(0, 0.11, 0); return g })(),
    (() => { const g = new CylinderGeometry(0.12, 0.15, 1.1, 6); g.translate(0, 0.77, 0); return g })(),
    (() => { const g = new CylinderGeometry(0.46, 0.3, 0.16, 6); g.translate(0, 1.4, 0); return g })(),
    (() => { const g = new BoxGeometry(0.4, 0.5, 0.4); g.translate(0, 1.73, 0); return g })(),
    (() => { const g = new ConeGeometry(0.74, 0.42, 6); g.translate(0, 2.19, 0); return g })(),
    (() => { const g = new SphereGeometry(0.1, 8, 6); g.translate(0, 2.47, 0); return g })(),
  ]
  const glow = [
    (() => { const g = new BoxGeometry(0.29, 0.33, 0.45); g.translate(0, 1.73, 0); return g })(),
    (() => { const g = new BoxGeometry(0.45, 0.33, 0.29); g.translate(0, 1.73, 0); return g })(),
  ]
  return { stone: merge(stone), glow: merge(glow) }
}

export function StoneLanterns({ spots }: { spots: Spot[] }) {
  const parts = useMemo(stoneLanternParts, [])
  const halo = useMemo(radial, [])
  const stoneRef = useRef<InstancedMesh>(null)
  const glowRef = useRef<InstancedMesh>(null)
  const poolRef = useRef<InstancedMesh>(null)
  const haloRef = useRef<InstancedMesh>(null)
  const items = useMemo(
    () =>
      spots.map((s) => {
        const p = placeAt(s.u, s.side * s.off)
        p.y = groundY(p.x, p.z)
        return { ...s, p }
      }),
    [spots],
  )
  const col = useMemo(() => new Color(), [])
  const o = useMemo(() => new Object3D(), [])
  const haloGeo = useMemo(() => new PlaneGeometry(1, 1), [])
  const tmpM = useMemo(() => new Matrix4(), [])
  const camRight = useMemo(() => new Vector3(), [])

  // static transforms
  useMemo(() => {
    // applied lazily in first frame because refs are not ready yet
  }, [])

  const inited = useRef(false)
  useFrame(({ camera, clock }) => {
    const sm = stoneRef.current
    const gm = glowRef.current
    const pm = poolRef.current
    const hm = haloRef.current
    if (!sm || !gm || !pm || !hm) return
    if (!inited.current) {
      inited.current = true
      items.forEach((it, i) => {
        o.position.copy(it.p)
        o.rotation.set(0, Math.atan2(-it.side, 0) + it.u * 0.7, 0)
        o.scale.setScalar(it.s)
        o.updateMatrix()
        sm.setMatrixAt(i, o.matrix)
        gm.setMatrixAt(i, o.matrix)
      })
      sm.instanceMatrix.needsUpdate = true
      gm.instanceMatrix.needsUpdate = true
    }
    const t = clock.elapsedTime
    const su = world.samurai.u
    items.forEach((it, i) => {
      const lit = smooth(it.u - 9, it.u - 1, su) * atmo.lantern
      const flick = 0.9 + 0.1 * Math.sin(t * 7.3 + i * 2.1) * Math.sin(t * 3.1 + i)
      const k = lit * flick
      // glowing windows
      col.setRGB(1.0 * (0.12 + 1.6 * k), 0.62 * (0.1 + 1.4 * k), 0.26 * (0.1 + 1.0 * k))
      gm.setColorAt(i, col)
      // pool of light on the ground
      o.position.set(it.p.x, it.p.y + 0.06, it.p.z)
      o.rotation.set(-Math.PI / 2, 0, 0)
      o.scale.setScalar(5.5 * it.s * (0.7 + 0.3 * k))
      o.updateMatrix()
      pm.setMatrixAt(i, o.matrix)
      col.setRGB(1.0 * k * 0.5, 0.55 * k * 0.5, 0.25 * k * 0.5)
      pm.setColorAt(i, col)
      // billboard halo
      o.position.set(it.p.x, it.p.y + 1.73 * it.s, it.p.z)
      o.quaternion.copy(camera.quaternion)
      o.scale.setScalar(2.6 * it.s * (0.6 + 0.4 * k))
      o.updateMatrix()
      hm.setMatrixAt(i, o.matrix)
      col.setRGB(1.0 * k * 0.8, 0.6 * k * 0.8, 0.28 * k * 0.8)
      hm.setColorAt(i, col)
    })
    for (const m of [gm, pm, hm]) {
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
    void camRight
    void tmpM
  })

  const n = items.length
  return (
    <>
      <instancedMesh ref={stoneRef} args={[parts.stone, stoneMat, n]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={glowRef} args={[parts.glow, undefined, n]} frustumCulled={false}>
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={poolRef} args={[haloGeo, undefined, n]} frustumCulled={false} renderOrder={4}>
        <meshBasicMaterial map={halo} blending={AdditiveBlending} transparent depthWrite={false} toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={haloRef} args={[haloGeo, undefined, n]} frustumCulled={false} renderOrder={6}>
        <meshBasicMaterial map={halo} blending={AdditiveBlending} transparent depthWrite={false} toneMapped={false} />
      </instancedMesh>
    </>
  )
}

export function lanternSpots(): Spot[] {
  const spots: Spot[] = []
  const rnd = mulberry32(5)
  // causeway through the gate lake
  ;[4, 10].forEach((u, i) => spots.push({ u, side: i % 2 ? 1 : -1, off: 2.2, s: 1.15 }))
  ;[24, 30].forEach((u, i) => spots.push({ u, side: i % 2 ? 1 : -1, off: 2.3, s: 1.1 }))
  // cherry path
  for (let u = 42; u < 100; u += 8.5) spots.push({ u, side: spots.length % 2 ? 1 : -1, off: 3.2 + rnd() * 0.5, s: 1.05 })
  // bamboo grove
  for (let u = 108; u < 156; u += 12) spots.push({ u, side: spots.length % 2 ? 1 : -1, off: 2.7, s: 1 })
  // shrine approach, in pairs
  for (let u = 166; u < 214; u += 9) {
    spots.push({ u, side: -1, off: 3.1, s: 1.25 })
    spots.push({ u, side: 1, off: 3.1, s: 1.25 })
  }
  return spots
}

// ---------------------------------------------------------------------------------------------
// Paper chochin lanterns strung on cables across the shrine approach.
export function ChochinCables() {
  const lanterns = useRef<InstancedMesh>(null)
  const glowTex = useMemo(radial, [])
  const { cableGeo, pts } = useMemo(() => {
    const cables: ReturnType<typeof cylinderBetween>[] = []
    const poles: ReturnType<typeof cylinderBetween>[] = []
    const pts: Vector3[] = []
    const rnd = mulberry32(31)
    for (let u = 168; u <= 212; u += 11) {
      const a = placeAt(u, -7.5)
      const b = placeAt(u, 7.5)
      a.y = groundY(a.x, a.z)
      b.y = groundY(b.x, b.z)
      for (const p of [a, b]) poles.push(cylinderBetween(p, new Vector3(p.x, p.y + 5.2, p.z), 0.12, 0.09, 6))
      const A = new Vector3(a.x, a.y + 5.0, a.z)
      const B = new Vector3(b.x, b.y + 5.0, b.z)
      const N = 18
      let prev = A.clone()
      for (let i = 1; i <= N; i++) {
        const k = i / N
        const p = A.clone().lerp(B, k)
        p.y -= Math.sin(k * Math.PI) * 1.1
        cables.push(cylinderBetween(prev, p, 0.025, 0.025, 4))
        if (i % 2 === 1 && i < N) pts.push(new Vector3(p.x, p.y - 0.34, p.z))
        prev = p
      }
      void rnd
    }
    return { cableGeo: merge([...cables, ...poles]), pts }
  }, [])
  const lanternGeo = useMemo(() => {
    const g = new SphereGeometry(0.3, 14, 10)
    g.scale(1, 1.25, 1)
    return g
  }, [])
  const o = useMemo(() => new Object3D(), [])
  const col = useMemo(() => new Color(), [])
  const inited = useRef(false)
  useFrame(({ clock }) => {
    const m = lanterns.current
    if (!m) return
    if (!inited.current) {
      inited.current = true
      pts.forEach((p, i) => {
        o.position.copy(p)
        o.rotation.set(0, i, 0)
        o.scale.setScalar(1)
        o.updateMatrix()
        m.setMatrixAt(i, o.matrix)
      })
      m.instanceMatrix.needsUpdate = true
    }
    const t = clock.elapsedTime
    const base = 0.25 + 1.3 * atmo.lantern * smooth(140, 175, world.samurai.u)
    pts.forEach((_, i) => {
      const k = base * (0.92 + 0.08 * Math.sin(t * 4 + i * 1.7))
      col.setRGB(1.0 * k, 0.28 * k, 0.12 * k)
      m.setColorAt(i, col)
    })
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  })
  void glowTex
  void tangentAt
  return (
    <>
      <mesh geometry={cableGeo} material={woodMat} castShadow />
      <instancedMesh ref={lanterns} args={[lanternGeo, undefined, pts.length]} frustumCulled={false}>
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </>
  )
}
