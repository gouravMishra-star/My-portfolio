import { pagoda, ridge, pine, torii } from '../lib/landscape'

/** The first paint doubles as a still illustration for 2D mode. */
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
        <path fill="var(--sil-1)" d={ridge(2, 222, 195, .14)} />
        <path fill="var(--sil-2)" d={ridge(8, 272, 144, .16)} />
        <path fill="var(--sil-3)" d={pagoda(975, 300, 1.28)} />
        <path fill="var(--sil-3)" d={ridge(4, 314, 100, .25)} />
        <path fill="var(--vermilion-deep)" d={torii(790, 364, 1.6)} />
        <path fill="var(--sil-4)" d={ridge(5, 365, 60, .24)} />
        {[558, 648, 675, 866, 898, 1055, 1082, 1140, 1220].map((x, i) =>
          <path key={x} fill="var(--sil-4)" d={pine(x, 359, .52 + (i * 7 % 5) * .16)} />
        )}
      </svg>
      {petals.map((p, i) => (
        <i key={i} className="fallback__petal" style={{ left: p.left, animationDelay: p.delay, animationDuration: p.dur, width: p.size, height: p.size * 0.7 }} />
      ))}
    </div>
  )
}
