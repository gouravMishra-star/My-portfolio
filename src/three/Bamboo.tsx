import { useMemo } from 'react'
import {
  BufferAttribute,
  CylinderGeometry,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  ShaderMaterial,
} from 'three'
import { useStore } from '../state/store'
import { TIERS } from '../lib/quality'
import { mulberry32 } from '../lib/rng'
import { ZONES, inLake, placeAt } from '../lib/path'
import { groundY } from './Terrain'
import { FOG_PARS, U } from './shared'

const sway = /* glsl */ `
uniform float uTime; uniform float uWind;
vec3 bambooSway(vec3 wp, float base, float height, float ph){
  float h = clamp((wp.y - base)/height, 0.0, 1.0);
  float k = h*h;
  wp.x += (sin(uTime*0.8 + ph) * 0.35 + sin(uTime*1.9 + ph*2.3)*0.08 + 0.12*uWind) * k * height*0.1;
  wp.z += cos(uTime*0.65 + ph*1.3) * 0.22 * k * height*0.1;
  return wp;
}
`

const culmVert = /* glsl */ `
attribute vec4 aPos; // xyz base, w height
attribute vec3 aInfo; // radius, phase, tint
varying vec3 vN; varying float vWy; varying float vTint; varying float vDist; varying float vH;
${sway}
void main(){
  float H = aPos.w;
  vec3 wp = aPos.xyz + vec3(position.x*aInfo.x*2.0, (position.y+0.5)*H, position.z*aInfo.x*2.0);
  wp = bambooSway(wp, aPos.y, H, aInfo.y);
  vN = normal; vWy = (position.y+0.5)*H; vTint = aInfo.z; vH = position.y+0.5;
  vec4 mv = viewMatrix*vec4(wp,1.0);
  vDist = -mv.z;
  gl_Position = projectionMatrix*mv;
}
`
const culmFrag = /* glsl */ `
uniform vec3 uLight; uniform vec3 uMoonDir;
varying vec3 vN; varying float vWy; varying float vTint; varying float vDist; varying float vH;
${FOG_PARS}
void main(){
  float seg = 1.15 + vTint*0.5;
  float f = fract(vWy/seg);
  float node = smoothstep(0.0,0.03,f)*smoothstep(0.1,0.06,f);
  float ring = 1.0 - smoothstep(0.045, 0.0, abs(f-0.02))*0.55;
  vec3 g = mix(vec3(0.16,0.3,0.11), vec3(0.28,0.4,0.15), vTint);
  g = mix(g, g*vec3(1.2,1.1,0.8), vH*0.3);
  vec3 n = normalize(vN);
  float lit = 0.42 + 0.58*max(0.0, dot(n, normalize(vec3(uMoonDir.x, 0.3, uMoonDir.z))));
  vec3 col = g * ring * uLight * lit * 1.1;
  col = applyFog(col, vDist);
  gl_FragColor = vec4(col, 1.0);
}
`
const leafVert = /* glsl */ `
attribute vec4 aPos; // xyz leaf anchor world, w = culm base y
attribute vec3 aInfo; // yaw, culm height, phase
attribute float aTilt;
varying vec2 vUv; varying float vDist; varying float vLight;
${sway}
void main(){
  float yaw = aInfo.x;
  float tilt = aTilt;
  // blade extends outward along dir and droops with tilt
  vec3 dir = vec3(sin(yaw)*cos(tilt), -sin(tilt)*0.55, cos(yaw)*cos(tilt));
  vec3 side = vec3(cos(yaw), 0.0, -sin(yaw));
  vec3 wp = aPos.xyz + dir*position.y*1.0 + side*position.x;
  wp = bambooSway(wp, aPos.w, aInfo.y, aInfo.z);
  wp.y += sin(uTime*2.0 + aInfo.z*4.0 + position.y*3.0)*0.03*position.y;
  vUv = uv;
  vLight = 0.7 + 0.3*sin(aInfo.z*9.0);
  vec4 mv = viewMatrix*vec4(wp,1.0);
  vDist = -mv.z;
  gl_Position = projectionMatrix*mv;
}
`
const leafFrag = /* glsl */ `
uniform vec3 uLight;
varying vec2 vUv; varying float vDist; varying float vLight;
${FOG_PARS}
void main(){
  float w = abs(vUv.x - 0.5)*2.0;
  if (w > pow(sin(vUv.y*3.1415*0.92+0.2), 0.8)*0.95 + 0.0) discard;
  vec3 g = mix(vec3(0.12,0.27,0.09), vec3(0.4,0.52,0.18), vUv.y*0.8) * vLight;
  vec3 col = g * uLight * 1.15;
  col = applyFog(col, vDist);
  gl_FragColor = vec4(col, 1.0);
}
`

