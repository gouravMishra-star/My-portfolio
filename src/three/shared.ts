import { Color, Vector3 } from 'three'
import { atmo } from '../lib/palette'

/** Uniform objects shared by every custom ShaderMaterial. Mutated once per frame in <Atmosphere/>. */
export const U = {
  uTime: { value: 0 },
  uFogColor: { value: atmo.fog },
  uFogDensity: { value: 0.012 },
  uLight: { value: new Color('#ffffff') },
  uWind: { value: 1 },
  uMoonDir: { value: new Vector3(-0.2, 0.42, -1).normalize() },
  uSunDir: { value: new Vector3(0.05, 0.08, -1).normalize() },
}

export const MOON_DIR = U.uMoonDir.value
export const SUN_DIR = U.uSunDir.value

export const FOG_PARS = /* glsl */ `
uniform vec3 uFogColor;
uniform float uFogDensity;
vec3 applyFog(vec3 col, float dist){
  float f = 1.0 - exp(-uFogDensity*uFogDensity*dist*dist);
  return mix(col, uFogColor, clamp(f,0.0,1.0));
}
`
