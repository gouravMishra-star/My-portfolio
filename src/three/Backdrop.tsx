import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { BufferAttribute, BufferGeometry, Color, ShaderMaterial, type Group } from 'three'
import { atmo } from '../lib/palette'
import { fbm2, mulberry32, smooth } from '../lib/rng'

const vert = /* glsl */ `
attribute float aH; attribute float aSnow;
varying float vH; varying float vSnow;
void main(){ vH=aH; vSnow=aSnow; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }
`
const frag = /* glsl */ `
varying float vH; varying float vSnow;
uniform vec3 uColor; uniform vec3 uMist; uniform vec3 uSnow;
void main(){
  vec3 col = mix(uMist, uColor, smoothstep(0.0, 0.75, vH));
  col = mix(col, uSnow, vSnow*0.9);
  gl_FragColor = vec4(col, 1.0);
}
`

function ridgeGeometry(width: number, base: number, amp: number, seed: number, fuji = false, fujiH = 0, fujiW = 0) {
  const N = 260
  const pos = new Float32Array((N + 1) * 2 * 3)
  const aH = new Float32Array((N + 1) * 2)
  const aSnow = new Float32Array((N + 1) * 2)
  const rnd = mulberry32(seed)
  const off = rnd() * 100
  for (let i = 0; i <= N; i++) {
    const x = (i / N - 0.5) * width
    let y = base + (fbm2(x * 0.004 + off, off * 0.3, 5) - 0.35) * amp * 2
    let snow = 0
    if (fuji) {
      const q = Math.min(1, Math.abs(x) / fujiW)
      const cone = fujiH * Math.pow(1 - Math.pow(q, 0.82), 1.45)
      const jag = (fbm2(x * 0.03 + 5, 2.0, 4) - 0.5) * 9 * (1 - q)
      y = Math.max(y, cone + jag)
      const line = fujiH * (0.62 + (fbm2(x * 0.05, 9.0, 3) - 0.5) * 0.16)
      snow = smooth(line - 6, line + 6, y)
    }
    const b = i * 2
    pos.set([x, -40, 0], b * 3)
    pos.set([x, y, 0], (b + 1) * 3)
    aH[b] = 0
    aH[b + 1] = 1
    aSnow[b] = 0
    aSnow[b + 1] = snow
  }
  const idx: number[] = []
  for (let i = 0; i < N; i++) {
    const a = i * 2
    idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(pos, 3))
  g.setAttribute('aH', new BufferAttribute(aH, 1))
  g.setAttribute('aSnow', new BufferAttribute(aSnow, 1))
  g.setIndex(idx)
  return g
}

const LAYERS = [
  { z: -820, x: 0, base: 40, amp: 70, seed: 3, mist: 0.82 },
  { z: -700, x: 0, base: 34, amp: 60, seed: 7, mist: 0.68 },
  { z: -590, x: 0, base: 26, amp: 46, seed: 11, mist: 0.52 },
  { z: -500, x: 0, base: 20, amp: 34, seed: 19, mist: 0.36 },
]

export function Backdrop() {
  const group = useRef<Group>(null)
  const camera = useThree((s) => s.camera)

  const layers = useMemo(
    () =>
      LAYERS.map((l) => ({
        ...l,
        geo: ridgeGeometry(1900, l.base, l.amp, l.seed),
        mat: new ShaderMaterial({
          vertexShader: vert,
          fragmentShader: frag,
          fog: false,
          uniforms: { uColor: { value: new Color() }, uMist: { value: new Color() }, uSnow: { value: new Color() } },
        }),
      })),
    [],
  )
  const fuji = useMemo(() => {
    return {
      geo: ridgeGeometry(1500, 10, 14, 5, true, 235, 430),
      mat: new ShaderMaterial({
        vertexShader: vert,
        fragmentShader: frag,
        fog: false,
        uniforms: { uColor: { value: new Color() }, uMist: { value: new Color() }, uSnow: { value: new Color() } },
      }),
    }
  }, [])

  useFrame(() => {
    const g = group.current
    if (g) g.position.set(camera.position.x, 0, camera.position.z)
    const snow = new Color().copy(atmo.skyMid).lerp(new Color('#ffffff'), 0.55)
    layers.forEach((l) => {
      l.mat.uniforms.uColor.value.copy(atmo.ridge).lerp(atmo.skyHorizon, l.mist)
      l.mat.uniforms.uMist.value.copy(atmo.skyHorizon).lerp(atmo.fog, 0.4)
    })
    fuji.mat.uniforms.uColor.value.copy(atmo.ridge).lerp(atmo.skyHorizon, 0.62)
    fuji.mat.uniforms.uMist.value.copy(atmo.skyHorizon).lerp(atmo.fog, 0.4)
    fuji.mat.uniforms.uSnow.value.copy(snow).lerp(atmo.skyHorizon, 0.25)
  })

  return (
    <group ref={group} renderOrder={-500}>
      <mesh geometry={fuji.geo} material={fuji.mat} position={[70, 0, -760]} frustumCulled={false} />
      {layers.map((l, i) => (
        <mesh key={i} geometry={l.geo} material={l.mat} position={[l.x, 0, l.z]} frustumCulled={false} />
      ))}
    </group>
  )
}
