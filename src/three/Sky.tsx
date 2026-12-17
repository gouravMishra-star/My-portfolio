import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { BackSide, Color, ShaderMaterial, type Mesh } from 'three'
import { atmo } from '../lib/palette'
import { U } from './shared'

const vert = /* glsl */ `
varying vec3 vDir;
void main(){
  vDir = position;
  vec4 p = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * p;
  gl_Position.z = gl_Position.w; // always at the far plane
}
`

const frag = /* glsl */ `
varying vec3 vDir;
uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uHorizon;
uniform float uStars; uniform float uMoonAlpha; uniform vec3 uMoonColor; uniform float uSun;
uniform vec3 uMoonDir; uniform vec3 uSunDir; uniform float uTime;

float hash(vec3 p){ p = fract(p*0.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){
  vec3 i=floor(x); vec3 f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(hash(i+vec3(0,0,0)),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*noise(p); p*=2.03; a*=.5;} return s; }

void main(){
  vec3 d = normalize(vDir);
  float h = max(d.y, 0.0);
  vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.22, h));
  col = mix(col, uTop, smoothstep(0.18, 0.85, h));
  if (d.y < 0.0) col = mix(uHorizon, uMid*0.6, smoothstep(0.0,0.4,-d.y));

  // thin high clouds
  float cl = fbm(vec3(d.xz/(abs(d.y)+0.35)*1.6 + uTime*0.004, 3.0));
  cl = smoothstep(0.5, 0.8, cl) * smoothstep(0.02, 0.2, h) * (1.0 - smoothstep(0.45,0.9,h));
  col = mix(col, mix(uHorizon, uMid, 0.55)*1.25, cl*0.35);

  // stars
  if (uStars > 0.001 && d.y > 0.02) {
    vec3 sp = d * 260.0;
    vec3 id = floor(sp);
    float r = hash(id);
    float s = step(0.9972, r) * (1.0 - smoothstep(0.0, 0.55, length(fract(sp)-0.5)));
    float tw = 0.65 + 0.35*sin(uTime*(1.5+r*3.0) + r*60.0);
    col += vec3(0.85,0.9,1.0) * s * tw * uStars * smoothstep(0.02,0.35,d.y) * 1.2;
  }

  // sun glow near horizon
  float sd = max(dot(d, normalize(uSunDir)), 0.0);
  vec3 sunCol = vec3(1.0,0.72,0.45);
  col += sunCol * (pow(sd, 6.0)*0.35 + pow(sd, 40.0)*0.6) * uSun;
  col += vec3(1.0,0.95,0.8) * smoothstep(cos(0.034), cos(0.028), sd) * uSun * 2.5;

  // moon
  vec3 md = normalize(uMoonDir);
  float m = dot(d, md);
  float disc = smoothstep(cos(0.058), cos(0.050), m);

  col += (pow(max(m,0.0), 120.0)*0.55 + pow(max(m,0.0), 18.0)*0.12 + pow(max(m,0.0), 4.0)*0.05) * uMoonColor * uMoonAlpha;
  if (disc*uMoonAlpha > 0.0) {
    float terrain = fbm(d*58.0) + 0.24*fbm(d*162.0);
    float limb = smoothstep(0.9983, 1.0, m);
    vec3 surface = uMoonColor * (0.68 + 0.58*terrain + 0.28*limb);
    col = mix(col, surface, disc*uMoonAlpha);
  }

  gl_FragColor = vec4(col, 1.0);
}
`

export function Sky() {
  const mesh = useRef<Mesh>(null)
  const camera = useThree((s) => s.camera)
  const mat = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: vert,
        fragmentShader: frag,
        side: BackSide,
        depthWrite: false,
        depthTest: false,
        fog: false,
        uniforms: {
          uTop: { value: new Color() },
          uMid: { value: new Color() },
          uHorizon: { value: new Color() },
          uStars: { value: 1 },
          uMoonAlpha: { value: 1 },
          uMoonColor: { value: new Color() },
          uSun: { value: 0 },
          uMoonDir: U.uMoonDir,
          uSunDir: U.uSunDir,
          uTime: U.uTime,
        },
      }),
    [],
  )
  useFrame(() => {
    const m = mesh.current
    if (m) m.position.copy(camera.position)
    const u = mat.uniforms
    u.uTop.value.copy(atmo.skyTop)
    u.uMid.value.copy(atmo.skyMid)
    u.uHorizon.value.copy(atmo.skyHorizon)
    u.uStars.value = atmo.stars
    u.uMoonAlpha.value = atmo.moonAlpha
    u.uMoonColor.value.copy(atmo.moonColor)
    u.uSun.value = atmo.sunAmount
  })
  return (
    <mesh ref={mesh} renderOrder={-1000} frustumCulled={false} material={mat}>
      <sphereGeometry args={[900, 48, 24]} />
    </mesh>
  )
}
