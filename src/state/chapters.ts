export const CHAPTERS = [
  { id: 'gate', kanji: '壱', jp: '門', en: 'Gate', label: 'Home' },
  { id: 'path', kanji: '弐', jp: '道', en: 'Path', label: 'About' },
  { id: 'dojo', kanji: '参', jp: '技', en: 'Dojo', label: 'Skills' },
  { id: 'shrine', kanji: '肆', jp: '作', en: 'Shrine', label: 'Work' },
  { id: 'dawn', kanji: '伍', jp: '暁', en: 'Dawn', label: 'Contact' },
] as const

export const scrollState = {
  /** raw scroll progress 0..1 */
  progress: 0,
  /** scroll velocity in progress/s (signed) */
  velocity: 0,
  /** chapter boundaries as progress fractions, length = CHAPTERS.length + 1 */
  starts: [0, 0.18, 0.4, 0.6, 0.8, 1] as number[],
}

export function chapterAt(p: number) {
  const s = scrollState.starts
  let i = 0
  for (let k = 0; k < CHAPTERS.length; k++) if (p >= s[k]) i = k
  const a = s[i]
  const b = s[i + 1]
  return { i, t: b > a ? Math.min(1, Math.max(0, (p - a) / (b - a))) : 0 }
}
