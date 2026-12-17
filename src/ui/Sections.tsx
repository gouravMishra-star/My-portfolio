import { useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { experience, profile, projects, skills } from '../data/profile'
import { useStore } from '../state/store'
import { audio } from '../lib/audio'
import { scrollToChapter } from '../lib/scroll'
import { Card, ChapterHeading, Hanko, Kintsugi } from './bits'
import { InkTitle } from './InkTitle'
import { Footer } from './Footer'

export function Hero() {
  const interactive = useStore((s) => s.sceneReady && s.webgl && !s.lite)
  return (
    <section className="chapter hero" data-chapter="gate" id="gate">
      <div className="hero__inner">
        <p className="eyebrow hero__kicker">
          <span>壱</span> 門 · {profile.role}
        </p>
        <InkTitle text={profile.name} size={132} />
        <p className="hero__jp" lang="ja">
          {profile.nameJp}
        </p>
        <p className="hero__tagline">{profile.tagline}</p>
        <div className="hero__cta">
          <button className="btn btn--primary" onClick={() => scrollToChapter(3)}>
            View projects
            <span aria-hidden="true">↓</span>
          </button>
          <button className="btn btn--ghost" onClick={() => scrollToChapter(4)}>
            Contact me
          </button>
        </div>
        {interactive && <p className="scene-hint">Tap the scenery to stir the petals</p>}
      </div>
      <p className="hero__vertical" lang="ja" aria-hidden="true">
        一夜、一道。
      </p>
      <Hanko char={profile.initials} size={64} className="hero__hanko" title={`${profile.name} seal`} />
      <div className="scroll-cue" aria-hidden="true">
        <span>scroll</span>
        <i />
      </div>
    </section>
  )
}

export function About() {
  return (
    <section className="chapter about" data-chapter="path" id="path">
      <div className="col col--right">
        <ChapterHeading index={1} title="The path begins" sub="Cherry blossoms on a moonlit road" />
        <Card className="about__card">
          {profile.about.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          <Kintsugi />
          <dl className="facts">
            {profile.facts.map((f) => (
              <div key={f.en}>
                <dt lang="ja">{f.k}</dt>
                <dd>
                  {f.v}
                  <span className="facts__en">{f.en}</span>
                </dd>
              </div>
            ))}
          </dl>
          {profile.resume && (
            <a className="btn btn--ghost" href={profile.resume} target="_blank" rel="noreferrer">
              Download résumé
            </a>
          )}
          <Hanko char={profile.initials} size={46} className="card__hanko" />
        </Card>
        <Card className="posts">
          <p className="eyebrow">職 · Experience</p>
          <ol className="posts__list">
            {experience.map((job) => (
              <li key={job.company} className="posts__item">
                <div className="posts__head">
                  <strong>{job.company}</strong>
                  <span className="posts__period">{job.period}</span>
                </div>
                <p className="posts__role">
                  {job.role} · {job.location}
                </p>
                <ul className="posts__points">
                  {job.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </section>
  )
}

export function Skills() {
  return (
    <section className="chapter skills" data-chapter="dojo" id="dojo">
      <div className="col col--left">
        <ChapterHeading index={2} title="Training in the bamboo grove" sub="What I practise every day" />
        <Card className="skills__card">
          <ul className="bamboo-list">
            {skills.map((s) => (
              <li key={s.name} style={{ '--lvl': s.level } as CSSProperties} data-reveal>
                <span className="bamboo-list__kanji" lang="ja" aria-hidden="true">
                  {s.kanji}
                </span>
                <div className="bamboo-list__body">
                  <div className="bamboo-list__head">
                    <strong>{s.name}</strong>
                    <span>{Math.round(s.level * 100)}</span>
                  </div>
                  <div className="bamboo" role="img" aria-label={`${s.name}, ${Math.round(s.level * 100)} out of 100`}>
                    <i />
                  </div>
                  <p>{s.note}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </section>
  )
}

export function Projects() {
  const open = useStore((s) => s.openProject)
  return (
    <section className="chapter projects" data-chapter="shrine" id="shrine">
      <div className="col col--wide">
        <ChapterHeading index={3} title="Selected projects" sub="Open an ema plaque to explore a project" align="center" />
        <ul className="ema-grid">
          {projects.map((p, i) => (
            <li key={p.title} data-reveal style={{ '--hue': p.hue, '--i': i } as CSSProperties}>
              <button
                className="ema"
                onClick={() => {
                  audio.sfx('slide')
                  open(i)
                }}
                aria-haspopup="dialog"
              >
                <span className="ema__cord" aria-hidden="true" />
                <span className="ema__roof" aria-hidden="true" />
                <span className="ema__board">
                  <span className="ema__jp" lang="ja">
                    {p.jp}
                  </span>
                  <strong>{p.title}</strong>
                  <span className="ema__blurb">{p.blurb}</span>
                  <span className="ema__meta">
                    <Hanko char={p.year.slice(2)} size={30} />
                    <span>{p.tags.join(' · ')}</span>
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

type Sending = 'idle' | 'folding' | 'flying' | 'done' | 'failed'

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

async function deliver(fd: FormData, endpoint: string | undefined): Promise<boolean> {
  if (endpoint) {
    try {
      const res = await fetch(endpoint, { signal: AbortSignal.timeout(15000), method: 'POST', body: fd, headers: { Accept: 'application/json' } })
      return res.ok
    } catch {
      return false
    }
  }
  if (!profile.email) return false
  const subject = encodeURIComponent(`Hello from ${fd.get('name')}`)
  const body = encodeURIComponent(`${fd.get('message')}\n\n— ${fd.get('name')} (${fd.get('email')})`)
  window.location.href = `mailto:${profile.email}?subject=${subject}&body=${body}`
  return true
}

export function Contact() {
  const [state, setState] = useState<Sending>('idle')
  const form = useRef<HTMLFormElement>(null)
  const attempt = useRef(0)
  const endpoint = import.meta.env.VITE_FORM_ENDPOINT as string | undefined

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const formEl = form.current
    if (!formEl || state !== 'idle') return
    const id = ++attempt.current
    const still = () => attempt.current === id
    const fd = new FormData(formEl)
    const message = formEl.querySelector('textarea')!
    if (!message.value.trim()) {
      message.setCustomValidity('Please enter a message.')
      message.reportValidity()
      return
    }
    audio.sfx('swish')
    setState('folding')
    if (endpoint && !useStore.getState().lite) await wait(650)
    if (!still()) return
    setState('flying')
    const ok = await deliver(fd, endpoint)
    if (!still()) return
    if (ok) {
      setState('done')
      if (endpoint) formEl.reset()
      await wait(4700)
    } else {
      setState('failed')
      await wait(4000)
    }
    if (still()) setState('idle')
  }

  return (
    <section className="chapter dawn" data-chapter="dawn" id="dawn">
      <div className="col col--center">
        <ChapterHeading index={4} title="The sun rises" sub="Send a paper crane, and I will write back" align="center" />
        <Card className="contact__card">
          {!endpoint && !profile.email ? (
            <a className="btn btn--primary" href={profile.socials[1].href} target="_blank" rel="noreferrer">Connect on LinkedIn ↗</a>
          ) : <form ref={form} onSubmit={onSubmit} className={`contact is-${state}`}>
            <fieldset disabled={state === 'folding' || state === 'flying'}>
              <label>
                <span>Name</span>
                <input name="name" required pattern={String.raw`.*\S.*`} autoComplete="name" placeholder="Your name" />
              </label>
              <label>
                <span>Email</span>
                <input name="email" type="email" required autoComplete="email" placeholder="you@example.com" />
              </label>
              <label className="full">
                <span>Message</span>
                <textarea onInput={(e) => e.currentTarget.setCustomValidity('')} name="message" required rows={4} placeholder="Tell me about the project, the idea, or just say hello." />
              </label>
            </fieldset>
            <div className="contact__send full">
              <button className="btn btn--primary" type="submit" aria-live="polite" disabled={state !== 'idle'}>
                {state === 'idle' ? (endpoint ? 'Send message' : 'Open email app') : state === 'done' ? (endpoint ? 'Sent. Thank you' : 'Send in your email app') : state === 'failed' ? 'Could not send' : state === 'flying' ? 'Sending…' : 'Folding…'}
              </button>
              <Crane state={state} />
              {profile.email && (
                <a className="contact__mail" href={`mailto:${profile.email}`}>
                  {profile.email}
                </a>
              )}
              {state === 'failed' && (
                <p className="contact__error" role="alert">
                  Delivery unconfirmed. Try again or <a href={profile.socials[1].href} target="_blank" rel="noreferrer">contact me on LinkedIn</a>.
                </p>
              )}
            </div>
          </form>}
          <Kintsugi flip />
        </Card>
      </div>
      <Footer />
    </section>
  )
}

function Crane({ state }: { state: Sending }) {
  return (
    <svg className={`crane is-${state}`} viewBox="0 0 120 80" aria-hidden="true">
      <g className="crane__paper">
        <rect x="46" y="22" width="36" height="36" rx="2" />
      </g>
      <g className="crane__bird">
        <path className="w1" d="M60 44 L18 18 L52 40 Z" />
        <path className="w2" d="M60 44 L98 14 L70 42 Z" />
        <path className="b" d="M44 46 L60 40 L82 46 L60 56 Z" />
        <path className="n" d="M82 46 L104 30 L98 34 L84 48 Z" />
        <path className="t" d="M44 46 L22 58 L48 50 Z" />
      </g>
    </svg>
  )
}
