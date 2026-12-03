'use client'

import * as React from 'react'
import { Calendar, CalendarDayButton } from '@/components/ui/calendar'
import type { DayButtonProps } from 'react-day-picker'
import { useAllTrades } from '@/hooks/use-trades'
import { fmtMoney } from '@/lib/trade-stats'
import type { TradeResult, TradeSide } from '@/lib/trade-types'
import { cn } from '@/lib/utils'

/** True if a and b fall in the same calendar month and year. */
function sameMonth(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()
}

/** True if a and b fall on the same calendar day. */
function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

/** Returns 'YYYY-MM-DD' for a date using local time. */
function formatDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`
}

const SIDE_PILL: Record<TradeSide, string> = {
  BUY: 'bg-[var(--win-bg)] text-[var(--win)]',
  SELL: 'bg-[var(--loss-bg)] text-[var(--loss)]',
}

const RESULT_PILL: Record<TradeResult, string> = {
  TP: 'bg-[var(--win-bg)] text-[var(--win)]',
  SL: 'bg-[var(--loss-bg)] text-[var(--loss)]',
  BE: 'bg-[var(--be-bg)] text-[var(--be)]',
}

function amountColor(amount: number): string {
  if (amount > 0) return 'var(--win)'
  if (amount < 0) return 'var(--loss)'
  return 'var(--muted-foreground)'
}

/**
 * Wraps the shadcn CalendarDayButton to render a small dot indicator on
 * dates that have at least one trade. The dot is absolute-positioned at
 * the bottom-center of the day cell.
 */
function SidebarDayButton({
  day,
  modifiers,
  className,
  children,
  ...props
}: DayButtonProps) {
  const hasTrade = Boolean(modifiers?.hasTrade)
  return (
    <CalendarDayButton
      day={day}
      modifiers={modifiers}
      className={cn('relative', className)}
      {...props}
    >
      {children}
      {hasTrade && (
        <span
          aria-hidden
          className="pointer-events-none absolute bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-sidebar-primary"
        />
      )}
    </CalendarDayButton>
  )
}

export function SidebarCalendar() {
  const { data: trades } = useAllTrades()
  const [selectedDate, setSelectedDate] = React.useState<Date>(new Date())
  // Track the month currently displayed by the calendar so the month
  // summary follows navigation rather than only the selected date.
  const [displayMonth, setDisplayMonth] = React.useState<Date>(new Date())

  // Normalize the selected date to start-of-day for stable comparisons.
  const selected = React.useMemo(() => {
    const d = new Date(selectedDate)
    d.setHours(0, 0, 0, 0)
    return d
  }, [selectedDate])

  // Trades within the displayed month.
  const monthTrades = React.useMemo(
    () => (trades ?? []).filter((t) => sameMonth(new Date(t.tradeAt), displayMonth)),
    [trades, displayMonth]
  )
  const monthNet = monthTrades.reduce((sum, t) => sum + t.amount, 0)

  // Trades on the selected day.
  const dayTrades = React.useMemo(
    () => (trades ?? []).filter((t) => sameDay(new Date(t.tradeAt), selected)),
    [trades, selected]
  )
  const dayNet = dayTrades.reduce((sum, t) => sum + t.amount, 0)

  // Set of 'YYYY-MM-DD' keys that have at least one trade — used to mark
  // calendar days via the `hasTrade` modifier.
  const tradeDateKeys = React.useMemo(() => {
    const set = new Set<string>()
    for (const t of trades ?? []) set.add(formatDateKey(new Date(t.tradeAt)))
    return set
  }, [trades])

  const monthName = displayMonth.toLocaleString('default', { month: 'long' })
  const year = displayMonth.getFullYear()
  const dateLabel = selected.toLocaleString('default', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

  return (
    <div className="border-t border-sidebar-border px-3 py-3">
      {/* ── Month summary ── */}
      <div className="mb-2">
        <div className="text-xs font-semibold text-sidebar-foreground">
          {monthName} {year}
        </div>
        <div className="mt-0.5 flex items-center gap-2 text-[11px] text-muted-foreground">
          <span>{monthTrades.length} trades</span>
          <span style={{ color: monthNet >= 0 ? 'var(--win)' : 'var(--loss)' }}>
            {fmtMoney(monthNet)}
          </span>
        </div>
      </div>

      {/* ── Compact calendar — shrinks cell size to fit ~220px width ── */}
      <div className="flex justify-center">
        <Calendar
          mode="single"
          selected={selected}
          onSelect={(d) => d && setSelectedDate(d)}
          month={displayMonth}
          onMonthChange={setDisplayMonth}
          modifiers={{ hasTrade: (d: Date) => tradeDateKeys.has(formatDateKey(d)) }}
          components={{ DayButton: SidebarDayButton }}
          className="[--cell-size:1.75rem] p-2"
        />
      </div>

      {/* ── Selected date details ── */}
      <div className="mt-2">
        <div className="text-xs font-semibold text-sidebar-foreground">{dateLabel}</div>
        {dayTrades.length > 0 ? (
          <>
            <div className="mt-0.5 flex items-center gap-2 text-[11px] text-muted-foreground">
              <span>{dayTrades.length} trades</span>
              <span style={{ color: dayNet >= 0 ? 'var(--win)' : 'var(--loss)' }}>
                {fmtMoney(dayNet)}
              </span>
            </div>
            {/* Read-only trade list */}
            <div className="scroll-gold mt-2 max-h-[200px] space-y-1 overflow-y-auto pr-0.5">
              {dayTrades.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between rounded-md bg-sidebar-accent/50 px-2 py-1 text-[11px]"
                >
                  <span className="truncate font-medium text-sidebar-foreground">
                    {t.instrument}
                  </span>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span
                      className={cn(
                        'rounded-full px-1.5 py-0.5 text-[9px] font-semibold',
                        SIDE_PILL[t.side]
                      )}
                    >
                      {t.side}
                    </span>
                    <span
                      className={cn(
                        'rounded-full px-1.5 py-0.5 text-[9px] font-semibold',
                        RESULT_PILL[t.result]
                      )}
                    >
                      {t.result}
                    </span>
                    <span
                      className="font-mono font-semibold"
                      style={{ color: amountColor(t.amount) }}
                    >
                      {fmtMoney(t.amount)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="mt-1 text-[11px] text-muted-foreground">No trades on this date</p>
        )}
      </div>
    </div>
  )
}
