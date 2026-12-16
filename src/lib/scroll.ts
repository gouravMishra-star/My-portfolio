import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { CHAPTERS, chapterAt, world } from '../state/world'
import { useStore } from '../state/store'
import { audio } from './audio'

gsap.registerPlugin(ScrollTrigger)

export let lenis: Lenis | null = null

const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - window.innerHeight)

/** Reads where each chapter section actually sits in the document and stores it as progress fractions. */
export function measureChapters() {
  const max = maxScroll()
  const els = CHAPTERS.map((c) => document.querySelector<HTMLElement>(`[data-chapter="${c.id}"]`))
  const starts = els.map((el) => (el ? (el.getBoundingClientRect().top + window.scrollY) / max : 0))
  starts[0] = 0
  starts.push(1)
  // keep monotonic
  for (let i = 1; i < starts.length; i++) starts[i] = Math.max(starts[i], starts[i - 1] + 0.001)
  starts[starts.length - 1] = 1
  world.starts = starts
}

let lastChapter = -1
function onScroll() {
  const max = maxScroll()
  const y = lenis ? lenis.scroll : window.scrollY
  world.progress = Math.min(1, Math.max(0, y / max))
  const vel = (lenis?.velocity ?? 0) * 60 / max
  world.velocity = vel
  const { i } = chapterAt(world.progress)
  if (i !== lastChapter) {
    lastChapter = i
    useStore.getState().setChapter(i)
    audio.setChapter(CHAPTERS[i].id)
  }
}

export function initScroll() {
  const reduced = useStore.getState().reduced
  lenis = new Lenis({
    lerp: reduced ? 1 : 0.05,
    smoothWheel: !reduced,
    syncTouch: false,
    wheelMultiplier: 0.5,
    touchMultiplier: 1.1,
  })
  lenis.on('scroll', () => {
    ScrollTrigger.update()
    onScroll()
  })
  const tick = (t: number) => lenis?.raf(t * 1000)
  gsap.ticker.add(tick)
  gsap.ticker.lagSmoothing(0)
  lenis.stop() // locked behind the loader until "Enter"

  const remeasure = () => {
    measureChapters()
    onScroll()
    ScrollTrigger.refresh()
  }
  window.addEventListener('resize', remeasure)
  document.fonts?.ready.then(remeasure)
  const ro = new ResizeObserver(() => {
    measureChapters()
    onScroll()
  })
  ro.observe(document.body)
  remeasure()

  return () => {
    window.removeEventListener('resize', remeasure)
    ro.disconnect()
    gsap.ticker.remove(tick)
    lenis?.destroy()
    lenis = null
  }
}

/** Phones and tablets should land on a chapter quickly; desktop keeps the long walk. */
function jumpDuration(desktop: number) {
  const quick = window.matchMedia('(max-width: 900px), (pointer: coarse)').matches
  return quick ? 1.1 : desktop
}

export function scrollToChapter(i: number) {
  const max = maxScroll()
  const y = world.starts[i] * max
  if (lenis) lenis.scrollTo(y, { duration: jumpDuration(3.4), easing: (t) => 1 - Math.pow(1 - t, 4) })
  else window.scrollTo({ top: y, behavior: 'smooth' })
}

export function scrollToTop() {
  if (lenis) lenis.scrollTo(0, { duration: jumpDuration(3), easing: (t) => 1 - Math.pow(1 - t, 4) })
  else window.scrollTo({ top: 0, behavior: 'smooth' })
}

export { gsap, ScrollTrigger }
