import { Uniform } from 'three'
import { BlendFunction, Effect } from 'postprocessing'

const fragment = /* glsl */ `
uniform float uAmount;
uniform float uTime;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = inputColor.rgb;
  if (uAmount < 0.001) { outputColor = inputColor; return; }

  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  // filmic-ish wash curve then a soft posterise into ink tones
  float wash = 1.0 - exp(-l * 2.6);
  float bands = floor(wash * 5.0 + 0.5) / 5.0;
  wash = mix(wash, bands, 0.55);

  // bleed / paper grain
  float grain = vnoise(uv * vec2(700.0, 420.0)) * 0.5 + vnoise(uv * vec2(90.0, 60.0)) * 0.5;
  float fibre = vnoise(uv * vec2(1400.0, 24.0));
  wash += (grain - 0.5) * 0.08;

  vec3 ink = vec3(0.055, 0.058, 0.07);
  vec3 paper = vec3(0.93, 0.9, 0.82);
  vec3 sumi = mix(ink, paper, clamp(pow(wash, 0.9), 0.0, 1.0));
  sumi *= 0.95 + 0.05 * fibre;

  // keep a single vermilion accent (torii, lanterns, hanko red)
  float redness = max(0.0, c.r - max(c.g, c.b) * 1.35);
  float accent = smoothstep(0.03, 0.22, redness);
  sumi = mix(sumi, vec3(0.78, 0.12, 0.09) * (0.55 + wash * 0.8), accent);

  outputColor = vec4(mix(c, sumi, uAmount), inputColor.a);
}
`

export class SumiEffect extends Effect {
  constructor() {
    super('SumiEffect', fragment, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, Uniform>([
        ['uAmount', new Uniform(0)],
        ['uTime', new Uniform(0)],
      ]),
    })
  }
  set amount(v: number) {
    this.uniforms.get('uAmount')!.value = v
  }
  get amount(): number {
    return this.uniforms.get('uAmount')!.value
  }
  update(_r: unknown, _i: unknown, delta: number) {
    this.uniforms.get('uTime')!.value += delta
  }
}
