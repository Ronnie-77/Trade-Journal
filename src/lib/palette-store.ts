'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type PaletteKey =
  // light (default — SaaS dashboard style)
  | 'uxerflow'
  // dark
  | 'fintech-orange'
  | 'lime-glow'
  // light
  | 'coral-light'
  | 'trader-light'

export type PaletteMode = 'dark' | 'light'

export interface PaletteOption {
  key: PaletteKey
  label: string
  swatch: [string, string, string]
  hasGlow: boolean
  mode: PaletteMode
}

export const PALETTES: PaletteOption[] = [
  // --- Light (default) ---
  {
    key: 'uxerflow',
    label: 'Uxerflow',
    swatch: ['#FFFFFF', '#F4470B', '#16A34A'],
    hasGlow: false,
    mode: 'light',
  },
  // --- Dark ---
  {
    key: 'fintech-orange',
    label: 'Fintech Orange',
    swatch: ['#1E2126', '#FF7A2D', '#22C55E'],
    hasGlow: false,
    mode: 'dark',
  },
  {
    key: 'lime-glow',
    label: 'Lime Glow',
    swatch: ['#0A0B0D', '#84CC16', '#22C55E'],
    hasGlow: true,
    mode: 'dark',
  },
  // --- Light ---
  {
    key: 'coral-light',
    label: 'Coral Light',
    swatch: ['#F5F5F7', '#F05238', '#10B981'],
    hasGlow: true,
    mode: 'light',
  },
  {
    key: 'trader-light',
    label: 'Trader Light',
    swatch: ['#FAFBFC', '#0F766E', '#F59E0B'],
    hasGlow: false,
    mode: 'light',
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
      version: 2,
      // v1 → v2: the default palette changed from 'fintech-orange' (dark)
      // to 'uxerflow' (light SaaS dashboard). Migrate anyone still on the
      // old default to the new one so they see the refreshed design.
      migrate: (persisted: unknown) => {
        const s = persisted as { palette?: PaletteKey } | undefined
        if (s && s.palette === 'fintech-orange') {
          return { palette: 'uxerflow' as PaletteKey }
        }
        return s ?? { palette: 'uxerflow' as PaletteKey }
      },
    }
  )
)

/** Look up a palette option by key. Falls back to fintech-orange (default). */
export function getPalette(key: PaletteKey): PaletteOption {
  return PALETTES.find((p) => p.key === key) ?? PALETTES.find((p) => p.key === 'uxerflow') ?? PALETTES[0]
}
