import { useLayoutEffect, useMemo } from 'react'
import {
  CanvasTexture,
  Color,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
  SRGBColorSpace,
  Vector3,
} from 'three'
import { useStore } from '../state/store'
import { TIERS } from '../lib/quality'
import { mulberry32 } from '../lib/rng'
import { ISLANDS, placeAt } from '../lib/path'
import { groundY } from './Terrain'
import { cylinderBetween, merge, tint } from './geo'
import { FOG_PARS, U } from './shared'

type Branch = { a: Vector3; b: Vector3; r0: number; r1: number; depth: number }
type Tip = { p: Vector3; depth: number; len: number }

function grow(
  rnd: () => number,
  origin: Vector3,
  dir: Vector3,
  len: number,
  r: number,
  depth: number,
  maxDepth: number,
  lean: Vector3,
  out: { branches: Branch[]; tips: Tip[] },
) {
  let a = origin.clone()
  const d = dir.clone()
  const segs = depth < 2 ? 3 : 2
  for (let s = 0; s < segs; s++) {
    d.x += (rnd() - 0.5) * 0.3
    d.y += (rnd() - 0.5) * 0.2
    d.z += (rnd() - 0.5) * 0.3
    d.addScaledVector(lean, 0.06 * (depth + 1))
    d.normalize()
    const b = a.clone().addScaledVector(d, len / segs)
    out.branches.push({ a, b, r0: r * (1 - (s / segs) * 0.4), r1: r * (1 - ((s + 1) / segs) * 0.4), depth })
    a = b
  }
  if (depth >= maxDepth || len < 0.55) {
    out.tips.push({ p: a.clone(), depth, len })
    return
  }
  const kids = depth === 0 ? 4 : rnd() < 0.55 ? 3 : 2
  for (let i = 0; i < kids; i++) {
    const axis = new Vector3(rnd() - 0.5, rnd() * 0.3, rnd() - 0.5).normalize()
    const ang = 0.45 + rnd() * 0.55
    const nd = d.clone().applyAxisAngle(axis, ang * (i % 2 ? 1 : -1)).add(new Vector3(0, 0.1, 0)).normalize()
    grow(rnd, a, nd, len * (0.66 + rnd() * 0.1), r * 0.6, depth + 1, maxDepth, lean, out)
  }
}

type TreeSpec = { pos: Vector3; height: number; lean: Vector3; seed: number; crown: number }

function buildTrees(specs: TreeSpec[], perTip: number) {
  const bark: ReturnType<typeof tint>[] = []
  type Blossom = { p: Vector3; s: number; c: Color; ph: number; ao: number }
  const blossoms: Blossom[] = []
  const palette = ['#fff1f6', '#ffe2ec', '#ffd2e1', '#fbbfd3', '#ffffff', '#ffdbe7'].map((h) => new Color(h))

  specs.forEach((sp) => {
    const rnd = mulberry32(sp.seed)
    const out = { branches: [] as Branch[], tips: [] as Tip[] }
    const trunkLen = sp.height * 0.42
    const dir = new Vector3(sp.lean.x * 0.35, 1, sp.lean.z * 0.35).normalize()
    grow(rnd, sp.pos, dir, trunkLen, sp.height * 0.028, 0, 4, sp.lean, out)
    // one or two long horizontal limbs for character
    for (let i = 0; i < 2; i++) {
      const h = sp.height * (0.35 + rnd() * 0.15)
      const ang = rnd() * Math.PI * 2
      const hd = new Vector3(Math.cos(ang) + sp.lean.x * 1.4, 0.25, Math.sin(ang) + sp.lean.z * 1.4).normalize()
      grow(rnd, sp.pos.clone().add(new Vector3(0, h, 0)), hd, sp.height * 0.38, sp.height * 0.014, 1, 4, sp.lean, out)
    }
    for (const b of out.branches) {
      const shade = 0.55 + rnd() * 0.25
      bark.push(tint(cylinderBetween(b.a, b.b, b.r0, b.r1, b.depth < 2 ? 7 : 5), 0.2 * shade, 0.15 * shade, 0.16 * shade))
    }
    out.tips.forEach((t) => {
      const R = (0.7 + t.len * 0.8) * sp.crown
      const n = Math.max(3, Math.round(perTip * 1.7 * (0.7 + rnd() * 0.6) * sp.crown))
      for (let i = 0; i < n; i++) {
        const v = new Vector3(rnd() - 0.5, (rnd() - 0.5) * 0.8, rnd() - 0.5).normalize().multiplyScalar(R * Math.cbrt(rnd()))
        const ao = v.length() / R
        blossoms.push({
          p: t.p.clone().add(v),
          s: (0.24 + rnd() * 0.2) * (0.75 + sp.crown * 0.25),
          c: palette[Math.floor(rnd() * palette.length)],
          ph: rnd(),
          ao,
        })
      }
    })
    // blossoms strewn along thinner branches
    out.branches
      .filter((b) => b.depth >= 2)
      .forEach((b) => {
        if (rnd() < 0.6) {
          const p = b.a.clone().lerp(b.b, rnd())
          p.x += (rnd() - 0.5) * 0.5
          p.z += (rnd() - 0.5) * 0.5
          blossoms.push({ p, s: 0.2 + rnd() * 0.2, c: palette[Math.floor(rnd() * palette.length)], ph: rnd(), ao: 0.6 })
        }
      })
  })
  return { trunk: merge(bark), blossoms }
}

