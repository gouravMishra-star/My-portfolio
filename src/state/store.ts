import { create } from 'zustand'
import { detectInitialTier, prefersReducedMotion, type Tier } from '../lib/quality'

export type Theme = 'night' | 'dawn' | 'sumi'

type Store = {
  started: boolean
  setStarted: (v: boolean) => void
  webgl: boolean
  setWebgl: (v: boolean) => void
  theme: Theme
  setTheme: (t: Theme) => void
  tier: Tier
  setTier: (t: Tier) => void
  sound: boolean
  setSound: (v: boolean) => void
  reduced: boolean
  chapter: number
  setChapter: (i: number) => void
  project: number | null
  openProject: (i: number | null) => void
  sceneReady: boolean
  loadProgress: number
  setLoadProgress: (v: number) => void
  setSceneReady: (v: boolean) => void
}

export const useStore = create<Store>((set) => ({
  started: false,
  setStarted: (started) => set({ started }),
  webgl: true,
  setWebgl: (webgl) => set({ webgl }),
  theme: 'night',
  setTheme: (theme) => set({ theme }),
  tier: detectInitialTier(),
  setTier: (tier) => set({ tier }),
  sound: false,
  setSound: (sound) => set({ sound }),
  reduced: prefersReducedMotion(),
  chapter: 0,
  setChapter: (chapter) => set((s) => (s.chapter === chapter ? s : { chapter })),
  project: null,
  openProject: (project) => set({ project }),
  sceneReady: false,
  loadProgress: 0,
  setLoadProgress: (loadProgress) => set({ loadProgress }),
  setSceneReady: (sceneReady) => set({ sceneReady }),
}))
