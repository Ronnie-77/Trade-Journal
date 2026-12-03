'use client'

import * as React from 'react'
import {
  LayoutDashboard, BarChart3, CalendarRange, Trophy,
  ChevronsLeft, Menu, X,
} from 'lucide-react'
import { useViewStore, type ViewKey } from '@/lib/view-store'
import { useFormStore } from '@/lib/form-store'
import { Logo } from '@/components/logo'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { SidebarCalendar } from '@/components/sidebar-calendar'
import { cn } from '@/lib/utils'

const NAV_ITEMS: { key: ViewKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'portfolio', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'analytics', label: 'Analytics', icon: BarChart3 },
  { key: 'weekly', label: 'Weekly', icon: CalendarRange },
  { key: 'achievements', label: 'Achievements', icon: Trophy },
]

export function SiteNav() {
  const collapsed = useViewStore((s) => s.sidebarCollapsed)
  const mobileOpen = useViewStore((s) => s.mobileSidebarOpen)
  const setMobileOpen = useViewStore((s) => s.setMobileSidebarOpen)

  return (
    <>
      <aside
        className="fixed left-0 top-0 z-40 hidden h-screen flex-col border-r border-sidebar-border bg-sidebar sm:flex"
        style={{ width: collapsed ? 72 : 260, transition: 'width 200ms cubic-bezier(0.22,1,0.36,1)' }}
      >
        <SidebarContent collapsed={collapsed} />
      </aside>

      <header className="fixed left-0 right-0 top-0 z-40 flex h-14 items-center gap-3 border-b border-sidebar-border bg-sidebar px-4 sm:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2">
          <Logo size={20} />
          <span className="font-mono text-sm font-semibold text-foreground">
            Trade<span className="text-primary"> Journal</span>
          </span>
        </div>
      </header>

      {mobileOpen && (
        <>
          <div
            className="fixed inset-0 z-[60] bg-black/50 sm:hidden"
            onClick={() => setMobileOpen(false)}
            aria-hidden
          />
          <aside className="fixed left-0 top-0 z-[70] flex h-screen w-[260px] flex-col border-r border-sidebar-border bg-sidebar sm:hidden">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              aria-label="Close menu"
            >
              <X className="h-4 w-4" />
            </button>
            <SidebarContent collapsed={false} />
          </aside>
        </>
      )}
    </>
  )
}

function SidebarContent({ collapsed }: { collapsed: boolean }) {
  const view = useViewStore((s) => s.view)
  const setView = useViewStore((s) => s.setView)
  const toggleSidebar = useViewStore((s) => s.toggleSidebar)
  const toggleForm = useFormStore((s) => s.toggleForm)
  const formOpen = useFormStore((s) => s.formOpen)

  const handleNav = (key: ViewKey) => {
    setView(key)
    if (formOpen) toggleForm()
  }

  return (
    <>
      <div className={cn('flex items-center gap-2.5 px-3 pt-4 pb-2', collapsed && 'justify-center px-0')}>
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
          style={{ backgroundColor: 'var(--sidebar-foreground)', ['--foreground' as string]: 'var(--sidebar)' }}
        >
          <Logo size={22} />
        </div>
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold text-sidebar-foreground">Trade Journal</div>
            <div className="truncate text-xs text-muted-foreground">Free Plan</div>
          </div>
        )}
        {!collapsed && (
          <button
            type="button"
            onClick={toggleSidebar}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-sidebar-foreground"
            aria-label="Collapse sidebar"
          >
            <ChevronsLeft className="h-4 w-4" />
          </button>
        )}
      </div>

      {!collapsed && (
        <div className="px-4 pt-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Main Menu
        </div>
      )}

      <nav className="flex flex-col gap-1.5 px-2">
        {NAV_ITEMS.map((item) => {
          const isActive = view === item.key && !formOpen
          const Icon = item.icon
          return (
            <button
              key={item.key}
              onClick={() => handleNav(item.key)}
              className={cn(
                'group relative flex h-9 items-center rounded-lg text-sm font-medium transition-colors',
                collapsed ? 'w-9 justify-center' : 'gap-2.5 px-3',
                isActive
                  ? 'bg-sidebar-accent text-sidebar-foreground'
                  : 'text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground'
              )}
              title={collapsed ? item.label : undefined}
            >
              {isActive && (
                <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-sidebar-primary" />
              )}
              <Icon className={cn('h-[18px] w-[18px] shrink-0', isActive && 'text-sidebar-primary')} />
              {!collapsed && <span className="truncate">{item.label}</span>}
              {collapsed && (
                <span className="pointer-events-none absolute left-full ml-2 whitespace-nowrap rounded-md border border-border bg-popover px-2 py-1 text-xs font-medium text-popover-foreground opacity-0 shadow-md transition-opacity group-hover:opacity-100 z-50">
                  {item.label}
                </span>
              )}
            </button>
          )
        })}
      </nav>

      {collapsed && (
        <div className="px-2 pt-2">
          <button
            type="button"
            onClick={toggleSidebar}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground"
            aria-label="Expand sidebar"
          >
            <ChevronsLeft className="h-4 w-4 rotate-180" />
          </button>
        </div>
      )}

      {!collapsed && (
        <div className="mt-2">
          <SidebarCalendar />
        </div>
      )}

      <div className="flex-1" />

      <div className={cn('border-t border-sidebar-border p-2', collapsed && 'flex justify-center')}>
        <ProfileDropdown variant={collapsed ? 'avatar' : 'card'} />
      </div>
    </>
  )
}
