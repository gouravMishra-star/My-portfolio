import { useEffect, useRef, type CSSProperties } from 'react'
import { projects } from '../data/profile'
import { useStore } from '../state/store'
import { audio } from '../lib/audio'
import { lenis } from '../lib/scroll'
import { Hanko } from './bits'

/** Project details slide open like shoji doors. */
export function ShojiModal() {
  const idx = useStore((s) => s.project)
  const close = useStore((s) => s.openProject)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const p = idx === null ? null : projects[idx]

  useEffect(() => {
    if (idx === null) return
    lenis?.stop()
    closeBtn.current?.focus()
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        audio.sfx('slide')
        close(null)
      }
    }
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('keydown', key)
      lenis?.start()
    }
  }, [idx, close])

  if (!p) return null
  return (
    <div className="shoji" role="dialog" aria-modal="true" aria-label={p.title} style={{ '--hue': p.hue } as CSSProperties}>
      <div className="shoji__scrim" onClick={() => close(null)} />
      <div className="shoji__door shoji__door--l" aria-hidden="true" />
      <div className="shoji__door shoji__door--r" aria-hidden="true" />
      <article className="shoji__panel">
        <button ref={closeBtn} className="shoji__close" onClick={() => close(null)} aria-label="Close">
          ✕
        </button>
        <p className="eyebrow" lang="ja">
          {p.jp} · {p.year}
        </p>
        <h3>{p.title}</h3>
        <p className="shoji__blurb">{p.blurb}</p>
        <p>{p.description}</p>
        <ul className="tags">
          {p.tags.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <div className="shoji__links">
          <a className="btn btn--primary" href={p.href} target="_blank" rel="noreferrer">
            Visit project
          </a>
          {p.app && (
            <a className="btn btn--ghost" href={p.app} target="_blank" rel="noreferrer">
              Android app
            </a>
          )}
          {p.repo && (
            <a className="btn btn--ghost" href={p.repo} target="_blank" rel="noreferrer">
              Source
            </a>
          )}
        </div>
        <Hanko char={p.year.slice(2)} size={44} className="shoji__hanko" />
      </article>
    </div>
  )
}
