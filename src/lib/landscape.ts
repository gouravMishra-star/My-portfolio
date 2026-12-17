import { fbm2 } from './rng'

export const W = 1600

export function ridge(seed: number, base: number, amp: number, freq: number, rough = 0.0) {
  const pts: string[] = []
  const n = 80
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * W
    const y = base - (fbm2(i * freq + seed * 13.7, seed * 3.1, 4) - 0.35) * amp - rough * Math.sin(i * 1.9 + seed)
    pts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`)
  }
  return `${pts.join(' ')} L${W} 400 L0 400 Z`
}

export function pine(x: number, y: number, s: number) {
  const t = (i: number) => `${x - (28 - i * 7) * s} ${y - i * 22 * s} ${x} ${y - (i * 22 + 34) * s} ${x + (28 - i * 7) * s} ${y - i * 22 * s}`
  return `M${x - 3 * s} ${y + 14 * s} L${x - 3 * s} ${y} L${t(0)} L${x - 3 * s} ${y} M${x - 22 * s} ${y - 16 * s} L${t(1)} L${x + 22 * s} ${y - 16 * s} M${x - 16 * s} ${y - 36 * s} L${t(2)}  L${x + 16 * s} ${y - 36 * s} L${x + 3 * s} ${y + 14 * s} Z`
}

export function pagoda(x: number, y: number, s: number) {
  let d = `M${x - 18 * s} ${y} h${36 * s} v${-22 * s} h${-36 * s} Z `
  let cy = y - 22 * s
  for (let i = 0; i < 5; i++) {
    const w = (44 - i * 6) * s
    d += `M${x - w} ${cy} Q${x} ${cy - 6 * s} ${x + w} ${cy} L${x + w * 0.7} ${cy - 4 * s} L${x - w * 0.7} ${cy - 4 * s} Z `
    d += `M${x - w * 0.5} ${cy - 4 * s} h${w} v${-14 * s} h${-w} Z `
    cy -= 18 * s
  }
  d += `M${x - 1.5 * s} ${cy} h${3 * s} v${-26 * s} h${-3 * s} Z`
  return d
}

export function torii(x: number, y: number, s: number) {
  return `M${x - 34 * s} ${y} v${-60 * s} h${5 * s} v${60 * s} Z M${x + 29 * s} ${y} v${-60 * s} h${5 * s} v${60 * s} Z M${x - 44 * s} ${y - 62 * s} Q${x} ${y - 52 * s} ${x + 44 * s} ${y - 62 * s} L${x + 46 * s} ${y - 70 * s} Q${x} ${y - 60 * s} ${x - 46 * s} ${y - 70 * s} Z M${x - 36 * s} ${y - 46 * s} h${72 * s} v${5 * s} h${-72 * s} Z`
}
