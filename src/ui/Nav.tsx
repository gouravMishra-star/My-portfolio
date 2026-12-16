import { CHAPTERS } from '../state/world'
import { useStore, type Theme } from '../state/store'
import { audio } from '../lib/audio'
import { scrollToChapter } from '../lib/scroll'
import { profile } from '../data/profile'
import { Hanko } from './bits'

const THEMES: { id: Theme; kanji: string; label: string; short: string }[] = [
  { id: 'night', kanji: '夜', label: 'Night theme', short: 'Night' },
  { id: 'dawn', kanji: '暁', label: 'Dawn theme', short: 'Dawn' },
  { id: 'sumi', kanji: '墨', label: 'Ink (sumi-e) theme', short: 'Ink' },
]

export function Nav() {
  const chapter = useStore((s) => s.chapter)
  const theme = useStore((s) => s.theme)
  const setTheme = useStore((s) => s.setTheme)
  const sound = useStore((s) => s.sound)
  const setSound = useStore((s) => s.setSound)
  const started = useStore((s) => s.started)

  return (
    <header className={`nav ${started ? 'is-on' : ''}`}>
      <button className="nav__brand" onClick={() => scrollToChapter(0)} aria-label="Back to the gate">
        <Hanko char={profile.initials} size={34} />
        <span className="nav__name">{profile.name}</span>
      </button>

      <nav className="nav__chapters" aria-label="Chapters">
        {CHAPTERS.map((c, i) => (
          <button
            key={c.id}
            className={i === chapter ? 'is-active' : ''}
            aria-current={i === chapter ? 'true' : undefined}
            onClick={() => {
              audio.sfx('swish')
              scrollToChapter(i)
            }}
          >
            <span className="nav__kanji" lang="ja" aria-hidden="true">
              {c.kanji}
            </span>
            <b>{c.label}</b>
          </button>
        ))}
      </nav>

      <div className="nav__tools">
        <div className="theme" role="radiogroup" aria-label="Theme">
          {THEMES.map((t) => (
            <button key={t.id} role="radio" aria-checked={theme === t.id} className={theme === t.id ? 'is-active' : ''} title={t.label} aria-label={t.label} onClick={() => setTheme(t.id)}>
              <span className="theme__kanji" lang="ja" aria-hidden="true">
                {t.kanji}
              </span>
              <b>{t.short}</b>
            </button>
          ))}
        </div>
        <button
          className={`sound ${sound ? 'is-on' : ''}`}
          aria-pressed={sound}
          aria-label={sound ? 'Mute music' : 'Play music'}
          title={sound ? 'Mute music' : 'Play koto & shakuhachi'}
          onClick={() => {
            audio.setEnabled(!sound)
            setSound(!sound)
          }}
        >
          <span className="sound__icon" aria-hidden="true">
            <u />
            <u />
            <u />
          </span>
          <b>{sound ? 'Sound on' : 'Sound off'}</b>
          <i />
        </button>
      </div>
    </header>
  )
}
