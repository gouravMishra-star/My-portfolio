import { lazy, Suspense, useEffect } from 'react'
import { useStore } from './state/store'
import { hasWebGL2 } from './lib/quality'
import { initScroll, ScrollTrigger } from './lib/scroll'
import { About, Contact, Hero, Projects, Skills } from './ui/Sections'
import { SvgDefs } from './ui/bits'
import { Loader } from './ui/Loader'
import { Nav } from './ui/Nav'
import { BrushCursor } from './ui/BrushCursor'
import { ShojiModal } from './ui/ShojiModal'
import { Fallback } from './ui/Fallback'

const Experience = lazy(() => import('./three/Experience').then((m) => ({ default: m.Experience })))

export default function App() {
  const webgl = useStore((s) => s.webgl)
  const theme = useStore((s) => s.theme)
  const started = useStore((s) => s.started)
  const setWebgl = useStore((s) => s.setWebgl)

  useEffect(() => {
    if (!hasWebGL2()) setWebgl(false)
  }, [setWebgl])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    document.documentElement.classList.add('js')
    const off = initScroll()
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
  }, [])

  return (
    <>
      <SvgDefs />
      {webgl ? (
        <Suspense fallback={null}>
          <Experience />
        </Suspense>
      ) : (
        <Fallback />
      )}
      <Nav />
      <main className={started ? 'is-started' : ''}>
        <Hero />
        <About />
        <Skills />
        <Projects />
        <Contact />
      </main>
      <ShojiModal />
      <BrushCursor />
      <Loader />
    </>
  )
}
