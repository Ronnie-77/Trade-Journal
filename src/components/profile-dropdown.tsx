'use client'

import * as React from 'react'
import { LogOut, Palette, Check, Download, FileText, ChevronRight, ChevronDown } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useAppSession, signOut } from '@/lib/use-session'
import { usePaletteStore, PALETTES, type PaletteKey } from '@/lib/palette-store'
import { cn } from '@/lib/utils'

function Swatch({ colors }: { colors: [string, string, string] }) {
  return (
    <span className="flex h-4 w-6 shrink-0 overflow-hidden rounded-sm ring-1 ring-border/50">
      <span className="flex-1" style={{ background: colors[0] }} />
      <span className="w-2" style={{ background: colors[1] }} />
      <span className="w-1" style={{ background: colors[2] }} />
    </span>
  )
}

function AvatarFallback({ name, size = 32 }: { name: string; size?: number }) {
  const initial = (name || '?')[0]?.toUpperCase()
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-full bg-primary/15 font-semibold text-primary"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {initial}
    </span>
  )
}

type ProfileDropdownProps = {
  /** 'card' = full row with avatar + name + email (for expanded sidebar).
   *  'avatar' = just the avatar circle (for collapsed sidebar / mobile nav). */
  variant?: 'card' | 'avatar'
}

export function ProfileDropdown({ variant = 'avatar' }: ProfileDropdownProps) {
  const { data: session } = useAppSession()
  const palette = usePaletteStore((s) => s.palette)
  const setPalette = usePaletteStore((s) => s.setPalette)

  const user = session?.user
  const name = user?.name || 'User'
  const email = user?.email || ''
  const image = user?.image

  const [displayName, setDisplayName] = React.useState(name)
  React.useEffect(() => {
    if (email) {
      const custom = localStorage.getItem(`username-${email}`)
      setDisplayName(custom || name)
    } else {
      setDisplayName(name)
    }
  }, [email, name])

  const [exportExpanded, setExportExpanded] = React.useState(false)
  const [open, setOpen] = React.useState(false)

  const avatarEl = image ? (
    <img
      src={image}
      alt={displayName}
      className="h-8 w-8 rounded-full object-cover ring-1 ring-border/40"
      referrerPolicy="no-referrer"
    />
  ) : (
    <AvatarFallback name={displayName} size={32} />
  )

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {variant === 'avatar' ? (
          <button
            type="button"
            className="flex items-center justify-center rounded-full transition-all hover:opacity-80"
            aria-label="Open menu"
          >
            {avatarEl}
          </button>
        ) : (
          <button
            type="button"
            className="flex w-full items-center gap-2.5 rounded-lg py-1.5 pl-1 pr-2 transition-colors hover:bg-sidebar-accent"
            aria-label="Open account menu"
          >
            {avatarEl}
            <div className="min-w-0 flex-1 text-left">
              <div className="truncate text-sm font-medium text-sidebar-foreground">{displayName}</div>
              <div className="truncate text-xs text-muted-foreground">{email || '—'}</div>
            </div>
            <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
          </button>
        )}
      </PopoverTrigger>

      <PopoverContent
        align="start"
        side="top"
        sideOffset={8}
        collisionPadding={16}
        className="w-[300px] rounded-xl p-1.5 shadow-lg z-[200]"
      >
        {/* ── Profile header ── */}
        <div className="flex items-center gap-3 border-b border-border px-2 py-3 mb-1">
          {image ? (
            <img
              src={image}
              alt={displayName}
              className="h-10 w-10 rounded-full object-cover ring-1 ring-border/40"
              referrerPolicy="no-referrer"
            />
          ) : (
            <AvatarFallback name={displayName} size={40} />
          )}
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold text-foreground">{displayName}</div>
            <div className="truncate text-xs text-muted-foreground">{email}</div>
          </div>
        </div>

        {/* ── COLOR THEME section ── */}
        <div className="flex items-center gap-2 px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          <Palette className="h-3.5 w-3.5" />
          Color Theme
        </div>

        <div className="flex flex-col gap-0.5">
          {PALETTES.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => setPalette(p.key as PaletteKey)}
              className={cn(
                'flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-sm transition-colors',
                palette === p.key
                  ? 'bg-primary/10 text-foreground'
                  : 'text-muted-foreground hover:bg-accent hover:text-foreground'
              )}
            >
              <span className="flex items-center gap-2.5">
                <Swatch colors={p.swatch} />
                <span className="font-medium">{p.label}</span>
                <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium uppercase text-muted-foreground">
                  {p.mode}
                </span>
              </span>
              {palette === p.key && <Check className="h-4 w-4 text-primary" />}
            </button>
          ))}
        </div>

        {/* ── Divider ── */}
        <div className="my-1 h-px bg-border" />

        {/* ── Data Export submenu ── */}
        <div className="py-0.5">
          <button
            type="button"
            onClick={() => setExportExpanded((v) => !v)}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors hover:bg-accent"
          >
            <Download className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium text-foreground">Data Export</span>
            <ChevronRight
              className={cn(
                'ml-auto h-4 w-4 text-muted-foreground transition-transform',
                exportExpanded && 'rotate-90'
              )}
            />
          </button>

          {exportExpanded && (
            <div className="mt-0.5 flex flex-col gap-0.5 border-l-2 border-border ml-3 pl-2">
              <button
                onClick={() => { window.open('/api/export/csv', '_blank'); setExportExpanded(false); setOpen(false) }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <FileText className="h-3.5 w-3.5" />
                <span className="font-medium">Export CSV</span>
              </button>
              <button
                onClick={() => { window.open('/api/export/pdf', '_blank'); setExportExpanded(false); setOpen(false) }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <FileText className="h-3.5 w-3.5" />
                <span className="font-medium">Export PDF Report</span>
              </button>
            </div>
          )}
        </div>

        {/* ── Divider ── */}
        <div className="my-1 h-px bg-border" />

        {/* ── Log out (danger) ── */}
        <button
          type="button"
          onClick={() => { setOpen(false); signOut() }}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-destructive transition-colors hover:bg-destructive/10"
        >
          <LogOut className="h-4 w-4" />
          Log out
        </button>
      </PopoverContent>
    </Popover>
  )
}