export function Bamboo() {
  const tier = useStore((s) => s.tier)
  const culms = TIERS[tier].bamboo
  const { culmMesh, leafMesh } = useMemo(() => {
    const rnd = mulberry32(777)
    type C = { x: number; y: number; z: number; h: number; r: number; ph: number; t: number }
    const list: C[] = []
    let guard = 0
    while (list.length < culms && guard++ < culms * 30) {
      const u = ZONES.dojo.u0 - 8 + rnd() * (ZONES.dojo.u1 - ZONES.dojo.u0 + 12)
      const side = rnd() < 0.5 ? -1 : 1
      // clumps: biased close to the path and in groves
      const grove = Math.floor(u / 11)
      const o = side * (4.6 + Math.pow(rnd(), 1.7) * 20 + ((grove * 7) % 3) * 0.4)
      const p = placeAt(u + (rnd() - 0.5) * 6, o)
      if (inLake(p.x, p.z)) continue
      list.push({
        x: p.x,
        z: p.z,
        y: groundY(p.x, p.z) - 0.1,
        h: 8 + rnd() * 9,
        r: 0.045 + rnd() * 0.05,
        ph: rnd() * 6.28,
        t: rnd(),
      })
    }
    // culms
    const cg = new InstancedBufferGeometry()
    const base = new CylinderGeometry(0.5, 0.5, 1, 6, 1, true)
    cg.index = base.index
    cg.setAttribute('position', base.getAttribute('position'))
    cg.setAttribute('normal', base.getAttribute('normal'))
    const n = list.length
    const aPos = new Float32Array(n * 4)
    const aInfo = new Float32Array(n * 3)
    list.forEach((c, i) => {
      aPos.set([c.x, c.y, c.z, c.h], i * 4)
      aInfo.set([c.r, c.ph, c.t], i * 3)
    })
    cg.setAttribute('aPos', new InstancedBufferAttribute(aPos, 4))
    cg.setAttribute('aInfo', new InstancedBufferAttribute(aInfo, 3))
    cg.instanceCount = n
    const cmat = new ShaderMaterial({
      vertexShader: culmVert,
      fragmentShader: culmFrag,
      side: DoubleSide,
      uniforms: { uTime: U.uTime, uWind: U.uWind, uLight: U.uLight, uMoonDir: U.uMoonDir, uFogColor: U.uFogColor, uFogDensity: U.uFogDensity },
    })
    const culmMesh = new Mesh(cg, cmat)
    culmMesh.frustumCulled = false

    // leaves: clusters near the crown
    const per = 16
    const m = n * per
    const lg = new InstancedBufferGeometry()
    const L = 1.15
    const pos = new Float32Array([-0.09, 0, 0, 0.09, 0, 0, -0.09, L, 0, 0.09, L, 0])
    lg.setAttribute('position', new BufferAttribute(pos, 3))
    lg.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2))
    lg.setIndex([0, 1, 2, 2, 1, 3])
    const lPos = new Float32Array(m * 4)
    const lInfo = new Float32Array(m * 3)
    const lTilt = new Float32Array(m)
    let k = 0
    list.forEach((c) => {
      for (let j = 0; j < per; j++) {
        const hh = c.h * (0.55 + rnd() * 0.45)
        lPos.set([c.x + (rnd() - 0.5) * 0.12, c.y + hh, c.z + (rnd() - 0.5) * 0.12, c.y], k * 4)
        lInfo.set([rnd() * 6.28, c.h, c.ph], k * 3)
        lTilt[k] = 0.15 + rnd() * 0.7
        k++
      }
    })
    lg.setAttribute('aPos', new InstancedBufferAttribute(lPos, 4))
    lg.setAttribute('aInfo', new InstancedBufferAttribute(lInfo, 3))
    lg.setAttribute('aTilt', new InstancedBufferAttribute(lTilt, 1))
    lg.instanceCount = m
    const lmat = new ShaderMaterial({
      vertexShader: leafVert,
      fragmentShader: leafFrag,
      side: DoubleSide,
      uniforms: { uTime: U.uTime, uWind: U.uWind, uLight: U.uLight, uFogColor: U.uFogColor, uFogDensity: U.uFogDensity },
    })
    const leafMesh = new Mesh(lg, lmat)
    leafMesh.frustumCulled = false
    return { culmMesh, leafMesh }
  }, [culms])

  return (
    <>
      <primitive object={culmMesh} />
      <primitive object={leafMesh} />
    </>
  )
}
