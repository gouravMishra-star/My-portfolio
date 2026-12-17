import { useMemo } from 'react'
import { BufferAttribute, CanvasTexture, Color, PlaneGeometry, RepeatWrapping, SRGBColorSpace, Vector3 } from 'three'
import { PATH_LENGTH, WATER_Y, inLake, pathInfo, placeAt, tangentAt, terrainHeight } from '../lib/path'
import { fbm2, lerp, mulberry32, smooth } from '../lib/rng'

export const TERRAIN = { x0: -170, x1: 170, z0: 80, z1: -390, sx: 136, sz: 188 }

const cache = new Map<string, number>()
/** Height lookup used by every prop so things sit on the ground. */
export function groundY(x: number, z: number) {
  const key = `${Math.round(x * 2)}|${Math.round(z * 2)}`
  let v = cache.get(key)
  if (v === undefined) {
    v = terrainHeight(x, z, pathInfo(x, z).d)
    cache.set(key, v)
  }
  return v
}

function makeStoneTexture() {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 512
  const g = c.getContext('2d')!
  g.fillStyle = '#45403c'
  g.fillRect(0, 0, 512, 512)
  const rnd = mulberry32(21)
  // slabs: 2 columns x 4 rows with offset joints
  const rows = 4
  const h = 512 / rows
  for (let r = 0; r < rows; r++) {
    const split = r % 2 ? 0.38 : 0.62
    const slabs = [
      [0, 512 * split],
      [512 * split, 512],
    ]
    slabs.forEach(([a, b]) => {
      const shade = 96 + rnd() * 40
      g.fillStyle = `rgb(${shade},${shade - 3},${shade - 8})`
      g.fillRect(a + 4, r * h + 4, b - a - 8, h - 8)
      // Catch the light along the worn upper edge of each slab.
      g.fillStyle = 'rgba(255,244,223,.19)'
      g.fillRect(a + 5, r * h + 4, b - a - 10, 3)
      g.fillStyle = 'rgba(27,24,21,.26)'
      g.fillRect(a + 5, (r + 1) * h - 7, b - a - 10, 3)
      // speckle + moss
      for (let i = 0; i < 260; i++) {
        const s = 70 + rnd() * 80
        g.fillStyle = `rgba(${s},${s},${s - 4},${0.15 + rnd() * 0.25})`
        g.fillRect(a + 4 + rnd() * (b - a - 8), r * h + 4 + rnd() * (h - 8), 1 + rnd() * 3, 1 + rnd() * 3)
      }
      g.fillStyle = 'rgba(58,84,44,0.22)'
      for (let i = 0; i < 40; i++) g.fillRect(a + 4 + rnd() * (b - a - 8), r * h + 4 + rnd() * (h - 8), 3 + rnd() * 14, 2 + rnd() * 6)
    })
  }
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.wrapS = t.wrapT = RepeatWrapping
  t.anisotropy = 8
  return t
}

export function Terrain() {
  const geo = useMemo(() => {
    const g = new PlaneGeometry(TERRAIN.x1 - TERRAIN.x0, TERRAIN.z0 - TERRAIN.z1, TERRAIN.sx, TERRAIN.sz)
    g.rotateX(-Math.PI / 2)
    g.translate((TERRAIN.x0 + TERRAIN.x1) / 2, 0, (TERRAIN.z0 + TERRAIN.z1) / 2)
    const pos = g.attributes.position
    const col = new Float32Array(pos.count * 3)
    const c = new Color()
    const moss = new Color('#2d3c27')
    const moss2 = new Color('#43532f')
    const soil = new Color('#3a2f26')
    const gravel = new Color('#8c867a')
    const dirt = new Color('#5f574a')
    const lake = new Color('#0e1219')
    const petal = new Color('#b97c98')
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const z = pos.getZ(i)
      const info = pathInfo(x, z)
      const h = terrainHeight(x, z, info.d)
      pos.setY(i, h)
      const n = fbm2(x * 0.08, z * 0.08, 4)
      c.copy(moss).lerp(moss2, n).lerp(soil, smooth(0.55, 0.8, fbm2(x * 0.03 + 9, z * 0.03, 3)) * 0.6)
      // gravel courtyard of the shrine
      const shrine = smooth(150, 160, info.u) * smooth(218, 208, info.u) * smooth(11, 6, info.d)
      c.lerp(gravel, shrine * 0.9)
      // packed earth along the path
      c.lerp(dirt, smooth(5.5, 2.4, info.d) * 0.7)
      // fallen blossom drifts under the cherry grove
      const grove = smooth(30, 42, info.u) * smooth(108, 96, info.u) * smooth(15, 3, info.d)
      c.lerp(petal, grove * smooth(0.5, 0.75, fbm2(x * 0.2 + 3, z * 0.2, 3)) * 0.5)
      // lake bed
      c.lerp(lake, smooth(WATER_Y + 0.1, -0.9, h))
      col[i * 3] = c.r
      col[i * 3 + 1] = c.g
      col[i * 3 + 2] = c.b
    }
    g.setAttribute('color', new BufferAttribute(col, 3))
    g.computeVertexNormals()
    return g
  }, [])

  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.97} metalness={0} />
    </mesh>
  )
}

/** The paved path: one ribbon following the curve. */
export function PathRibbon() {
  const { geo, map } = useMemo(() => {
    const map = makeStoneTexture()
    const step = 0.5
    const n = Math.floor(256 / step)
    const half = 1.25
    const pos: number[] = []
    const uv: number[] = []
    const idx: number[] = []
    const p = new Vector3()
    const entrance = tangentAt(0)
    for (let i = 0; i <= n; i++) {
      const u = i * step - 6
      for (const side of [-1, 1]) {
        placeAt(Math.max(0, Math.min(PATH_LENGTH, u)), side * half, p)
        if (u < 0) p.addScaledVector(entrance, u)
        pos.push(p.x, 0.045, p.z)
        uv.push(side < 0 ? 0 : 1, u / 2.4)
      }
      if (i < n) {
        const a = i * 2
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
      }
    }
    const geo = new PlaneGeometry(1, 1)
    geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
    geo.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2))
    geo.setIndex(idx)
    geo.deleteAttribute('normal')
    geo.computeVertexNormals()
    // ribbon winds clockwise from above on a straight -Z path; flip normals to point up
    const nrm = geo.attributes.normal
    for (let i = 0; i < nrm.count; i++) if (nrm.getY(i) < 0) nrm.setXYZ(i, -nrm.getX(i), -nrm.getY(i), -nrm.getZ(i))
    return { geo, map }
  }, [])
  // lift the path onto the terrain
  useMemo(() => {
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) pos.setY(i, Math.max(0.045, groundY(pos.getX(i), pos.getZ(i)) + 0.05))
    pos.needsUpdate = true
  }, [geo])
  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial map={map} bumpMap={map} bumpScale={0.034} roughnessMap={map} roughness={1} metalness={0} side={2} color={lerpColor()} />
    </mesh>
  )
}
const lerpColor = () => new Color('#d9d4ca')

export { inLake, lerp }