function flowerTexture() {
  const S = 128
  const c = document.createElement('canvas')
  c.width = c.height = S
  const g = c.getContext('2d')!
  g.translate(S / 2, S / 2)
  for (let i = 0; i < 5; i++) {
    g.save()
    g.rotate((i / 5) * Math.PI * 2)
    const grd = g.createLinearGradient(0, 0, 0, -S * 0.44)
    grd.addColorStop(0, '#ffd9e6')
    grd.addColorStop(0.7, '#ffffff')
    grd.addColorStop(1, '#ffeef4')
    g.fillStyle = grd
    g.beginPath()
    g.moveTo(0, 0)
    g.bezierCurveTo(-S * 0.2, -S * 0.12, -S * 0.2, -S * 0.4, -S * 0.04, -S * 0.46)
    g.lineTo(0, -S * 0.41)
    g.lineTo(S * 0.04, -S * 0.46)
    g.bezierCurveTo(S * 0.2, -S * 0.4, S * 0.2, -S * 0.12, 0, 0)
    g.fill()
    g.restore()
  }
  const eye = g.createRadialGradient(0, 0, 0, 0, 0, S * 0.11)
  eye.addColorStop(0, 'rgba(214,60,112,1)')
  eye.addColorStop(1, 'rgba(214,60,112,0)')
  g.fillStyle = eye
  g.beginPath()
  g.arc(0, 0, S * 0.11, 0, Math.PI * 2)
  g.fill()
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 4
  return t
}

const vert = /* glsl */ `
attribute vec3 aColor; attribute float aPhase; attribute float aAO;
uniform float uTime; uniform float uWind;
varying vec2 vUv; varying vec3 vColor; varying float vAO; varying float vDist;
void main(){
  vec3 center = (instanceMatrix * vec4(0.,0.,0.,1.)).xyz;
  float s = length(instanceMatrix[0].xyz);
  float ph = aPhase*6.2831;
  center.x += sin(uTime*0.9 + ph + center.z*0.3)*0.07*uWind;
  center.y += sin(uTime*1.3 + ph*2.0)*0.04*uWind;
  center.z += cos(uTime*0.7 + ph + center.x*0.3)*0.05*uWind;
  vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 camUp = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  float c = cos(ph), sn = sin(ph);
  vec2 q = vec2(c*position.x - sn*position.y, sn*position.x + c*position.y);
  float camD = length(center - cameraPosition);
  s *= smoothstep(1.2, 5.0, camD);
  vec3 wp = center + (camRight*q.x + camUp*q.y)*s;
  vUv = uv; vColor = aColor; vAO = aAO;
  vec4 mv = viewMatrix * vec4(wp, 1.0);
  vDist = -mv.z;
  gl_Position = projectionMatrix * mv;
}
`
const frag = /* glsl */ `
uniform sampler2D uMap; uniform vec3 uLight;
varying vec2 vUv; varying vec3 vColor; varying float vAO; varying float vDist;
${FOG_PARS}
void main(){
  vec4 t = texture2D(uMap, vUv);
  if (t.a < 0.42) discard;
  float shade = mix(1.15, 0.5, smoothstep(0.2, 1.0, vAO));
  vec3 col = vColor * t.rgb * uLight * shade * 1.15;
  col = applyFog(col, vDist);
  gl_FragColor = vec4(col, 1.0);
}
`

