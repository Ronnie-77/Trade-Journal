'use client'

import * as React from 'react'
import { Calendar, CalendarDayButton } from '@/components/ui/calendar'
import type { DayButtonProps } from 'react-day-picker'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAllTrades } from '@/hooks/use-trades'
import { computeStats, fmtMoney } from '@/lib/trade-stats'
import { cn } from '@/lib/utils'
import { TrendingUp, TrendingDown, Activity, Target } from 'lucide-react'

function sameMonth(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()
}

function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}

function formatDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const SIDE_PILL: Record<string, string> = {
  BUY: 'bg-[var(--win-bg)] text-[var(--win)]',
  SELL: 'bg-[var(--loss-bg)] text-[var(--loss)]',
}

const RESULT_PILL: Record<string, string> = {
  TP: 'bg-[var(--win-bg)] text-[var(--win)]',
  SL: 'bg-[var(--loss-bg)] text-[var(--loss)]',
  BE: 'bg-[var(--be-bg)] text-[var(--be)]',
}

const RESULT_LABEL: Record<string, string> = {
  TP: 'Win',
  SL: 'Loss',
  BE: 'Break',
}

function amountColor(amount: number): string {
  if (amount > 0) return 'var(--win)'
  if (amount < 0) return 'var(--loss)'
  return 'var(--muted-foreground)'
}

/** Custom day button that shows a dot on dates with trades. */
function CalendarDayWithDots({ day, modifiers, className, ...props }: DayButtonProps) {
  const hasTrade = Boolean(modifiers?.hasTrade)
  return (
    <CalendarDayButton day={day} modifiers={modifiers} className={cn('relative', className)} {...props}>
      {props.children}
      {hasTrade && (
        <span aria-hidden className="pointer-events-none absolute bottom-1 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-primary" />
      )}
    </CalendarDayButton>
  )
}

interface StatCell {
  label: string
  value: string
  sub?: string
  icon: React.ComponentType<{ className?: string }>
  color?: string
}

