// Tiny audio engine: two looping music beds that crossfade per chapter + one-shot SFX.
// Nothing is created or downloaded until the visitor opts in (autoplay policies + bandwidth).

const XFADE = 4 // seconds of overlap when a music loop restarts

type Track = {
  url: string
  els: HTMLAudioElement[]
  cur: number
  gain: number
  target: number
  started: boolean
}

const MIX: Record<string, [number, number]> = {
  // chapter id -> [shakuhachi, koto]
  // both beds always keep a floor so the music never goes silent between chapters
  gate: [0.9, 0.3],
  path: [0.35, 0.85],
  dojo: [0.3, 0.8],
  shrine: [0.45, 0.6],
  dawn: [0.9, 0.35],
}

const MASTER = 0.5

class Engine {
  private tracks: Record<'shak' | 'koto', Track> | null = null
  private on = false
  private timer: ReturnType<typeof setInterval> | null = null
  private last = 0
  private chapter = 'gate'
  private sfxPool: HTMLAudioElement[][] = []
  private sfxLoaded = false

  private make(url: string): Track {
    const els = [0, 1].map(() => {
      const a = new Audio(url)
      a.preload = 'auto'
      a.loop = false
      a.volume = 0
      return a
    })
    return { url, els, cur: 0, gain: 0, target: 0, started: false }
  }

  private loadSfx() {
    if (this.sfxLoaded) return
    this.sfxLoaded = true
    const urls = ['swish-1', 'swish-2', 'swish-3', 'swish-4', 'slide-out']
    this.sfxPool = urls.map((n) =>
      [0, 1].map(() => {
        const a = new Audio(`${import.meta.env.BASE_URL}audio/${n}.mp3`)
        a.preload = 'auto'
        a.volume = 0.5
        return a
      }),
    )
  }

  setEnabled(v: boolean) {
    this.on = v
    if (v) {
      this.loadSfx()
      if (!this.tracks) {
        const base = import.meta.env.BASE_URL
        this.tracks = { shak: this.make(`${base}audio/shakuhachi.mp3`), koto: this.make(`${base}audio/koto.mp3`) }
      }
      this.applyChapter()
      for (const t of Object.values(this.tracks)) this.start(t)
      if (!this.timer) {
        this.last = performance.now()
        // an interval (not rAF) so the music keeps looping when the tab is in the background
        this.timer = setInterval(() => this.tick(performance.now()), 80)
      }
    } else if (this.tracks) {
      for (const t of Object.values(this.tracks)) t.target = 0
    }
  }

  setChapter(id: string) {
    this.chapter = id
    this.applyChapter()
  }

  private applyChapter() {
    if (!this.tracks) return
    const [s, k] = MIX[this.chapter] ?? [0.5, 0.5]
    this.tracks.shak.target = this.on ? s : 0
    this.tracks.koto.target = this.on ? k : 0
  }

  private start(t: Track) {
    if (t.started) {
      t.els[t.cur].play().catch(() => {})
      return
    }
    t.started = true
    t.els[t.cur].currentTime = 0
    t.els[t.cur].play().catch(() => {
      t.started = false
    })
  }

  private tick(now: number) {
    const dt = Math.min(0.1, (now - this.last) / 1000)
    this.last = now
    let anyAudible = false
    if (this.tracks) {
      for (const t of Object.values(this.tracks)) {
        t.gain += (t.target - t.gain) * Math.min(1, dt * 0.9)
        const a = t.els[t.cur]
        const b = t.els[1 - t.cur]
        let va = 1
        let vb = 0
        if (a.duration && !isNaN(a.duration)) {
          const remaining = a.duration - a.currentTime
          if (remaining < XFADE) {
            if (b.paused) {
              b.currentTime = 0
              b.play().catch(() => {})
            }
            vb = 1 - remaining / XFADE
            va = remaining / XFADE
          }
          if (a.ended || a.currentTime >= a.duration - 0.05) {
            a.pause()
            t.cur = 1 - t.cur
            va = 1
            vb = 0
          }
        }
        a.volume = Math.min(1, t.gain * va * MASTER)
        b.volume = Math.min(1, t.gain * vb * MASTER)
        if (t.gain > 0.003) anyAudible = true
        else if (!this.on && !a.paused) {
          a.pause()
          b.pause()
          t.started = false
        }
      }
    }
    if (!this.on && !anyAudible && this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
  }

  sfx(kind: 'swish' | 'slide') {
    if (!this.on) return
    const pool = kind === 'swish' ? this.sfxPool[Math.floor(Math.random() * 4)] : this.sfxPool[4]
    if (!pool) return
    const a = pool.find((x) => x.paused || x.ended) ?? pool[0]
    a.currentTime = 0
    a.playbackRate = 0.94 + Math.random() * 0.12
    a.volume = kind === 'swish' ? 0.35 : 0.4
    a.play().catch(() => {})
  }
}

export const audio = new Engine()
