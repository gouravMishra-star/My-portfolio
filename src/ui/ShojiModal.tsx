import { useEffect, useRef, type CSSProperties } from 'react'
import { projects } from '../data/profile'
import { useStore } from '../state/store'
import { audio } from '../lib/audio'
import { lenis } from '../lib/scroll'
import { Hanko } from './bits'

/** Project details slide open like shoji doors. */
export function ShojiModal() {
  const idx = useStore((s) => s.project)
  const open = useStore((s) => s.openProject)
  const dialog = useRef<HTMLDialogElement>(null)
  const visible = idx !== null
  const p = idx === null ? null : projects[idx]

  useEffect(() => {
    const el = dialog.current
    if (!visible || !el) return
    const previous = document.activeElement
    lenis?.stop()
    el.showModal()
    return () => {
      el.close()
      lenis?.start()
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true })
    }
  }, [visible])

  if (!p || idx === null) return null
  const browse = (step: number) => {
    audio.sfx('swish')
    open((idx + step + projects.length) % projects.length)
    dialog.current?.querySelector('article')?.scrollTo(0, 0)
  }
  return (
    <dialog ref={dialog} className="shoji" aria-label={p.title} data-lenis-prevent
      onCancel={() => open(null)}
      onKeyDown={(event) => {
        if (event.key === 'ArrowRight') browse(1)
        if (event.key === 'ArrowLeft') browse(-1)
      }}
      style={{ '--hue': p.hue } as CSSProperties}>
      <div className="shoji__scrim" onClick={() => open(null)} />
      <div className="shoji__door shoji__door--l" aria-hidden="true" />
      <div className="shoji__door shoji__door--r" aria-hidden="true" />
      <article className="shoji__panel">
        <div className="pager">
          <button onClick={() => browse(-1)} aria-label="Previous project">←</button>
          <span aria-live="polite">{idx + 1} / {projects.length}<span className="sr-only"> {p.title}</span></span>
          <button onClick={() => browse(1)} aria-label="Next project">→</button>
        </div>
        <button className="shoji__close" onClick={() => open(null)} aria-label="Close">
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
    </dialog>
  )
}
