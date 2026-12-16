import { useEffect, useState } from 'react'
import { useStore } from '../state/store'
import { audio } from '../lib/audio'
import { lenis } from '../lib/scroll'
import { profile } from '../data/profile'

/** An ensō (brush circle) that closes as the world loads. */
export function Loader() {
  const progress = useStore((s) => s.loadProgress)
  const ready = useStore((s) => s.sceneReady)
  const webgl = useStore((s) => s.webgl)
  const started = useStore((s) => s.started)
  const setStarted = useStore((s) => s.setStarted)
  const setSound = useStore((s) => s.setSound)
  const [gone, setGone] = useState(false)
  const [shown, setShown] = useState(0)

  const done = !webgl || ready
  const target = done ? 100 : Math.min(96, progress)
  useEffect(() => {
    let raf = 0
    const tick = () => {
      setShown((s) => {
        const n = s + (target - s) * 0.08
        return Math.abs(n - target) < 0.2 ? target : n
      })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target])

  useEffect(() => {
    if (started) {
      const t = setTimeout(() => setGone(true), 1600)
      return () => clearTimeout(t)
    }
  }, [started])

  const enter = (withSound: boolean) => {
    setSound(withSound)
    audio.setEnabled(withSound)
    if (withSound) audio.sfx('swish')
    lenis?.scrollTo(0, { immediate: true, force: true })
    window.scrollTo(0, 0)
    setStarted(true)
    lenis?.start()
  }

  if (gone) return null
  const len = 302
  return (
    <div className={`loader ${started ? 'is-leaving' : ''}`} role="dialog" aria-label="Loading" aria-live="polite">
      <div className="loader__inner">
        <svg className="enso" viewBox="0 0 120 120" aria-hidden="true">
          <circle className="enso__ghost" cx="60" cy="60" r="48" />
          <circle className="enso__stroke" cx="60" cy="60" r="48" strokeDasharray={len} strokeDashoffset={len - (len * Math.min(shown, 100)) / 100 * 0.93} transform="rotate(-100 60 60)" />
        </svg>
        <span className="loader__kanji" lang="ja" aria-hidden="true">
          {profile.initials}
        </span>
        <p className="loader__label">{done ? 'Ready' : `Lighting the lanterns ${Math.round(shown)}%`}</p>
        <div className={`loader__actions ${done ? 'is-on' : ''}`}>
          <button className="btn btn--primary" onClick={() => enter(true)} disabled={!done}>
            入る · Enter with sound
          </button>
          <button className="btn btn--ghost" onClick={() => enter(false)} disabled={!done}>
            Enter silently
          </button>
        </div>
        <p className="loader__hint">Best with headphones. Headset optional, samurai included.</p>
      </div>
    </div>
  )
}
