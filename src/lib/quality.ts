export type Tier = 'high' | 'medium' | 'low'

export type TierSettings = {
  dpr: [number, number]
  petals: number
  grass: number
  bamboo: number
  blossomsPerTip: number
  shadowMap: number // 0 = off
  reflector: number // 0 = off, otherwise reflection resolution
  bloom: boolean
  dof: boolean
  noise: boolean
  msaa: number
  sparkles: number
}

export const TIERS: Record<Tier, TierSettings> = {
  high: { dpr: [1.25, 2], petals: 1500, grass: 14000, bamboo: 420, blossomsPerTip: 12, shadowMap: 2048, reflector: 768, bloom: true, dof: true, noise: true, msaa: 4, sparkles: 90 },
  medium: { dpr: [1, 1.5], petals: 850, grass: 7000, bamboo: 260, blossomsPerTip: 8, shadowMap: 1024, reflector: 512, bloom: true, dof: false, noise: true, msaa: 2, sparkles: 50 },
  low: { dpr: [1, 1], petals: 320, grass: 2600, bamboo: 150, blossomsPerTip: 4, shadowMap: 0, reflector: 0, bloom: false, dof: false, noise: false, msaa: 0, sparkles: 20 },
}

export function detectInitialTier(): Tier {
  if (typeof navigator === 'undefined') return 'medium'
  const coarse = window.matchMedia?.('(pointer: coarse)').matches
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8
  const cores = navigator.hardwareConcurrency ?? 4
  const small = Math.min(window.innerWidth, window.innerHeight) < 600
  if (coarse || small) return 'low'
  if (mem <= 4 || cores <= 4) return 'medium'
  return 'high'
}

export function lowerTier(t: Tier): Tier {
  return t === 'high' ? 'medium' : 'low'
}
export function higherTier(t: Tier): Tier {
  return t === 'low' ? 'medium' : 'high'
}

export function hasWebGL2(): boolean {
  try {
    const c = document.createElement('canvas')
    const gl = c.getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  } catch {
    return false
  }
}

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}
