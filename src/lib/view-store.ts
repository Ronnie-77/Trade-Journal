'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ViewKey = 'portfolio' | 'analytics' | 'achievements' | 'weekly' | 'account' | 'calendar'

interface ViewState {
  view: ViewKey
  setView: (v: ViewKey) => void
  /** Sidebar collapse state (expanded = false, collapsed = true).
   *  Persisted to localStorage so it survives page reloads. */
  sidebarCollapsed: boolean
  toggleSidebar: () => void
  setSidebarCollapsed: (v: boolean) => void
  /** Mobile sidebar drawer open state (off-canvas). Not persisted. */
  mobileSidebarOpen: boolean
  setMobileSidebarOpen: (v: boolean) => void
}

export const useViewStore = create<ViewState>()(
  persist(
    (set) => ({
      view: 'portfolio',
      setView: (v) => set({ view: v, mobileSidebarOpen: false }),
      sidebarCollapsed: false,
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (v) => set({ sidebarCollapsed: v }),
      mobileSidebarOpen: false,
      setMobileSidebarOpen: (v) => set({ mobileSidebarOpen: v }),
    }),
    {
      name: 'goldscalp-view',
      // Only persist view + sidebarCollapsed (not the transient mobile drawer state)
      partialize: (s) => ({ view: s.view, sidebarCollapsed: s.sidebarCollapsed }),
    }
  )
)
