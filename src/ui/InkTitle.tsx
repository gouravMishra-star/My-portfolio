import { useEffect, useRef } from 'react'
import { useStore } from '../state/store'
import { loadFonts } from '../lib/fonts'

type P = { hx: number; hy: number; x: number; y: number; vx: number; vy: number; delay: number; r: number; a: number; red: boolean }

/**
 * The hero name is drawn from ink particles that drift in like petals, settle into the glyphs and
 * scatter away from the pointer. A real <h1> is kept (visually hidden) for accessibility and SEO.
 */
export function InkTitle({ text, size = 120, className = '' }: { text: string; size?: number; className?: string }) {
  const wrap = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const reduced = useStore((s) => s.lite || s.reduced)
  const theme = useStore((s) => s.theme)
  const colorRef = useRef('#f2e9d8')

  colorRef.current = theme === 'night' ? '#f2e9d8' : theme === 'dawn' ? '#2b1b24' : '#15151a'

  useEffect(() => {
    const el = wrap.current
    const cv = canvas.current
    if (!el || !cv || reduced) return
    const ctx = cv.getContext('2d')!
    let raf = 0
    let particles: P[] = []
    let W = 0
    let H = 0
    let dpr = 1
    let t0 = 0
    let mx = -999
    let my = -999
    let alive = true
    let colLast = ''
    let idleFrames = 0
    let lastH = 0

    const build = async () => {
      await loadFonts()
      await document.fonts?.load(`${size}px "Yuji Syuku"`, text).catch(() => undefined)
      if (!alive) return
      const rect = el.getBoundingClientRect()
      const narrow = rect.width < 600
      const coarse = window.matchMedia?.('(pointer: coarse)').matches
      dpr = Math.min(window.devicePixelRatio || 1, coarse || narrow ? 1.25 : 2)
      W = Math.max(1, rect.width)
      // fit the text to the available width
      const off = document.createElement('canvas')
      const octx = off.getContext('2d')!
      let fs = size
      const font = (s: number) => `${s}px "Yuji Syuku", "Shippori Mincho", serif`
      octx.font = font(fs)
      const wText = octx.measureText(text).width
      const fit = Math.max(8, W - 8)
      if (wText > fit) fs = Math.max(12, Math.floor((fs * fit) / wText))
      if (window.innerHeight < 480) fs = Math.min(fs, Math.max(34, Math.floor(window.innerHeight * 0.13)))
      H = Math.ceil(fs * 1.25)
      off.width = Math.ceil(W)
      off.height = H
      octx.font = font(fs)
      octx.textBaseline = 'alphabetic'
      octx.fillStyle = '#fff'
      octx.fillText(text, 2, fs * 0.98)
      const img = octx.getImageData(0, 0, off.width, off.height).data
      const step = Math.max(1, Math.round(fs / 70))
      particles = []
      for (let y = 0; y < off.height; y += step) {
        for (let x = 0; x < off.width; x += step) {
          if (img[(y * off.width + x) * 4 + 3] > 140) {
            const delay = (x / off.width) * 0.45 + Math.random() * 0.18
            particles.push({
              hx: x + (Math.random() - 0.5) * step * 0.6,
              hy: y + (Math.random() - 0.5) * step * 0.6,
              x: x + (Math.random() - 0.3) * 260,
              y: -60 - Math.random() * 220,
              vx: 0,
              vy: 0,
              delay,
              r: step * (0.62 + Math.random() * 0.4),
              a: 0.6 + Math.random() * 0.4,
              red: Math.random() < 0.035,
            })
          }
        }
      }
      cv.width = Math.ceil(W * dpr)
      cv.height = Math.ceil(H * dpr)
      cv.style.width = `${W}px`
      cv.style.height = `${H}px`
      el.style.height = `${H}px`
      lastH = window.innerHeight
      t0 = performance.now()
      idleFrames = 0
    }

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (!particles.length) return
      const t = (now - t0) / 1000
      if (idleFrames > 25 && colLast === colorRef.current) return // settled and untouched: stop burning GPU/CPU
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, W, H)
      const col = colLast = colorRef.current
      let moving = 0
      for (const p of particles) {
        const k = t - p.delay
        if (k > 0) {
          let ax = (p.hx - p.x) * 0.045
          let ay = (p.hy - p.y) * 0.045
          const dx = p.x - mx
          const dy = p.y - my
          const d2 = dx * dx + dy * dy
          if (d2 < 6400) {
            const f = (1 - d2 / 6400) * 2.2
            const d = Math.sqrt(d2) + 0.01
            ax += (dx / d) * f
            ay += (dy / d) * f - 0.1
          }
          p.vx = (p.vx + ax) * 0.84
          p.vy = (p.vy + ay) * 0.84
          p.x += p.vx
          p.y += p.vy
          if (Math.abs(p.vx) + Math.abs(p.vy) > 0.05) moving++
        } else {
          p.y += 0 // waiting above the glyphs
        }
        ctx.globalAlpha = k > 0 ? p.a : 0
        ctx.fillStyle = p.red ? '#e2412f' : col
        ctx.fillRect(p.x, p.y, p.r * 1.5, p.r * 1.5)
      }
      ctx.globalAlpha = 1
      idleFrames = moving === 0 && t > 3 ? idleFrames + 1 : 0
    }

    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      const r = cv.getBoundingClientRect()
      if (mx !== -999) idleFrames = 0
      mx = e.clientX - r.left
      my = e.clientY - r.top
      if (mx < -60 || my < -60 || mx > W + 60 || my > H + 60) mx = my = -999
      if (mx !== -999) idleFrames = 0
    }
    const leave = () => {
      if (mx === -999) return
      mx = my = -999
      idleFrames = 0
    }
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerleave', leave)
    window.addEventListener('scroll', leave, { passive: true })

    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect()
      if (Math.abs(r.width - W) > 8 || Math.abs(window.innerHeight - lastH) > 40) build()
    })
    build().then(() => {
      if (!alive) return
      raf = requestAnimationFrame(frame)
      ro.observe(el)
    })
    return () => {
      alive = false
      cancelAnimationFrame(raf)
      ro.disconnect()
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerleave', leave)
      window.removeEventListener('scroll', leave)
    }
  }, [text, size, reduced])

  return (
    <div ref={wrap} className={`ink-title ${className}`} key={String(reduced)}>
      <h1 className={reduced ? 'ink-title__text' : 'sr-only'}>{text}</h1>
      {!reduced && <canvas ref={canvas} aria-hidden="true" />}
    </div>
  )
}
