import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  BufferAttribute,
  Color,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
} from 'three'
import { useStore } from '../state/store'
import { TIERS } from '../lib/quality'
import { mulberry32 } from '../lib/rng'
import { inLake, pathInfo, placeAt, PATH_LENGTH } from '../lib/path'
import { world } from '../state/world'
import { groundY } from './Terrain'
import { FOG_PARS, U } from './shared'

const vert = /* glsl */ `
attribute vec4 aPos; // xyz base, w yaw
attribute vec2 aRand; // height, tint
uniform float uTime; uniform float uWind; uniform vec3 uSam;
varying float vH; varying float vTint; varying float vDist;
void main(){
  float h = position.y; // 0..1
  float H = aRand.x;
  vec3 local = vec3(position.x*0.045*(1.0 - h*0.85), h*H, 0.0);
  float c = cos(aPos.w), s = sin(aPos.w);
  vec3 wp = aPos.xyz + vec3(local.x*c, local.y, -local.x*s);
  float ph = aPos.x*0.35 + aPos.z*0.27;
  float sw = (sin(uTime*1.3 + ph)*0.5 + sin(uTime*2.9 + ph*1.7)*0.2 + 0.35*uWind)*0.16*h*h*H;
  wp.x += sw; wp.z += sw*0.4;
  // bend away from the samurai
  vec2 d = wp.xz - uSam.xz;
  float r = length(d);
  float push = exp(-r*r/1.4) * 0.45 * h*h;
  wp.xz += normalize(d + 1e-4) * push;
  wp.y -= push*0.6;
  vH = h; vTint = aRand.y;
  vec4 mv = viewMatrix*vec4(wp,1.0);
  vDist = -mv.z;
  gl_Position = projectionMatrix*mv;
}
`
const frag = /* glsl */ `
uniform vec3 uLight; uniform vec3 uBase; uniform vec3 uTip;
varying float vH; varying float vTint; varying float vDist;
${FOG_PARS}
void main(){
  vec3 g = mix(uBase, uTip, vH) * (0.75 + vTint*0.5);
  vec3 col = g * uLight * (0.5 + vH*0.9);
  col = applyFog(col, vDist);
  gl_FragColor = vec4(col, 1.0);
}
`

export function Grass() {
  const tier = useStore((s) => s.tier)
  const count = TIERS[tier].grass
  const mesh = useMemo(() => {
    const rnd = mulberry32(4242)
    const blade = new PlaneGeometry(1, 1, 1, 3)
    blade.translate(0, 0.5, 0)
    const g = new InstancedBufferGeometry()
    g.index = blade.index
    g.setAttribute('position', blade.getAttribute('position'))
    const pos = new Float32Array(count * 4)
    const rr = new Float32Array(count * 2)
    let n = 0
    let guard = 0
    while (n < count && guard++ < count * 12) {
      const u = 4 + rnd() * (PATH_LENGTH - 60)
      const side = rnd() < 0.5 ? -1 : 1
      const o = side * (1.6 + Math.pow(rnd(), 1.5) * 34)
      const p = placeAt(u, o)
      p.x += (rnd() - 0.5) * 3
      p.z += (rnd() - 0.5) * 3
      if (inLake(p.x, p.z)) continue
      const { d } = pathInfo(p.x, p.z)
      if (d < 1.9) continue
      pos.set([p.x, groundY(p.x, p.z) - 0.02, p.z, rnd() * 6.28], n * 4)
      rr.set([0.35 + rnd() * 0.5, rnd()], n * 2)
      n++
    }
    g.setAttribute('aPos', new InstancedBufferAttribute(pos, 4))
    g.setAttribute('aRand', new InstancedBufferAttribute(rr, 2))
    g.instanceCount = n
    const mat = new ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      side: DoubleSide,
      uniforms: {
        uTime: U.uTime,
        uWind: U.uWind,
        uSam: { value: world.samurai.pos },
        uLight: U.uLight,
        uBase: { value: new Color('#0d1f12') },
        uTip: { value: new Color('#4c6d2c') },
        uFogColor: U.uFogColor,
        uFogDensity: U.uFogDensity,
      },
    })
    const m = new Mesh(g, mat)
    m.frustumCulled = false
    return m
  }, [count])
  return <primitive object={mesh} />
}

// -- Low mist drifting over the water / path -------------------------------------------------
const mistVert = /* glsl */ `
varying vec3 vW; varying float vDist;
void main(){
  vec4 w = modelMatrix*vec4(position,1.0);
  vW = w.xyz;
  vec4 mv = viewMatrix*w;
  vDist = -mv.z;
  gl_Position = projectionMatrix*mv;
}
`
const mistFrag = /* glsl */ `
uniform float uTime; uniform vec3 uFogColor; uniform float uAmount; uniform vec3 uLight;
varying vec3 vW; varying float vDist;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float a=0.5, s=0.0; for(int i=0;i<4;i++){ s+=a*n(p); p=p*2.03+7.1; a*=0.5; } return s; }
void main(){
  vec2 p = vW.xz*0.045 + vec2(uTime*0.012, uTime*0.006);
  float d = fbm(p) * fbm(p*1.9 - uTime*0.01);
  float a = smoothstep(0.08, 0.42, d) * uAmount;
  a *= smoothstep(1.5, 9.0, vDist) * (1.0 - smoothstep(60.0, 130.0, vDist));
  vec3 col = mix(uFogColor, vec3(1.0), 0.08) * (0.9 + 0.5*uLight);
  gl_FragColor = vec4(col, a);
}
`

export function Mist() {
  const mat = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: mistVert,
        fragmentShader: mistFrag,
        transparent: true,
        depthWrite: false,
        uniforms: { uTime: U.uTime, uFogColor: U.uFogColor, uAmount: { value: 0.35 }, uLight: U.uLight },
      }),
    [],
  )
  const mesh = useMemo(() => {
    const m = new Mesh(new PlaneGeometry(260, 260).rotateX(-Math.PI / 2), mat)
    m.frustumCulled = false
    m.renderOrder = 4
    return m
  }, [mat])
  useFrame(() => {
    mesh.position.set(world.camera.pos.x, 0.55, world.camera.pos.z)
    mat.uniforms.uAmount.value = 0.1 + 0.16 * (1 - Math.min(1, world.progress * 1.4)) // heavier at dusk, thinner by dawn
  })
  return <primitive object={mesh} />
}
