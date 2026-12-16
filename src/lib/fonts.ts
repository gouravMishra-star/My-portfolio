// Japanese webfont CSS is large (dozens of unicode-range slices), so it loads after first paint.
let promise: Promise<void> | null = null

export function loadFonts() {
  promise ??= import('../styles/fonts.css')
    .then(() => document.fonts?.load('48px "Yuji Syuku"', '桜夜暁'))
    .then(() => document.fonts?.load('16px "Shippori Mincho"', 'Aあ'))
    .then(() => undefined)
    .catch(() => undefined)
  return promise
}
