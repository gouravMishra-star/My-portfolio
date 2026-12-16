import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  BoxGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  SRGBColorSpace,
  Vector3,
} from 'three'
import { placeAt, tangentAt, yawAt } from '../lib/path'
import { atmo } from '../lib/palette'
import { mulberry32 } from '../lib/rng'
import { curvedBeam, merge, tint } from './geo'
import { groundY } from './Terrain'

export const redMat = new MeshStandardMaterial({ color: '#c42a1c', roughness: 0.5, metalness: 0.05, emissive: '#3a0905', emissiveIntensity: 0.6 })
export const blackMat = new MeshStandardMaterial({ color: '#17131a', roughness: 0.55, metalness: 0.15 })
export const woodMat = new MeshStandardMaterial({ color: '#4a3424', roughness: 0.85 })
export const stoneMat = new MeshStandardMaterial({ color: '#7a7873', roughness: 0.92 })

function toriiGeometry(w = 6.6, h = 7.4) {
  const red: ReturnType<typeof tint>[] = []
  const black: ReturnType<typeof tint>[] = []
  const t = (g: any) => tint(g, 1, 1, 1)
  for (const s of [-1, 1]) {
    const p = new CylinderGeometry(0.27, 0.36, h, 18)
    p.rotateZ(s * -0.018)
    p.translate(s * w * 0.5, h / 2, 0)
    red.push(t(p))
    const foot = new CylinderGeometry(0.4, 0.44, 0.38, 18)
    foot.translate(s * w * 0.5, 0.19, 0)
    black.push(t(foot))
  }
  const nuki = new BoxGeometry(w + 1.1, 0.32, 0.32)
  nuki.translate(0, h * 0.74, 0)
  red.push(t(nuki))
  const gaku = new BoxGeometry(0.42, h * 0.16, 0.34)
  gaku.translate(0, h * 0.74 + h * 0.1, 0)
  red.push(t(gaku))
  const shimaki = curvedBeam(w + 2.3, 0.36, 0.66, 0.0)
  shimaki.translate(0, h + 0.05, 0)
  red.push(t(shimaki))
  const kasagi = curvedBeam(w + 3.8, 0.5, 1.0, 0.62, 2.6)
  kasagi.translate(0, h + 0.5, 0)
  black.push(t(kasagi))
  return { red: merge(red), black: merge(black) }
}

export function Torii({ u, offset = 0, scale = 1, w = 6.6, h = 7.4, flip = 0 }: { u: number; offset?: number; scale?: number; w?: number; h?: number; flip?: number }) {
  const g = useMemo(() => toriiGeometry(w, h), [w, h])
  const pos = useMemo(() => {
    const p = placeAt(u, offset)
    p.y = groundY(p.x, p.z)
    return p
  }, [u, offset])
  const yaw = useMemo(() => yawAt(u) + flip, [u, flip])
  return (
    <group position={pos} rotation={[0, yaw, 0]} scale={scale}>
      <mesh geometry={g.red} material={redMat} castShadow />
      <mesh geometry={g.black} material={blackMat} castShadow />
    </group>
  )
}

// ---------------------------------------------------------------------------------------------
function shojiTexture() {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = '#f6e9c9'
  g.fillRect(0, 0, 256, 256)
  g.strokeStyle = '#4a3424'
  g.lineWidth = 6
  for (let i = 0; i <= 4; i++) {
    g.beginPath()
    g.moveTo(i * 64, 0)
    g.lineTo(i * 64, 256)
    g.stroke()
  }
  for (let j = 0; j <= 6; j++) {
    g.beginPath()
    g.moveTo(0, (j * 256) / 6)
    g.lineTo(256, (j * 256) / 6)
    g.stroke()
  }
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}

function roofGeometry(w: number, d: number, h: number) {
  const g = new CylinderGeometry(0.35, 1, h, 4, 8, true)
  g.rotateY(Math.PI / 4)
  g.scale(w / 1.4142, 1, d / 1.4142)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    const t = 1 - (y + h / 2) / h // 0 top .. 1 eaves
    const cx = Math.abs(p.getX(i)) / (w * 0.5)
    const cz = Math.abs(p.getZ(i)) / (d * 0.5)
    const corner = Math.min(1, cx * cz * 1.4)
    p.setY(i, y + Math.pow(Math.max(0, t), 3.2) * (0.25 + 0.95 * corner))
  }
  g.computeVertexNormals()
  return g
}

