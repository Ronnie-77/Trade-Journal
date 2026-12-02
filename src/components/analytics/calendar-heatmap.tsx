'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import { CalendarDays, TrendingUp, TrendingDown } from 'lucide-react'
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from '@/components/ui/card'
import { type Trade } from '@/lib/trade-types'
import { fmtMoney } from '@/lib/trade-stats'
import { cn } from '@/lib/utils'

interface DayCell {
  date: string
  net: number
  trades: number
  day: number
  month: number
  year: number
  weekday: number
}

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function CalendarHeatmap({ trades }: { trades: Trade[] }) {
  // Aggregate trades by day
  const dayMap = React.useMemo(() => {
    const map = new Map<string, { net: number; trades: number }>()
    for (const t of trades) {
      const d = new Date(t.tradeAt)
      const key = `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}-${d.getDate().toString().padStart(2, '0')}`
      const cur = map.get(key) ?? { net: 0, trades: 0 }
      cur.net += t.amount
      cur.trades++
      map.set(key, cur)
    }
    return map
  }, [trades])

  // Build calendar grid for last ~6 months
  const cells = React.useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const startDate = new Date(today)
    startDate.setDate(startDate.getDate() - 180) // ~6 months

    // Adjust to start on a Sunday
    while (startDate.getDay() !== 0) {
      startDate.setDate(startDate.getDate() - 1)
    }

    const arr: DayCell[] = []
    const cur = new Date(startDate)
    while (cur <= today) {
      const key = `${cur.getFullYear()}-${(cur.getMonth() + 1).toString().padStart(2, '0')}-${cur.getDate().toString().padStart(2, '0')}`
      const data = dayMap.get(key)
      arr.push({
        date: key,
        net: data?.net ?? 0,
        trades: data?.trades ?? 0,
        day: cur.getDate(),
        month: cur.getMonth(),
        year: cur.getFullYear(),
        weekday: cur.getDay(),
      })
      cur.setDate(cur.getDate() + 1)
    }
    return arr
  }, [dayMap])

  // Group into weeks (columns of 7)
  const weeks = React.useMemo(() => {
    const w: DayCell[][] = []
    for (let i = 0; i < cells.length; i += 7) {
      w.push(cells.slice(i, i + 7))
    }
    return w
  }, [cells])

  // Find max abs net for color scaling
  const maxAbs = React.useMemo(() => {
    let max = 0
    for (const c of cells) {
      if (Math.abs(c.net) > max) max = Math.abs(c.net)
    }
    return Math.max(max, 1)
  }, [cells])

  // Stats
  const greenDays = cells.filter((c) => c.net > 0).length
  const redDays = cells.filter((c) => c.net < 0).length
  const totalNet = cells.reduce((s, c) => s + c.net, 0)

  // Returns a CSS color string (token-based) for a day cell.
  // Profit → var(--win) tinted by intensity, Loss → var(--loss) tinted,
  // No-trade → var(--border) for an empty/muted look.
  function getColor(net: number, trades: number): string {
    if (trades === 0) return 'color-mix(in srgb, var(--border) 55%, transparent)'
    const intensity = Math.min(1, Math.abs(net) / maxAbs)
    if (net > 0) {
      const pct = 30 + intensity * 50 // 30% → 80%
      return `color-mix(in srgb, var(--win) ${pct}%, transparent)`
    }
    if (net < 0) {
      const pct = 30 + intensity * 50
      return `color-mix(in srgb, var(--loss) ${pct}%, transparent)`
    }
    return 'color-mix(in srgb, var(--muted) 40%, transparent)'
  }

  // Month labels — positioned at the first week column of each new month.
  // Only emit a label if there's >= 3 weeks of horizontal spacing since the
  // previous label, otherwise adjacent labels visually merge (e.g. "MayJun").
  const monthLabels = React.useMemo(() => {
    const labels: { label: string; col: number }[] = []
    let lastMonth = -1
    let lastLabeledCol = -10
    weeks.forEach((week, col) => {
      const firstDay = week[0]
      if (!firstDay) return
      if (firstDay.month !== lastMonth) {
        if (labels.length === 0 || col - lastLabeledCol >= 3) {
          labels.push({ label: MONTH_LABELS[firstDay.month], col })
          lastLabeledCol = col
        }
        lastMonth = firstDay.month
      }
    })
    return labels
  }, [weeks])

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.4 }}
      className="mb-6"
    >
      <Card className="border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <CalendarDays className="h-4 w-4 text-primary" />
            Trade Calendar
          </CardTitle>
          <CardDescription>
            Last 6 months · {greenDays} green · {redDays} red · Total{' '}
            <span className={totalNet >= 0 ? 'text-[var(--win)]' : 'text-[var(--loss)]'}>
              {fmtMoney(totalNet)}
            </span>
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Calendar grid — fills the full card width.
              CSS grid: first column is the weekday-label gutter, then one
              1fr column per week so the weeks spread across the container. */}
          <div className="w-full">
            <div
              className="grid gap-[3px]"
              style={{
                gridTemplateColumns: `1.5rem repeat(${weeks.length}, minmax(0, 1fr))`,
              }}
            >
              {/* Row 1: month labels (corner gutter cell left empty) */}
              <div />
              {weeks.map((_, col) => {
                const label = monthLabels.find((m) => m.col === col)
                return (
                  <div
                    key={col}
                    className="overflow-visible whitespace-nowrap text-left text-[9px] text-muted-foreground"
                  >
                    {label ? label.label : ''}
                  </div>
                )
              })}

              {/* Rows 2-8: weekday label + one cell per week for that weekday */}
              {WEEKDAY_LABELS.map((day, i) => (
                <React.Fragment key={i}>
                  <div
                    className={cn(
                      'flex items-center text-[9px] text-muted-foreground',
                      i % 2 === 0 ? 'opacity-70' : 'opacity-0'
                    )}
                  >
                    {day}
                  </div>
                  {weeks.map((week, col) => {
                    const cell = week[i]
                    if (!cell) {
                      return (
                        <div
                          key={col}
                          className="aspect-square rounded-[2px] bg-[color-mix(in_srgb,var(--muted)_25%,transparent)]"
                        />
                      )
                    }
                    return (
                      <div
                        key={cell.date}
                        style={{
                          backgroundColor: getColor(cell.net, cell.trades),
                        }}
                        className="aspect-square cursor-pointer rounded-[2px] transition-transform hover:z-10 hover:scale-125 hover:ring-1 hover:ring-border"
                        title={`${cell.date} · ${fmtMoney(cell.net)} · ${cell.trades} trades`}
                      />
                    )
                  })}
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* Legend — bottom-left: Loss / No trades / Profit.
              Bottom-right: green/red day counts + total P&L. */}
          <div className="mt-4 flex items-center gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span
                className="h-3 w-3 rounded-[2px]"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--loss) 40%, transparent)',
                }}
              />
              Loss
            </span>
            <span className="flex items-center gap-1.5">
              <span
                className="h-3 w-3 rounded-[2px]"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--border) 55%, transparent)',
                }}
              />
              No trades
            </span>
            <span className="flex items-center gap-1.5">
              <span
                className="h-3 w-3 rounded-[2px]"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--win) 40%, transparent)',
                }}
              />
              Profit
            </span>
            <span className="ml-auto flex items-center gap-2">
              <TrendingUp className="h-3 w-3 text-[var(--win)]" />
              {greenDays} days
              <TrendingDown className="ml-2 h-3 w-3 text-[var(--loss)]" />
              {redDays} days
              <span
                className={cn(
                  'ml-2 font-medium',
                  totalNet >= 0 ? 'text-[var(--win)]' : 'text-[var(--loss)]'
                )}
              >
                {fmtMoney(totalNet)}
              </span>
            </span>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}