function treeSpecs(): TreeSpec[] {
  const specs: TreeSpec[] = []
  const up = new Vector3(0, 0, 0)
  const at = (x: number, z: number) => new Vector3(x, groundY(x, z), z)
  // hero tree on the gate island leaning out over the water towards the path
  specs.push({ pos: at(ISLANDS[0].x + 1, ISLANDS[0].z), height: 9.5, lean: new Vector3(-0.9, 0, -0.25), seed: 11, crown: 1.55 })
  specs.push({ pos: at(ISLANDS[0].x + 6, ISLANDS[0].z + 2), height: 6.5, lean: new Vector3(-0.5, 0, -0.4), seed: 12, crown: 1.1 })
  specs.push({ pos: at(ISLANDS[1].x - 0.5, ISLANDS[1].z), height: 7, lean: new Vector3(0.6, 0, 0.3), seed: 13, crown: 1.2 })
  // cherry grove
  let seed = 100
  for (let u = 42; u < 100; u += 8) {
    for (const side of [-1, 1]) {
      const o = side * (7 + ((seed * 7) % 7))
      const p = placeAt(u + ((seed * 3) % 5), o)
      specs.push({ pos: at(p.x, p.z), height: 6 + (seed % 4), lean: new Vector3(-side * 0.5, 0, 0), seed: seed++, crown: 1.1 })
    }
  }
  // shrine edge and dawn bank
  for (const [u, o] of [[166, -10], [182, -12], [204, -11], [210, 10], [218, -9]] as const) {
    const p = placeAt(u, o)
    specs.push({ pos: at(p.x, p.z), height: 7.5, lean: new Vector3(Math.sign(-o) * 0.4, 0, 0), seed: seed++, crown: 1.25 })
  }
  specs.push({ pos: at(ISLANDS[2].x, ISLANDS[2].z), height: 8, lean: new Vector3(-0.7, 0, 0.2), seed: 41, crown: 1.4 })
  void up
  return specs
}

export function SakuraTrees() {
  const tier = useStore((s) => s.tier)
  const perTip = TIERS[tier].blossomsPerTip
  const data = useMemo(() => buildTrees(treeSpecs(), perTip), [perTip])
  const tex = useMemo(flowerTexture, [])
  const barkMat = useMemo(() => new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: DoubleSide }), [])
  const mat = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: vert,
        fragmentShader: frag,
        side: DoubleSide,
        uniforms: {
          uMap: { value: tex },
          uTime: U.uTime,
          uWind: U.uWind,
          uLight: U.uLight,
          uFogColor: U.uFogColor,
          uFogDensity: U.uFogDensity,
        },
      }),
    [tex],
  )
  const mesh = useMemo(() => {
    const n = data.blossoms.length
    const geo = new PlaneGeometry(1, 1)
    const aColor = new InstancedBufferAttribute(new Float32Array(n * 3), 3)
    const aPhase = new InstancedBufferAttribute(new Float32Array(n), 1)
    const aAO = new InstancedBufferAttribute(new Float32Array(n), 1)
    geo.setAttribute('aColor', aColor)
    geo.setAttribute('aPhase', aPhase)
    geo.setAttribute('aAO', aAO)
    const m = new InstancedMesh(geo, mat, n)
    const o = new Object3D()
    data.blossoms.forEach((b, i) => {
      o.position.copy(b.p)
      o.scale.setScalar(b.s)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
      aColor.setXYZ(i, b.c.r, b.c.g, b.c.b)
      aPhase.setX(i, b.ph)
      aAO.setX(i, b.ao)
    })
    m.frustumCulled = false
    return m
  }, [data, mat])
  useLayoutEffect(() => () => mesh.geometry.dispose(), [mesh])

  return (
    <>
      <mesh geometry={data.trunk} material={barkMat} castShadow receiveShadow />
      <primitive object={mesh} />
    </>
  )
}
