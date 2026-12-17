import { useEffect, useRef } from 'react'
import { useStore } from '../state/store'

/** A faint sumi brush trail that follows the pointer. Fine pointers only, never with reduced motion. */
export function BrushCursor() {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduced = useStore((s) => s.reduced)

  useEffect(() => {
    const cv = ref.current
    if (!cv || reduced || !window.matchMedia('(pointer: fine)').matches) return
    const ctx = cv.getContext('2d')!
    let w = 0
    let h = 0
    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 1.5)
      w = innerWidth
      h = innerHeight
      cv.width = w * dpr
      cv.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    const pts: { x: number; y: number; t: number }[] = []
    let tx = -100
    let ty = -100
    let x = -100
    let y = -100
    let raf = 0
    let lastMove = 0
    const move = (e: PointerEvent) => {
      lastMove = performance.now()
      if (!raf) {
        x = e.clientX
        y = e.clientY
        raf = requestAnimationFrame(loop)
      }
      tx = e.clientX
      ty = e.clientY
    }
    const style = () => {
      const light = document.documentElement.dataset.theme === 'sumi' || document.documentElement.dataset.theme === 'dawn'
      return light ? '40,24,32' : '255,236,214'
    }
    const loop = (now: number) => {
      if (now - lastMove > 850) {
        ctx.clearRect(0, 0, w, h)
        pts.length = 0
        raf = 0
        return
      }
      raf = requestAnimationFrame(loop)
      x += (tx - x) * 0.35
      y += (ty - y) * 0.35
      pts.push({ x, y, t: now })
      while (pts.length && now - pts[0].t > 520) pts.shift()
      ctx.clearRect(0, 0, w, h)
      const rgb = style()
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1]
        const b = pts[i]
        const age = (now - b.t) / 520
        ctx.strokeStyle = `rgba(${rgb},${0.32 * (1 - age)})`
        ctx.lineWidth = Math.max(0.5, 5 * (1 - age) * (i / pts.length + 0.3))
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
        ctx.stroke()
      }
    }
    addEventListener('pointermove', move, { passive: true })
    addEventListener('resize', resize)
    return () => {
      cancelAnimationFrame(raf)
      removeEventListener('pointermove', move)
      removeEventListener('resize', resize)
    }
  }, [reduced])

  return <canvas ref={ref} className="brush" aria-hidden="true" />
}
