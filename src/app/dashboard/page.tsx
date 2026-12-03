'use client'

import * as React from 'react'
import { useAppSession } from '@/lib/use-session'
import { SiteNav } from '@/components/site-nav'
import { PortfolioSection } from '@/components/sections/portfolio'
import { AnalyticsSection } from '@/components/sections/analytics'
import { AccountSection } from '@/components/sections/account'
import { CalendarSection } from '@/components/sections/calendar-section'
import { Achievements } from '@/components/analytics/achievements'
import { WeeklyAnalytics } from '@/components/analytics/weekly-analytics'
import { useAllTrades } from '@/hooks/use-trades'
import { useViewStore } from '@/lib/view-store'
import { usePaletteStore, getPalette } from '@/lib/palette-store'
import { TradeForm } from '@/components/portfolio/trade-form'
import { useFormStore } from '@/lib/form-store'

export default function DashboardPage() {
  const view = useViewStore((s) => s.view)
  const setView = useViewStore((s) => s.setView)
  const sidebarCollapsed = useViewStore((s) => s.sidebarCollapsed)
  const { data: session, status } = useAppSession()
  const palette = usePaletteStore((s) => s.palette)
  const formOpen = useFormStore((s) => s.formOpen)
  const { data: allTrades } = useAllTrades()

  React.useEffect(() => {
    if (view !== 'portfolio' && view !== 'analytics' && view !== 'weekly' && view !== 'achievements' && view !== 'account' && view !== 'calendar') {
      setView('portfolio')
    }
  }, [view, setView])

  // Clean auth query params from URL after login
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.has('auth') || params.has('error') || params.has('t')) {
      window.history.replaceState({}, '', window.location.pathname)
    }
  }, [])

  // Theme management
  React.useEffect(() => {
    const root = document.documentElement
    root.setAttribute('data-palette', palette)
    const mode = getPalette(palette).mode
    if (mode === 'dark') root.classList.add('dark')
    else root.classList.remove('dark')
    root.style.colorScheme = mode
  }, [palette])

  // Redirect to /login if not authenticated
  React.useEffect(() => {
    if (status === 'unauthenticated') {
      window.location.href = '/login'
    }
  }, [status])

  if (status === 'loading' || status === 'unauthenticated') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    )
  }

  // Logged in → Dashboard (trade entry + analytics)
  // Each view gets its own scroll container with a unique key so scroll
  // position is independent per tab (switching tabs resets scroll).
  return (
    <div key="dashboard" className="relative flex h-screen flex-col overflow-hidden bg-background sm:pt-0" style={{ paddingLeft: `var(--sb-pad, 0px)` }}>
      <style>{`:root{--sb-pad:${sidebarCollapsed ? 72 : 260}px}@media(max-width:639px){--sb-pad:0px}}`}</style>
      <SiteNav />
      <main className="relative flex-1 overflow-hidden bg-background pt-14 sm:pt-0">
        {/* Key forces remount on view change → fresh scroll position per tab */}
        <div key={view + (formOpen ? '-form' : '')} className="absolute inset-0 overflow-y-auto overflow-x-hidden pb-24 sm:pb-0">
          <div className="relative z-10">
          {formOpen && (
            <div className="journal relative pb-16 sm:pb-0">
              <section className="relative mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-7">
                <TradeForm />
              </section>
            </div>
          )}
          {view === 'analytics' ? <AnalyticsSection /> :
           view === 'calendar' ? <CalendarSection /> :
           view === 'weekly' ? (
             <section className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-10">
               <h1 className="text-2xl font-semibold tracking-tight text-foreground">Weekly Analytics</h1>
              <div className="mt-2 mb-6 h-px bg-border" />
               <WeeklyAnalytics trades={allTrades ?? []} />
             </section>
           ) :
           view === 'achievements' ? (
             <section className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-10">
               <h1 className="text-2xl font-semibold tracking-tight text-foreground">Achievements</h1>
              <div className="mt-2 mb-6 h-px bg-border" />
               <Achievements trades={allTrades ?? []} />
             </section>
           ) :
           view === 'account' ? <AccountSection /> :
           !formOpen ? <PortfolioSection /> : null}
          </div>
        </div>
      </main>
    </div>
  )
}
