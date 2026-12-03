'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type PaletteKey =
  | 'uxerflow'        // light (default)
  | 'fintech-orange'  // dark

export type PaletteMode = 'dark' | 'light'

export interface PaletteOption {
  key: PaletteKey
  label: string
  swatch: [string, string, string]
  hasGlow: boolean
  mode: PaletteMode
}

export const PALETTES: PaletteOption[] = [
  {
    key: 'uxerflow',
    label: 'Uxerflow',
    swatch: ['#FFFFFF', '#F4470B', '#16A34A'],
    hasGlow: false,
    mode: 'light',
  },
  {
    key: 'fintech-orange',
    label: 'Fintech Orange',
    swatch: ['#1E2126', '#FF7A2D', '#22C55E'],
    hasGlow: false,
    mode: 'dark',
  },
]

interface PaletteState {
  palette: PaletteKey
  setPalette: (p: PaletteKey) => void
}

export const usePaletteStore = create<PaletteState>()(
  persist(
    (set) => ({
      palette: 'uxerflow',
      setPalette: (palette) => set({ palette }),
    }),
    {
      name: 'goldscalp-palette',
      version: 3,
      // v3: only Uxerflow + Fintech Orange remain. Migrate anyone on a
      // removed theme to the closest match (light→uxerflow, dark→fintech-orange).
      migrate: (persisted: unknown) => {
        const s = persisted as { palette?: string } | undefined
        const k = s?.palette
        if (k === 'fintech-orange') return { palette: 'fintech-orange' as PaletteKey }
        // lime-glow (dark) → fintech-orange; coral-light/trader-light (light) → uxerflow
        return { palette: 'uxerflow' as PaletteKey }
      },
    }
  )
)

/** Look up a palette option by key. Falls back to uxerflow. */
export function getPalette(key: PaletteKey): PaletteOption {
  return PALETTES.find((p) => p.key === key) ?? PALETTES.find((p) => p.key === 'uxerflow') ?? PALETTES[0]
}
