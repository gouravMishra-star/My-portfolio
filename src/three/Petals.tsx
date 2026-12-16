import { useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import {
  BufferAttribute,
  Color,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  ShaderMaterial,
  Vector3,
  Vector4,
} from 'three'
import { useStore } from '../state/store'
import { TIERS } from '../lib/quality'
import { mulberry32 } from '../lib/rng'
import { world } from '../state/world'
import { FOG_PARS, U } from './shared'

const BOX = new Vector3(26, 13, 26)

// One petal: a cupped heart-ish fan (9 verts, 8 triangles).
function petalGeometry(count: number) {
  const g = new InstancedBufferGeometry()
  const ring = 8
  const pos: number[] = [0, 0, 0]
  const uv: number[] = [0, 0]
  for (let i = 0; i < ring; i++) {
    const a = (i / ring) * Math.PI * 2
    // heart/leaf outline: wider at the top, notched tip
    const r = 0.5 * (0.78 + 0.22 * Math.cos(a)) * (1 - 0.18 * Math.exp(-Math.pow(a - Math.PI * 1.5, 2) * 6))
    const x = Math.cos(a) * r * 0.86
    const y = Math.sin(a) * r * 1.1
    pos.push(x, y, -0.06 * (x * x + y * y) * 4)
    uv.push(x * 2, y * 2)
  }
  const idx: number[] = []
  for (let i = 0; i < ring; i++) idx.push(0, 1 + i, 1 + ((i + 1) % ring))
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2))
  g.setIndex(idx)
  const rnd = mulberry32(2026)
  const seeds = new Float32Array(count * 4)
  const tints = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    seeds[i * 4] = rnd()
    seeds[i * 4 + 1] = rnd()
    seeds[i * 4 + 2] = rnd()
    seeds[i * 4 + 3] = rnd()
    tints[i] = rnd()
  }
  g.setAttribute('aSeed', new InstancedBufferAttribute(seeds, 4))
  g.setAttribute('aTint', new InstancedBufferAttribute(tints, 1))
  g.instanceCount = count
  return g
}

const vert = /* glsl */ `
attribute vec4 aSeed; attribute float aTint;
uniform float uTime; uniform float uWind; uniform vec3 uBox; uniform vec3 uCenter;
uniform vec3 uPointer; uniform float uPointerOn;
uniform vec4 uGust; uniform float uGustT;
uniform vec3 uSam; uniform float uSamSpeed;
uniform float uSize;
varying vec2 vUv; varying float vTint; varying float vShade; varying float vDist; varying float vEdge; varying float vBlur;

mat3 rot(vec3 axis, float a){
  float s=sin(a), c=cos(a), oc=1.0-c;
  return mat3(oc*axis.x*axis.x+c, oc*axis.x*axis.y-axis.z*s, oc*axis.z*axis.x+axis.y*s,
              oc*axis.x*axis.y+axis.z*s, oc*axis.y*axis.y+c, oc*axis.y*axis.z-axis.x*s,
              oc*axis.z*axis.x-axis.y*s, oc*axis.y*axis.z+axis.x*s, oc*axis.z*axis.z+c);
}

void main(){
  float t = uTime;
  float fall = 0.32 + aSeed.w*0.5;
  vec3 p = aSeed.xyz * uBox;
  p.y -= t*fall;
  p.x += t*uWind*(0.35 + aSeed.w*0.65);
  p.z += t*uWind*0.18*(aSeed.x-0.3);
  vec3 local = mod(p - uCenter + uBox*0.5, uBox) - uBox*0.5;
  vec3 wp = uCenter + local;
  vEdge = 1.0 - smoothstep(0.78, 1.0, max(max(abs(local.x)/(uBox.x*0.5), abs(local.y)/(uBox.y*0.5)), abs(local.z)/(uBox.z*0.5)));

  // flutter
  float ph = aSeed.x*40.0;
  wp.x += sin(t*1.25 + ph)*0.42 + sin(t*2.7 + ph*1.7)*0.1;
  wp.z += cos(t*1.05 + ph*0.7)*0.34;
  wp.y += sin(t*1.9 + ph)*0.07;

  // pointer swirl
  if (uPointerOn > 0.0) {
    vec3 d = wp - uPointer;
    float r = length(d);
    float inf = exp(-r*r/6.0) * uPointerOn;
    vec3 tang = normalize(cross(vec3(0.,1.,0.), d) + 1e-4);
    wp += (tang*1.6 + normalize(d + 1e-4)*0.9 + vec3(0.,0.7,0.)) * inf;
  }
  // gusts (click/tap): expanding ring that throws petals outward and up
  if (uGustT < 4.0) {
    vec3 d = wp - uGust.xyz;
    float r = length(d);
    float front = uGustT*9.0;
    float inf = exp(-pow((r-front)*0.35, 2.0)) * exp(-uGustT*0.9) * uGust.w;
    wp += (normalize(d+1e-4)*3.2 + vec3(0.,2.0,0.) + cross(vec3(0.,1.,0.), normalize(d+1e-4))*2.0) * inf;
  }
  // the samurai pushes petals aside as he moves
  {
    vec3 d = wp - uSam;
    float r = length(d.xz);
    float inf = exp(-r*r/5.0) * clamp(uSamSpeed*0.22, 0.0, 1.4) * smoothstep(3.5, 0.0, abs(d.y - 1.0));
    wp += vec3(normalize(d.xz + 1e-4).x, 0.35, normalize(d.xz + 1e-4).y) * inf * 1.9;
  }

  // tumbling
  vec3 axis = normalize(aSeed.xyz*2.0 - 1.0 + 0.001);
  float ang = t*(0.8 + aSeed.w*2.2) + aSeed.z*20.0;
  mat3 R = rot(axis, ang);
  float size = uSize*(0.7 + aSeed.y*0.8);
  vec3 lp = R * (position * size);
  vec3 n = R * vec3(0.,0.,1.);

  vec4 mv = viewMatrix * vec4(wp + lp, 1.0);
  vDist = -mv.z;
  gl_Position = projectionMatrix * mv;
  vUv = uv; vTint = aTint;
  vShade = 0.55 + 0.45*abs(dot(n, normalize(vec3(0.3,0.8,0.5))));
  // near petals go soft (cheap depth of field)
  vBlur = smoothstep(4.5, 0.8, vDist) + smoothstep(14.0, 30.0, vDist)*0.5;
}
`
const frag = /* glsl */ `
uniform vec3 uLight; uniform vec3 uPinkA; uniform vec3 uPinkB; uniform float uGlow;
varying vec2 vUv; varying float vTint; varying float vShade; varying float vDist; varying float vEdge; varying float vBlur;
${FOG_PARS}
void main(){
  float r = length(vUv);
  float soft = mix(0.12, 0.8, vBlur);
  float a = 1.0 - smoothstep(1.0 - soft, 1.02, r);
  if (a < 0.01) discard;
  vec3 base = mix(uPinkA, uPinkB, vTint);
  base = mix(base, vec3(1.0), smoothstep(0.55, 0.0, r)*0.18);
  vec3 col = base * uLight * vShade * 1.05 + base * uGlow;
  col = applyFog(col, vDist*0.55);
  float alpha = a * vEdge * mix(0.92, 0.5, vBlur) * smoothstep(0.25, 1.2, vDist);
  gl_FragColor = vec4(col, alpha);
}
`

