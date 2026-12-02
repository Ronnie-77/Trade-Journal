'use client'

import * as React from 'react'
import {
  Loader2, Plus, X, Filter, Download, Info, ChevronDown, TrendingUp, TrendingDown,
} from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { TradeForm } from '@/components/portfolio/trade-form'
import { TradeFilters } from '@/components/portfolio/trade-filters'
import { TradesTable } from '@/components/portfolio/trades-table'
import { useTrades, useAllTrades } from '@/hooks/use-trades'
import { useFormStore } from '@/lib/form-store'
import { type TradeFilters as TFilters } from '@/lib/trade-types'
import { computeStats, fmtMoney } from '@/lib/trade-stats'
import { useToast } from '@/hooks/use-toast'

/* ---------------------------------------------------------------
 * KPI cell
 * --------------------------------------------------------------- */
interface KpiCell {
  label: string
  value: string
  /** Subtext shown below the value (e.g. "10W · 4L"). */
  sub?: string
  /** Trend pill text + direction (controls green/red coloring). */
  trend?: { text: string; positive: boolean }
  /** Optional override of the big value color (e.g. green/red for P&L). */
  valueColor?: string
}

function KpiCellCard({ cell }: { cell: KpiCell }) {
  return (
    <div className="bg-card p-4 sm:p-5">
      <div className="flex items-center gap-1">
        <span className="text-[13px] text-muted-foreground">{cell.label}</span>
        <Info className="h-3 w-3 text-muted-foreground/70" />
      </div>
      <div
        className="mt-1.5 text-[22px] font-semibold tabular-nums text-foreground"
        style={cell.valueColor ? { color: cell.valueColor } : undefined}
      >
        {cell.value}
      </div>
      <div className="mt-1 flex items-center gap-1.5">
        {cell.sub && <span className="text-[11px] text-muted-foreground">{cell.sub}</span>}
        {cell.trend && (
          <span
            className="inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-medium"
            style={{
              backgroundColor: cell.trend.positive ? 'var(--win-bg)' : 'var(--loss-bg)',
              color: cell.trend.positive ? 'var(--win)' : 'var(--loss)',
            }}
          >
            {cell.trend.positive ? <TrendingUp className="h-2.5 w-2.5" /> : <TrendingDown className="h-2.5 w-2.5" />}
            {cell.trend.text}
          </span>
        )}
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------
 * Section
 * --------------------------------------------------------------- */

/** Count how many filters are actively set (non-default). */
function activeFilterCount(f: TFilters): number {
  let n = 0
  if (f.side && f.side !== 'ALL') n++
  if (f.result && f.result !== 'ALL') n++
  if (f.instrument && f.instrument !== 'ALL') n++
  if (f.fromDate) n++
  if (f.toDate) n++
  return n
}

export function PortfolioSection() {
  const [filters, setFilters] = React.useState<TFilters>({
    side: 'ALL',
    result: 'ALL',
    instrument: 'ALL',
    fromDate: undefined,
    toDate: undefined,
  })
  const formOpen = useFormStore((s) => s.formOpen)
  const toggleForm = useFormStore((s) => s.toggleForm)
  const { toast } = useToast()
  const fileRef = React.useRef<HTMLInputElement>(null)

  // Show/hide the KPI stat strip (functional toggle).
  const [showStats, setShowStats] = React.useState(true)
  // Filter popover open state.
  const [filterOpen, setFilterOpen] = React.useState(false)

  const { data, isLoading, isError, error } = useTrades(filters)
  const { data: allTrades } = useAllTrades()

  const stats = React.useMemo(
    () => (allTrades ? computeStats(allTrades) : null),
    [allTrades]
  )

  const resultCount = data?.length ?? 0
  const activeCount = activeFilterCount(filters)

  // Net P&L value color: green / red / foreground (token-based).
  const netValueColor = stats
    ? stats.net > 0
      ? 'var(--win)'
      : stats.net < 0
      ? 'var(--loss)'
      : 'var(--foreground)'
    : 'var(--foreground)'

  // Net P&L trend percentage (derived from net vs total moved).
  const netTrendPct =
    stats && (stats.totalProfit + stats.totalLoss) > 0
      ? Math.abs((stats.net / (stats.totalProfit + stats.totalLoss)) * 100).toFixed(0)
      : '0'

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      if (!parsed.trades || !Array.isArray(parsed.trades)) {
        toast({ title: 'Invalid backup file', variant: 'destructive' })
        return
      }
      const res = await fetch('/api/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed),
      })
      const result = await res.json()
      if (res.ok) {
        toast({
          title: 'Restore complete',
          description: `${result.imported} trades imported, ${result.skipped} skipped`,
        })
        window.location.reload()
      } else {
        toast({ title: 'Restore failed', description: result.error, variant: 'destructive' })
      }
    } catch {
      toast({ title: 'Invalid file', description: 'Please select a valid backup JSON file', variant: 'destructive' })
    }
    if (fileRef.current) fileRef.current.value = ''
  }

  const kpis: KpiCell[] = [
    {
      label: 'Net P&L',
      value: stats ? fmtMoney(stats.net) : '–',
      valueColor: stats ? netValueColor : 'var(--foreground)',
      trend: stats && stats.net !== 0
        ? { text: `${netTrendPct}%`, positive: stats.net > 0 }
        : undefined,
    },
    {
      label: 'Win Rate',
      value: stats && stats.wins + stats.losses > 0 ? `${Math.round(stats.winRate)}%` : '–',
      sub: stats ? `${stats.wins}W · ${stats.losses}L` : '0W · 0L',
    },
    {
      label: 'Trades',
      value: stats ? String(stats.total) : '–',
      sub: stats && stats.tradingDays > 0 ? `${stats.tradingDays} trading ${stats.tradingDays === 1 ? 'day' : 'days'}` : undefined,
    },
    {
      label: 'Profit Factor',
      value: stats && stats.profitFactor > 0 ? stats.profitFactor.toFixed(2) : '–',
      sub: stats && stats.profitFactor > 0 ? (stats.profitFactor >= 1 ? 'profitable' : 'below 1.0') : undefined,
    },
  ]

  return (
    <section className="mx-auto max-w-7xl px-4 py-6 pb-16 sm:px-6 sm:pb-0">
      {/* Hidden restore input — kept for backup restore flow */}
      <input ref={fileRef} type="file" accept=".json" hidden onChange={handleRestoreFile} />

      {/* 1. Trade form (when open) — appears at the very top */}
      {formOpen && (
        <div className="mb-4 overflow-hidden rounded-xl border border-border bg-card">
          <TradeForm />
        </div>
      )}

      {/* 2. Page header — title + thin divider (no fake icons/avatars) */}
      <h1 className="text-2xl font-semibold tracking-tight text-foreground">Portfolio</h1>
      <div className="mt-2 mb-4 h-px bg-border" />

      {/* 3. Toolbar row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: Filter popover */}
        <div className="flex items-center gap-2">
          <Popover open={filterOpen} onOpenChange={setFilterOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-[13px] font-medium text-foreground transition-colors hover:bg-muted"
              >
                <Filter className="h-4 w-4 text-muted-foreground" />
                Filter
                {activeCount > 0 && (
                  <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
                    {activeCount}
                  </span>
                )}
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
              </button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-80 p-0">
              <div className="border-b border-border px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Filters · {resultCount} {resultCount === 1 ? 'match' : 'matches'}
              </div>
              <div className="p-3">
                <TradeFilters
                  filters={filters}
                  onChange={setFilters}
                  resultCount={resultCount}
                />
              </div>
            </PopoverContent>
          </Popover>
        </div>

        {/* Right: stats toggle + export + new entry */}
        <div className="flex items-center gap-3">
          <span className="text-[13px] text-muted-foreground">Show Statistics</span>
          <button
            type="button"
            role="switch"
            aria-checked={showStats}
            onClick={() => setShowStats((s) => !s)}
            className={`relative h-5 w-9 rounded-full transition-colors ${showStats ? 'bg-primary' : 'bg-muted'}`}
          >
            <span
              className={`absolute top-0.5 h-4 w-4 rounded-full bg-card shadow-sm transition-transform ${showStats ? 'translate-x-4' : 'translate-x-0.5'}`}
            />
          </button>

          <button
            type="button"
            onClick={() => window.open('/api/export/csv', '_blank')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-[13px] font-medium text-foreground transition-colors hover:bg-muted"
          >
            <Download className="h-4 w-4 text-muted-foreground" />
            Export
          </button>

          <button
            type="button"
            onClick={toggleForm}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-foreground px-3 text-[13px] font-medium text-background transition-opacity hover:opacity-90"
          >
            {formOpen ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {formOpen ? 'Close' : 'New Entry'}
          </button>
        </div>
      </div>

      {/* 4. KPI strip — 4 cells in one bordered container, divided by 1px lines.
           Hidden when Show Statistics toggle is off. */}
      {showStats && (
        <div className="mt-4 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {kpis.map((cell) => (
            <KpiCellCard key={cell.label} cell={cell} />
          ))}
        </div>
      )}

      {/* 5. Table area — white bordered container */}
      <div className="mt-4 overflow-hidden rounded-xl border border-border bg-card">
        {/* Result count summary bar */}
        <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
          <span className="text-[13px] text-muted-foreground">
            {resultCount} {resultCount === 1 ? 'trade' : 'trades'}
          </span>
        </div>

        {/* Table / loading / error */}
        {isLoading ? (
          <div className="flex items-center justify-center px-4 py-16">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : isError ? (
          <div className="m-4 rounded-lg border border-destructive/40 bg-destructive/10 px-6 py-6 text-center text-sm text-destructive">
            Failed to load trades: {error instanceof Error ? error.message : 'unknown error'}
          </div>
        ) : (
          <TradesTable trades={data ?? []} />
        )}
      </div>
    </section>
  )
}
