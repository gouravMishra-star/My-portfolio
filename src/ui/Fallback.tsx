/** Shown instead of the 3D world when WebGL is unavailable: a calm painted night with falling petals (CSS only). */
export function Fallback() {
  const petals = Array.from({ length: 18 }, (_, i) => ({
    left: `${(i * 37) % 100}%`,
    delay: `${-((i * 1.7) % 14)}s`,
    dur: `${11 + ((i * 3) % 7)}s`,
    size: 8 + ((i * 5) % 9),
  }))
  return (
    <div className="fallback" aria-hidden="true">
      <div className="fallback__moon" />
      <svg viewBox="0 0 1600 400" preserveAspectRatio="xMidYMax slice" className="fallback__hills">
        <path d="M0 260 C240 160 420 300 700 210 S1200 140 1600 250 V400 H0Z" fill="var(--sil-2)" />
        <path d="M0 320 C300 250 520 340 860 290 S1300 250 1600 330 V400 H0Z" fill="var(--sil-4)" />
      </svg>
      {petals.map((p, i) => (
        <i key={i} className="fallback__petal" style={{ left: p.left, animationDelay: p.delay, animationDuration: p.dur, width: p.size, height: p.size * 0.7 }} />
      ))}
    </div>
  )
}