export function Petals() {
  const tier = useStore((s) => s.tier)
  const reduced = useStore((s) => s.reduced)
  const count = TIERS[tier].petals
  const camera = useThree((s) => s.camera)
  const geo = useMemo(() => petalGeometry(count), [count])
  const mat = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: vert,
        fragmentShader: frag,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        uniforms: {
          uTime: U.uTime,
          uWind: { value: 1.1 },
          uBox: { value: BOX },
          uCenter: { value: new Vector3() },
          uPointer: { value: new Vector3() },
          uPointerOn: { value: 0 },
          uGust: { value: new Vector4() },
          uGustT: { value: 99 },
          uSam: { value: new Vector3() },
          uSamSpeed: { value: 0 },
          uSize: { value: 0.17 },
          uLight: U.uLight,
          uPinkA: { value: new Color('#ffd4e3') },
          uPinkB: { value: new Color('#ff9fc0') },
          uGlow: { value: 0.1 },
          uFogColor: U.uFogColor,
          uFogDensity: U.uFogDensity,
        },
      }),
    [],
  )
  const dir = useMemo(() => new Vector3(), [])
  const pw = useMemo(() => new Vector3(), [])

  useFrame((_, dtRaw) => {
    const u = mat.uniforms
    camera.getWorldDirection(dir)
    // keep the petal box ahead of the camera so most of it is in view
    u.uCenter.value.set(camera.position.x + dir.x * 9, camera.position.y + 1.0, camera.position.z + dir.z * 9)
    u.uWind.value = reduced ? 0.25 : 0.9 + Math.sin(world.time * 0.23) * 0.5 + Math.abs(world.velocity) * 3
    // pointer in the world: a point ~6m in front of the camera along the pointer ray
    pw.set(world.pointer.x, world.pointer.y, 0.5).unproject(camera)
    pw.sub(camera.position).normalize().multiplyScalar(6).add(camera.position)
    u.uPointer.value.copy(pw)
    u.uPointerOn.value = reduced ? 0 : 1
    u.uSam.value.copy(world.samurai.pos)
    u.uSamSpeed.value = world.samurai.speed
    const g = world.gust
    g.t += Math.min(dtRaw, 0.1)
    ;(u.uGust.value as Vector4).set(g.pos.x, g.pos.y, g.pos.z, g.power)
    u.uGustT.value = g.t
    u.uGlow.value = 0.05 + 0.1 * (1 - Math.min(1, U.uLight.value.r))
  })

  return <primitive object={useMemo(() => {
    const m = new Mesh(geo, mat)
    m.frustumCulled = false
    m.renderOrder = 10
    return m
  }, [geo, mat])} />
}