export function CalendarSection() {
  const { data: trades } = useAllTrades()
  const [selectedDate, setSelectedDate] = React.useState<Date>(new Date())
  const [displayMonth, setDisplayMonth] = React.useState<Date>(new Date())

  const selected = React.useMemo(() => {
    const d = new Date(selectedDate)
    d.setHours(0, 0, 0, 0)
    return d
  }, [selectedDate])

  // Month trades
  const monthTrades = React.useMemo(
    () => (trades ?? []).filter((t) => sameMonth(new Date(t.tradeAt), displayMonth)),
    [trades, displayMonth]
  )
  const monthStats = React.useMemo(
    () => (monthTrades.length > 0 ? computeStats(monthTrades) : null),
    [monthTrades]
  )

  // Day trades
  const dayTrades = React.useMemo(
    () => (trades ?? []).filter((t) => sameDay(new Date(t.tradeAt), selected)),
    [trades, selected]
  )
  const dayStats = React.useMemo(
    () => (dayTrades.length > 0 ? computeStats(dayTrades) : null),
    [dayTrades]
  )

  // Trade date keys for calendar dots
  const tradeDateKeys = React.useMemo(() => {
    const set = new Set<string>()
    for (const t of trades ?? []) set.add(formatDateKey(new Date(t.tradeAt)))
    return set
  }, [trades])

  const monthName = displayMonth.toLocaleString('default', { month: 'long' })
  const year = displayMonth.getFullYear()
  const dateLabel = selected.toLocaleString('default', { month: 'short', day: 'numeric', year: 'numeric' })

  // Month stat cells
  const monthCells: StatCell[] = [
    { label: 'Total Trades', value: String(monthStats?.total ?? 0), sub: `${monthStats?.tradingDays ?? 0} days`, icon: Activity, color: 'var(--foreground)' },
    { label: 'Net P&L', value: monthStats ? fmtMoney(monthStats.net) : '$0.00', icon: monthStats && monthStats.net >= 0 ? TrendingUp : TrendingDown, color: monthStats ? (monthStats.net >= 0 ? 'var(--win)' : 'var(--loss)') : 'var(--foreground)' },
    { label: 'Win Rate', value: monthStats && monthStats.wins + monthStats.losses > 0 ? `${Math.round(monthStats.winRate)}%` : '–', sub: monthStats ? `${monthStats.wins}W · ${monthStats.losses}L` : undefined, icon: Target, color: 'var(--foreground)' },
    { label: 'Profit Factor', value: monthStats && monthStats.profitFactor > 0 ? monthStats.profitFactor.toFixed(2) : '–', icon: Activity, color: 'var(--foreground)' },
  ]

  // Day stat cells
  const dayCells: StatCell[] = [
    { label: 'Trades', value: String(dayStats?.total ?? 0), icon: Activity, color: 'var(--foreground)' },
    { label: 'Net P&L', value: dayStats ? fmtMoney(dayStats.net) : '$0.00', icon: dayStats && dayStats.net >= 0 ? TrendingUp : TrendingDown, color: dayStats ? (dayStats.net >= 0 ? 'var(--win)' : 'var(--loss)') : 'var(--foreground)' },
    { label: 'Wins', value: String(dayStats?.wins ?? 0), icon: TrendingUp, color: 'var(--win)' },
    { label: 'Losses', value: String(dayStats?.losses ?? 0), icon: TrendingDown, color: 'var(--loss)' },
  ]

  return (
    <section className="mx-auto max-w-7xl px-4 py-6 pb-16 sm:px-6 sm:pb-0">
      {/* Page header */}
      <h1 className="text-2xl font-semibold tracking-tight text-foreground">Calendar</h1>
      <div className="mt-2 mb-4 h-px bg-border" />

      {/* Month summary — bordered container with 4 cells */}
      <div className="mb-4">
        <div className="mb-2 flex items-center gap-2">
          <h2 className="text-sm font-semibold text-foreground">{monthName} {year}</h2>
          <span className="text-xs text-muted-foreground">— Month Summary</span>
        </div>
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-4">
          {monthCells.map((cell) => {
            const Icon = cell.icon
            return (
              <div key={cell.label} className="bg-muted/20 p-4">
                <div className="flex items-center gap-1.5">
                  <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-[13px] text-muted-foreground">{cell.label}</span>
                </div>
                <div className="mt-1.5 text-xl font-semibold tabular-nums" style={{ color: cell.color }}>
                  {cell.value}
                </div>
                {cell.sub && <div className="mt-0.5 text-[11px] text-muted-foreground">{cell.sub}</div>}
              </div>
            )
          })}
        </div>
      </div>

      {/* Calendar + day details side by side on desktop */}
      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        {/* Calendar card */}
        <Card className="border-border">
          <CardContent className="flex justify-center p-4 sm:p-6">
            <Calendar
              mode="single"
              selected={selected}
              onSelect={(d) => d && setSelectedDate(d)}
              month={displayMonth}
              onMonthChange={setDisplayMonth}
              modifiers={{ hasTrade: (d: Date) => tradeDateKeys.has(formatDateKey(d)) }}
              components={{ DayButton: CalendarDayWithDots }}
              className="[--cell-size:2.75rem] w-full max-w-md"
            />
          </CardContent>
        </Card>

        {/* Day details — selected date stats + trade list */}
        <div className="flex flex-col gap-4">
          {/* Selected date stats */}
          <Card className="border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">{dateLabel}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border">
                {dayCells.map((cell) => {
                  const Icon = cell.icon
                  return (
                    <div key={cell.label} className="bg-muted/20 p-3">
                      <div className="flex items-center gap-1">
                        <Icon className="h-3 w-3 text-muted-foreground" />
                        <span className="text-[11px] text-muted-foreground">{cell.label}</span>
                      </div>
                      <div className="mt-1 text-base font-semibold tabular-nums" style={{ color: cell.color }}>
                        {cell.value}
                      </div>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>

          {/* Day trade list — read-only */}
          <Card className="border-border flex-1">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Trades on this date</CardTitle>
            </CardHeader>
            <CardContent>
              {dayTrades.length > 0 ? (
                <div className="scroll-gold max-h-[400px] space-y-1.5 overflow-y-auto pr-1">
                  {dayTrades.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2 text-sm"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-foreground">{t.instrument}</span>
                        <span className={cn('rounded-full px-1.5 py-0.5 text-[10px] font-semibold', SIDE_PILL[t.side])}>
                          {t.side}
                        </span>
                        <span className={cn('rounded-full px-1.5 py-0.5 text-[10px] font-semibold', RESULT_PILL[t.result])}>
                          {RESULT_LABEL[t.result] ?? t.result}
                        </span>
                      </div>
                      <span className="font-mono text-sm font-semibold" style={{ color: amountColor(t.amount) }}>
                        {fmtMoney(t.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Activity className="h-8 w-8 text-muted-foreground/30" />
                  <p className="mt-2 text-sm text-muted-foreground">No trades on this date</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  )
}
