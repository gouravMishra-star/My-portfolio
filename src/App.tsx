import { Component, type ReactNode, lazy, Suspense, useEffect } from 'react'
import { useStore } from './state/store'
import { hasWebGL2 } from './lib/quality'
import { initScroll, ScrollTrigger } from './lib/scroll'
import { About, Contact, Hero, Projects, Skills } from './ui/Sections'
import { SvgDefs } from './ui/bits'
import { Nav } from './ui/Nav'
import { BrushCursor } from './ui/BrushCursor'
import { ShojiModal } from './ui/ShojiModal'
import { Fallback } from './ui/Fallback'

class SceneBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { useStore.getState().setWebgl(false) }
  render() { return this.state.failed ? null : this.props.children }
}

const Experience = lazy(() => import('./three/Experience').then((m) => ({ default: m.Experience })))

export default function App() {
  const webgl = useStore((s) => s.webgl)
  const theme = useStore((s) => s.theme)
  const lite = useStore((s) => s.lite)
  const ready = useStore((s) => s.sceneReady)
  const setWebgl = useStore((s) => s.setWebgl)

  useEffect(() => {
    setWebgl(hasWebGL2())
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const change = () => useStore.setState({ reduced: motion.matches, lite: motion.matches, sceneReady: false })
    motion.addEventListener('change', change)
    return () => motion.removeEventListener('change', change)
  }, [setWebgl])

  useEffect(() => {
    document.documentElement.dataset.lite = String(lite)
    document.documentElement.dataset.theme = theme
  }, [theme, lite])

  useEffect(() => {
    document.documentElement.classList.add('js')
    const off = initScroll()
    if (lite) return off
    // staggered reveals as elements enter the viewport
    const batch = ScrollTrigger.batch('[data-reveal]', {
      start: 'top 88%',
      once: true,
      onEnter: (els) => els.forEach((el, i) => setTimeout(() => el.classList.add('is-in'), i * 110)),
    })
    return () => {
      batch.forEach((t) => t.kill())
      off()
    }
  }, [lite])

  return (
    <>
      <SvgDefs />
      {(!ready || !webgl || lite) && <Fallback />}
      {webgl && !lite && (
        <SceneBoundary>
          <Suspense fallback={null}>
            <Experience />
          </Suspense>
        </SceneBoundary>
      )}
      <Nav />
      <main>
        <Hero />
        <About />
        <Skills />
        <Projects />
        <Contact />
      </main>
      <ShojiModal />
      {!lite && <BrushCursor />}
    </>
  )
}
