// Transcodes the licensed Envato audio (kept in assets-src, never committed) into small web MP3s.
// Needs ffmpeg on PATH.
import { execFileSync } from 'node:child_process'
import { mkdirSync, statSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const SRC = 'assets-src'
const OUT = 'public/audio'
mkdirSync(OUT, { recursive: true })

const find = (dir, re) => {
  const f = readdirSync(dir).find((n) => re.test(n))
  if (!f) throw new Error(`missing ${re} in ${dir}`)
  return join(dir, f)
}

const jobs = [
  // music beds (loudness-normalised, gentle fade at the ends)
  { src: find(`${SRC}/audio-cinematic-japan-koto`, /Koto Only\.wav$/), out: 'koto.mp3', br: '96k', af: 'loudnorm=I=-24:TP=-2:LRA=11,afade=t=in:d=1.5' },
  { src: find(`${SRC}/audio-japanese-shakuhachi-background`, /ambient mix\) wave\.wav$/), out: 'shakuhachi.mp3', br: '96k', af: 'loudnorm=I=-24:TP=-2:LRA=11,afade=t=in:d=1.5' },
  // sfx
  ...[1, 2, 3, 4].map((n) => ({ src: find(`${SRC}/audio-katana-swish`, new RegExp(`Katana Swish ${n}\\.wav$`)), out: `swish-${n}.mp3`, br: '96k', af: 'loudnorm=I=-18:TP=-1.5:LRA=7' })),
  { src: find(`${SRC}/audio-drawing-a-sword-creates-a-metallic-whoosh`, /\.wav$/), out: 'slide-out.mp3', br: '96k', af: 'loudnorm=I=-18:TP=-1.5:LRA=7' },
]

for (const j of jobs) {
  const out = join(OUT, j.out)
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', j.src, '-vn', '-af', j.af, '-ac', '2', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', j.br, out])
  console.log(j.out.padEnd(16), (statSync(out).size / 1024).toFixed(0).padStart(6), 'KB')
}
