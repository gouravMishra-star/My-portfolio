import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { Bloom, DepthOfField, EffectComposer, Noise, Vignette, ToneMapping } from '@react-three/postprocessing'
import { BlendFunction, ToneMappingMode } from 'postprocessing'
import { useStore } from '../state/store'
import { TIERS } from '../lib/quality'
import { SumiEffect } from './SumiEffect'
import { themeWeights } from './Atmosphere'
import { world } from '../state/world'

export function PostFX() {
  const tier = useStore((s) => s.tier)
  const t = TIERS[tier]
  const sumi = useMemo(() => new SumiEffect(), [])
  useFrame(() => {
    sumi.amount = themeWeights.sumi
  })

  // Effects are children of the composer, so tier changes remount the pass cleanly.
  return (
    <EffectComposer multisampling={t.msaa} enableNormalPass={false} key={tier}>
      {t.bloom && <Bloom intensity={0.75} luminanceThreshold={0.82} luminanceSmoothing={0.3} mipmapBlur radius={0.7} />}
      {t.dof && <DepthOfField target={world.samurai.pos} worldFocusRange={14} bokehScale={1.5} height={810} />}
      <primitive object={sumi} dispose={null} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      {t.noise && <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.14} />}
      <Vignette eskil={false} offset={0.22} darkness={0.7} />
    </EffectComposer>
  )
}
