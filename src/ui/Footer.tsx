import { useEffect, useMemo, useRef } from 'react'
import { profile } from '../data/profile'
import { CHAPTERS } from '../state/world'
import { useStore } from '../state/store'
import { fbm2, mulberry32 } from '../lib/rng'
import { gsap, ScrollTrigger, scrollToChapter, scrollToTop } from '../lib/scroll'
import { Hanko } from './bits'

const W = 1600

function ridge(seed: number, base: number, amp: number, freq: number, rough = 0.0) {
  const pts: string[] = []
  const n = 80
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * W
    const y = base - (fbm2(i * freq + seed * 13.7, seed * 3.1, 4) - 0.35) * amp - rough * Math.sin(i * 1.9 + seed)
    pts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`)
  }
  return `${pts.join(' ')} L${W} 400 L0 400 Z`
}

function pine(x: number, y: number, s: number) {
  const t = (i: number) => `${x - (28 - i * 7) * s} ${y - i * 22 * s} ${x} ${y - (i * 22 + 34) * s} ${x + (28 - i * 7) * s} ${y - i * 22 * s}`
  return `M${x - 3 * s} ${y + 14 * s} L${x - 3 * s} ${y} L${t(0)} L${x - 3 * s} ${y} M${x - 22 * s} ${y - 16 * s} L${t(1)} L${x + 22 * s} ${y - 16 * s} M${x - 16 * s} ${y - 36 * s} L${t(2)}  L${x + 16 * s} ${y - 36 * s} L${x + 3 * s} ${y + 14 * s} Z`
}

function pagoda(x: number, y: number, s: number) {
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

function torii(x: number, y: number, s: number) {
  return `M${x - 34 * s} ${y} v${-60 * s} h${5 * s} v${60 * s} Z M${x + 29 * s} ${y} v${-60 * s} h${5 * s} v${60 * s} Z M${x - 44 * s} ${y - 62 * s} Q${x} ${y - 52 * s} ${x + 44 * s} ${y - 62 * s} L${x + 46 * s} ${y - 70 * s} Q${x} ${y - 60 * s} ${x - 46 * s} ${y - 70 * s} Z M${x - 36 * s} ${y - 46 * s} h${72 * s} v${5 * s} h${-72 * s} Z`
}

export function Footer() {
  const root = useRef<HTMLElement>(null)
  const layers = useRef<(SVGGElement | null)[]>([])
  const water = useRef<HTMLCanvasElement>(null)
  const theme = useStore((s) => s.theme)

  const art = useMemo(() => {
    const r = mulberry32(9)
    const pines = (n: number, y0: number, s0: number) =>
      Array.from({ length: n }, () => pine(40 + r() * (W - 80), y0 + r() * 10, s0 * (0.7 + r() * 0.7))).join(' ')
    return {
      far: ridge(1, 250, 150, 0.09),
      mid: ridge(4, 290, 110, 0.12, 2),
      near: ridge(7, 330, 70, 0.16, 3),
      front: ridge(11, 372, 40, 0.2, 2),
      pagoda: pagoda(1090, 238, 0.95),
      torii: torii(430, 308, 0.85),
      pines1: pines(11, 300, 0.7),
      pines2: pines(16, 346, 0.95),
    }
  }, [])

  // parallax: each layer drifts up into place while the footer scrolls into view
  useEffect(() => {
    const el = root.current
    if (!el || useStore.getState().reduced) return
    const ctx = gsap.context(() => {
      layers.current.forEach((g, i) => {
        if (!g) return
        gsap.fromTo(
          g,
          { y: 36 + i * 34 },
          { y: 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom bottom', scrub: true } },
        )
      })
    }, el)
    return () => ctx.revert()
  }, [])

  // ink-water band
  useEffect(() => {
    const cv = water.current
    if (!cv) return
    const ctx = cv.getContext('2d')!
    const ripples: { x: number; y: number; t: number }[] = []
    let raf = 0
    let visible = false
    let w = 0
    let h = 0
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      w = cv.clientWidth
      h = cv.clientHeight
      cv.width = w * dpr
      cv.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    const css = () => getComputedStyle(document.documentElement)
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw)
      if (!visible) return
      const t = now / 1000
      const cs = css()
      const a = cs.getPropertyValue('--water-1').trim()
      const b = cs.getPropertyValue('--water-2').trim()
      const g = ctx.createLinearGradient(0, 0, 0, h)
      g.addColorStop(0, a)
      g.addColorStop(1, b)
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)
      // sun/moon column
      const cx = w * 0.62
      const col = ctx.createLinearGradient(0, 0, 0, h)
      col.addColorStop(0, 'rgba(255,200,150,0.35)')
      col.addColorStop(1, 'rgba(255,200,150,0)')
      ctx.fillStyle = col
      ctx.beginPath()
      ctx.ellipse(cx, 0, w * 0.06, h * 1.1, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.lineWidth = 1
      for (let i = 0; i < 26; i++) {
        const y = (i / 26) * h + 4
        const amp = 1 + (i / 26) * 5
        const o = 0.05 + (i / 26) * 0.1
        ctx.strokeStyle = `rgba(255,236,220,${o})`
        ctx.beginPath()
        for (let x = 0; x <= w; x += 12) {
          const yy = y + Math.sin(x * 0.02 + t * (0.8 + i * 0.03) + i) * amp
          x === 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy)
        }
        ctx.stroke()
      }
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i]
        const age = t - r.t
        if (age > 3) {
          ripples.splice(i, 1)
          continue
        }
        ctx.strokeStyle = `rgba(255,240,225,${0.5 * (1 - age / 3)})`
        ctx.lineWidth = 1.2
        for (let k = 0; k < 3; k++) {
          const rr = age * 60 - k * 12
          if (rr <= 0) continue
          ctx.beginPath()
          ctx.ellipse(r.x, r.y, rr * 1.6, rr * 0.45, 0, 0, Math.PI * 2)
          ctx.stroke()
        }
      }
    }
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0 })
    io.observe(cv)
    const press = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect()
      if (e.clientY < r.top || e.clientY > r.bottom) return
      ripples.push({ x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() / 1000 })
    }
    let lastMove = 0
    const move = (e: PointerEvent) => {
      const now = performance.now()
      if (now - lastMove < 140) return
      lastMove = now
      press(e)
    }
    window.addEventListener('pointerdown', press)
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('resize', resize)
    resize()
    raf = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      window.removeEventListener('pointerdown', press)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('resize', resize)
    }
  }, [])

  useEffect(() => {
    ScrollTrigger.refresh()
  }, [theme])

  const L = (i: number) => (el: SVGGElement | null) => {
    layers.current[i] = el
  }
  const year = new Date().getFullYear()

  return (
    <footer ref={root} className="footer" data-no-gust>
      <div className="footer__scene" aria-hidden="true">
        <div className="footer__sun" />
        <svg viewBox={`0 0 ${W} 400`} preserveAspectRatio="xMidYMax slice">
          <g ref={L(0)} fill="var(--sil-1)">
            <path d={art.far} />
          </g>
          <g ref={L(1)} fill="var(--sil-2)">
            <path d={art.mid} />
            <path d={art.pagoda} />
            <path d={art.pines1} opacity="0.9" />
          </g>
          <g ref={L(2)} fill="var(--sil-3)">
            <path d={art.near} />
            <path d={art.torii} />
          </g>
          <g ref={L(3)} fill="var(--sil-4)">
            <path d={art.front} />
            <path d={art.pines2} />
          </g>
        </svg>
      </div>

      <div className="footer__water" aria-hidden="true">
        <canvas ref={water} />
        <Koi className="koi koi--a" hue="#ff7a3c" />
        <Koi className="koi koi--b" hue="#f4efe6" spot="#e2412f" />
        <Koi className="koi koi--c" hue="#ffb24a" />
      </div>

      <div className="footer__content">
        <div className="footer__brand">
          <Hanko char={profile.initials} size={52} />
          <p lang="ja" className="footer__jp">
            また、明日。
          </p>
          <p className="footer__small">The road continues. Come back at dawn.</p>
        </div>
        <nav className="footer__nav" aria-label="Chapters">
          <h3>Chapters</h3>
          <ul>
            {CHAPTERS.map((c, i) => (
              <li key={c.id}>
                <button onClick={() => scrollToChapter(i)}>
                  <span lang="ja" aria-hidden="true">{c.kanji}</span> {c.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <nav className="footer__nav" aria-label="Elsewhere">
          <h3>Elsewhere</h3>
          <ul>
            {profile.socials.map((s) => (
              <li key={s.label}>
                <a href={s.href} target="_blank" rel="noreferrer">
                  <span lang="ja">{s.kanji}</span> {s.label}
                </a>
              </li>
            ))}
            {profile.email && (
              <li>
                <a href={`mailto:${profile.email}`}>
                  <span lang="ja">文</span> Email
                </a>
              </li>
            )}
          </ul>
        </nav>
        <div className="footer__top">
          <button className="btn btn--ghost" onClick={scrollToTop}>
            Back to the gate ↑
          </button>
        </div>
        <p className="footer__legal">
          © {year} {profile.name}. Built with Three.js &amp; React Three Fiber. Samurai model by Grab3D (CC0). Footer inspired by Shin-Portfolio (MIT).
        </p>
      </div>
    </footer>
  )
}

function Koi({ className, hue, spot }: { className: string; hue: string; spot?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 40" aria-hidden="true">
      <g className="koi__tail">
        <path d="M30 20 C16 8 6 6 0 2 C6 12 6 28 0 38 C6 34 16 32 30 20 Z" fill={hue} opacity="0.9" />
      </g>
      <path d="M22 20 C34 4 78 2 108 18 C112 19 112 21 108 22 C78 38 34 36 22 20 Z" fill={hue} />
      {spot && <ellipse cx="62" cy="14" rx="14" ry="6" fill={spot} />}
      {spot && <ellipse cx="86" cy="22" rx="8" ry="4" fill={spot} />}
      <path className="koi__fin" d="M64 8 C56 -2 48 0 44 4 C52 6 58 8 64 8 Z M64 32 C56 42 48 40 44 36 C52 34 58 32 64 32 Z" fill={hue} opacity="0.8" />
      <circle cx="102" cy="16" r="1.6" fill="#1a1020" />
    </svg>
  )
}
