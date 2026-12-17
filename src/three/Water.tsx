import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MeshReflectorMaterial } from '@react-three/drei'
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, ShaderMaterial, Vector3, type Mesh } from 'three'
import { WATER_Y } from '../lib/path'
import { atmo } from '../lib/palette'
import { useStore } from '../state/store'
import { TIERS } from '../lib/quality'
import { world } from '../state/world'
import { FOG_PARS, U } from './shared'

// Two rectangles (gate lake and dawn pond) merged into one mesh => one reflection pass.
function rects() {
  const R = [
    [-130, 120, 130, -52],
    [-130, -205, 130, -400],
  ]
  const pos: number[] = []
  const idx: number[] = []
  R.forEach(([x0, z0, x1, z1], k) => {
    pos.push(x0, 0, z0, x1, 0, z0, x1, 0, z1, x0, 0, z1)
    const b = k * 4
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3)
  })
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  g.setAttribute('normal', new BufferAttribute(new Float32Array(Array.from({ length: 8 }, () => [0, 1, 0]).flat()), 3))
  g.setAttribute('uv', new BufferAttribute(new Float32Array(Array.from({ length: 8 }, (_, i) => [i % 2, (i >> 1) % 2]).flat()), 2))
  g.setIndex(idx)
  // Drei derives the mirror normal from local +Z. Restore the horizontal plane on the mesh.
  return g.rotateX(Math.PI / 2)
}

const vert = /* glsl */ `
varying vec3 vWorld;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`
const frag = /* glsl */ `
varying vec3 vWorld;
uniform float uTime; uniform vec3 uSky; uniform vec3 uMoonDir; uniform vec3 uSunDir;
uniform vec3 uMoonColor; uniform float uMoonAlpha; uniform float uSun;
uniform vec4 uRipples[8];
${FOG_PARS}

vec2 waveGrad(vec2 p, float t){
  vec2 g = vec2(0.0);
  g += vec2(cos(p.x*0.9 + t*0.8) , 0.0)*0.12;
  g += vec2(0.0, cos(p.y*1.1 - t*0.7))*0.12;
  g += vec2(cos(p.x*2.3 + p.y*1.7 + t*1.3), cos(p.x*2.3 + p.y*1.7 + t*1.3)*0.7)*0.07;
  g += vec2(cos(p.x*5.1 - p.y*3.7 - t*1.9), -cos(p.x*5.1 - p.y*3.7 - t*1.9))*0.035;
  return g;
}
void main(){
  vec3 V = cameraPosition - vWorld;
  float dist = length(V);
  V /= dist;
  vec2 g = waveGrad(vWorld.xz, uTime);
  float ringSum = 0.0;
  for (int i=0;i<8;i++){
    vec4 r = uRipples[i];
    float age = uTime - r.w;
    if (age > 0.0 && age < 7.0){
      float d = distance(vWorld.xz, r.xz);
      float front = age*1.5;
      float ring = exp(-6.76*(d-front)*(d-front)) * exp(-age*0.55) * smoothstep(0.0, 0.3, age);
      ring += exp(-10.24*(d-front*0.62)*(d-front*0.62)) * exp(-age*0.7) * 0.6;
      ringSum += ring;
      vec2 dir = normalize(vWorld.xz - r.xz + 1e-4);
      g += dir * ring * 0.18 * cos((d-front)*7.0);
    }
  }
  vec3 N = normalize(vec3(-g.x, 1.0, -g.y));
  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);

  vec3 L = normalize(mix(uMoonDir, uSunDir, step(0.5, uSun)));
  vec3 R = reflect(-L, N);
  float spec = pow(max(dot(R, V), 0.0), 220.0);
  float glitter = pow(max(dot(R, V), 0.0), 40.0);
  float lightAmt = mix(uMoonAlpha, 1.0, step(0.5, uSun));
  vec3 lightCol = mix(uMoonColor, vec3(1.0, 0.78, 0.5), step(0.5, uSun));

  vec3 col = uSky * fres * 0.55;
  col += lightCol * (spec*2.6 + glitter*0.22) * lightAmt;
  col += uSky * ringSum * 0.4 + vec3(0.9,0.95,1.0) * ringSum * 0.15;
  col *= exp(-uFogDensity*uFogDensity*dist*dist);
  gl_FragColor = vec4(col, 1.0);
}
`

export function Water() {
  const geo = useMemo(rects, [])
  const reflector = useRef<Mesh>(null)
  const overlay = useRef<Mesh>(null)
  const tier = useStore((s) => s.tier)
  const res = TIERS[tier].reflector
  const mat = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: vert,
        fragmentShader: frag,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: {
          uTime: U.uTime,
          uSky: { value: new Color() },
          uMoonDir: U.uMoonDir,
          uSunDir: U.uSunDir,
          uMoonColor: { value: new Color() },
          uMoonAlpha: { value: 1 },
          uSun: { value: 0 },
          uRipples: { value: world.ripples },
          uFogColor: U.uFogColor,
          uFogDensity: U.uFogDensity,
        },
      }),
    [],
  )
  const dark = useMemo(() => new Color(), [])
  const tmp = useMemo(() => new Vector3(), [])

  useFrame(() => {
    const u = world.samurai.u
    const show = u < 92 || u > 160
    if (reflector.current) reflector.current.visible = show && res > 0
    if (overlay.current) overlay.current.visible = show
    mat.uniforms.uSky.value.copy(atmo.skyMid).lerp(atmo.skyHorizon, 0.5)
    mat.uniforms.uMoonColor.value.copy(atmo.moonColor)
    mat.uniforms.uMoonAlpha.value = atmo.moonAlpha
    mat.uniforms.uSun.value = atmo.sunAmount
    dark.copy(atmo.skyTop).lerp(atmo.skyMid, 0.35).multiplyScalar(0.42)
    const m = reflector.current?.material as unknown as { color?: Color } | undefined
    m?.color?.copy(dark)
    tmp.set(0, 0, 0)
  })

  return (
    <>
      {res > 0 && (
        <mesh ref={reflector} geometry={geo} rotation={[-Math.PI / 2, 0, 0]} position={[0, WATER_Y, 0]} frustumCulled={false}>
          <MeshReflectorMaterial
            resolution={res}
            blur={[260, 80]}
            mixBlur={1.2}
            mixStrength={1.15}
            mirror={1}
            depthScale={0}
            color="#0a1230"
            roughness={0.9}
            metalness={0}
            distortion={0}
          />
        </mesh>
      )}
      {res === 0 && (
        <mesh ref={reflector} geometry={geo} rotation={[-Math.PI / 2, 0, 0]} position={[0, WATER_Y, 0]} frustumCulled={false}>
          <meshStandardMaterial color="#0b1330" roughness={0.25} metalness={0.2} />
        </mesh>
      )}
      <mesh ref={overlay} geometry={geo} rotation={[-Math.PI / 2, 0, 0]} material={mat} position={[0, WATER_Y + 0.003, 0]} frustumCulled={false} renderOrder={5} />
    </>
  )
}
