import type { CSSProperties, ReactNode } from 'react'
import { CHAPTERS } from '../state/chapters'

/** Red vermilion seal with a slightly rough edge. */
export function Hanko({ char, size = 56, className = '', title }: { char: string; size?: number; className?: string; title?: string }) {
  return (
    <span className={`hanko ${className}`} style={{ '--s': `${size}px` } as CSSProperties} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <span>{char}</span>
    </span>
  )
}

/** A golden crack drawn with stroke animation, repaired the Japanese way. */
export function Kintsugi({ flip = false, className = '' }: { flip?: boolean; className?: string }) {
  return (
    <svg className={`kintsugi ${className}`} viewBox="0 0 600 26" preserveAspectRatio="none" aria-hidden="true" style={flip ? { transform: 'scaleX(-1)' } : undefined} data-reveal>
      <path d="M0 14 L70 10 L110 17 L168 8 L214 15 L262 12 L300 19 L352 9 L404 16 L452 11 L506 17 L560 10 L600 14" pathLength={1} />
      <path className="k2" d="M168 8 L182 21 L204 18 M404 16 L414 4 L436 7 M262 12 L270 3" pathLength={1} />
    </svg>
  )
}

export function ChapterHeading({ index, title, sub, align = 'left' }: { index: number; title: string; sub?: string; align?: 'left' | 'right' | 'center' }) {
  const c = CHAPTERS[index]
  return (
    <header className={`chapter-heading ${align}`} data-reveal>
      <span className="chapter-heading__kanji" aria-hidden="true">
        {c.kanji}
      </span>
      <div>
        <p className="eyebrow">
          {c.jp} · {c.label}
        </p>
        <h2>{title}</h2>
        {sub && <p className="chapter-heading__sub">{sub}</p>}
      </div>
    </header>
  )
}

export function Card({ children, className = '', ...rest }: { children: ReactNode; className?: string } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`washi ${className}`} data-reveal {...rest}>
      {children}
    </div>
  )
}

/** Global SVG filter used by hanko and ink strokes to roughen edges. */
export function SvgDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <defs>
        <filter id="rough" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="3" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="3.2" />
        </filter>
      </defs>
    </svg>
  )
}