export function ShrineHall({ u = 192, offset = 23 }: { u?: number; offset?: number }) {
  const shoji = useMemo(shojiTexture, [])
  const shojiMat = useRef<MeshStandardMaterial>(null)
  const roofMat = useMemo(() => new MeshStandardMaterial({ color: '#2a2d36', roughness: 0.6, metalness: 0.25, side: 2 }), [])
  const pos = useMemo(() => {
    const p = placeAt(u, offset)
    p.y = 0
    return p
  }, [u, offset])
  const rot = useMemo(() => {
    const t = tangentAt(u)
    const fx = t.z * Math.sign(offset)
    const fz = -t.x * Math.sign(offset)
    return Math.atan2(fx, fz)
  }, [u, offset])
  const roofLower = useMemo(() => roofGeometry(17.5, 13.5, 3.2), [])
  const roofUpper = useMemo(() => roofGeometry(11, 8.5, 2.4), [])
  const colX = [-6.2, -2.1, 2.1, 6.2]

  useFrame(() => {
    if (shojiMat.current) shojiMat.current.emissiveIntensity = 0.15 + 1.1 * atmo.lantern
  })

  return (
    <group position={pos} rotation={[0, rot, 0]}>
      {/* podium + steps */}
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow material={stoneMat}>
        <boxGeometry args={[15, 1, 11]} />
      </mesh>
      <mesh position={[0, 0.25, 6.4]} receiveShadow material={stoneMat}>
        <boxGeometry args={[5.2, 0.5, 1.6]} />
      </mesh>
      <mesh position={[0, 0.5, 5.9]} receiveShadow material={stoneMat}>
        <boxGeometry args={[4.6, 0.25, 1.2]} />
      </mesh>
      {/* pillars */}
      {colX.flatMap((x) =>
        [4.1, -4.1].map((z) => (
          <mesh key={`${x}${z}`} position={[x, 3.1, z]} castShadow material={redMat}>
            <cylinderGeometry args={[0.24, 0.26, 4.2, 12]} />
          </mesh>
        )),
      )}
      {/* walls */}
      <mesh position={[0, 3.05, -4.0]} material={woodMat} castShadow>
        <boxGeometry args={[13.2, 4.0, 0.3]} />
      </mesh>
      <mesh position={[-6.5, 3.05, 0]} material={woodMat}>
        <boxGeometry args={[0.3, 4.0, 8.0]} />
      </mesh>
      <mesh position={[6.5, 3.05, 0]} material={woodMat}>
        <boxGeometry args={[0.3, 4.0, 8.0]} />
      </mesh>
      {/* glowing shoji screens on the front */}
      <mesh position={[0, 2.85, 3.75]}>
        <planeGeometry args={[8.2, 3.4]} />
        <meshStandardMaterial ref={shojiMat} map={shoji} emissiveMap={shoji} emissive={new Color('#ffbd6a')} emissiveIntensity={1} roughness={0.9} />
      </mesh>
      <mesh position={[0, 5.15, 4.1]} material={woodMat}>
        <boxGeometry args={[13, 0.35, 0.4]} />
      </mesh>
      {/* two-tier roof */}
      <mesh geometry={roofLower} material={roofMat} position={[0, 6.4, 0]} castShadow />
      <mesh geometry={roofUpper} material={roofMat} position={[0, 9.05, 0]} castShadow />
      <mesh position={[0, 7.8, 0]} material={woodMat}>
        <boxGeometry args={[9.5, 1.1, 7.2]} />
      </mesh>
    </group>
  )
}

// ---------------------------------------------------------------------------------------------
export function EmaRack({ u = 176, offset = 6.2 }: { u?: number; offset?: number }) {
  const mesh = useRef<InstancedMesh>(null)
  const N = 48
  const base = useMemo(() => {
    const rnd = mulberry32(77)
    return Array.from({ length: N }, (_, i) => ({
      x: -2.6 + (i % 16) * 0.34 + (rnd() - 0.5) * 0.04,
      y: 2.55 - Math.floor(i / 16) * 0.62,
      ph: rnd() * 6.28,
      c: new Color().setHSL(0.07 + rnd() * 0.03, 0.4, 0.28 + rnd() * 0.1),
    }))
  }, [])
  const pos = useMemo(() => {
    const p = placeAt(u, offset)
    p.y = 0
    return p
  }, [u, offset])
  const rot = useMemo(() => yawAt(u) + Math.PI / 2, [u])
  const dummy = useMemo(() => new Object3D(), [])
  const plaqueGeo = useMemo(() => {
    const g = new PlaneGeometry(0.26, 0.34)
    g.translate(0, -0.2, 0)
    return g
  }, [])

  useMemo(() => {
    // colours are set once the instanced mesh exists
  }, [])
  useFrame(({ clock }, dt) => {
    const m = mesh.current
    if (!m) return
    const t = clock.elapsedTime
    base.forEach((b, i) => {
      dummy.position.set(b.x, b.y, 0.0)
      dummy.rotation.set(0, Math.sin(t * 0.9 + b.ph) * 0.35, Math.sin(t * 1.3 + b.ph) * 0.06)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
      if (t < 0.2) m.setColorAt(i, b.c)
    })
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  })

  return (
    <group position={pos} rotation={[0, rot, 0]}>
      {[-3, 3].map((x) => (
        <mesh key={x} position={[x, 1.7, 0]} material={woodMat} castShadow>
          <boxGeometry args={[0.18, 3.4, 0.18]} />
        </mesh>
      ))}
      <mesh position={[0, 3.3, 0]} material={woodMat} castShadow>
        <boxGeometry args={[6.6, 0.18, 0.22]} />
      </mesh>
      <instancedMesh ref={mesh} args={[plaqueGeo, undefined, N]} castShadow>
        <meshStandardMaterial roughness={0.8} side={2} />
      </instancedMesh>
    </group>
  )
}

export const _unused = [Vector3, BoxGeometry]
