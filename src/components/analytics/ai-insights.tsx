'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import { Brain, TrendingUp, TrendingDown, Clock, Target, AlertTriangle, Zap, Check } from 'lucide-react'
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from '@/components/ui/card'
import { type Trade } from '@/lib/trade-types'
import { computeStats, byHour, byDayOfWeek, byInstrument, byStrategy } from '@/lib/trade-stats'
import { cn } from '@/lib/utils'

interface Insight {
  type: 'positive' | 'negative' | 'neutral' | 'warning'
  icon: React.ComponentType<{ className?: string }>
  title: string
  detail: string
}

export function AIInsights({ trades }: { trades: Trade[] }) {
  const insights = React.useMemo(() => {
    if (trades.length < 3) return []
    const list: Insight[] = []
    const stats = computeStats(trades)

    // 1. Best trading hour
    const hours = byHour(trades).filter((h) => h.trades > 0)
    if (hours.length > 0) {
      const bestHour = [...hours].sort((a, b) => b.net - a.net)[0]
      const worstHour = [...hours].sort((a, b) => a.net - b.net)[0]
      if (bestHour.net > 0) {
        list.push({
          type: 'positive',
          icon: Clock,
          title: `Best trading hour: ${bestHour.label}:00`,
          detail: `You've made ${bestHour.net > 0 ? '+' : ''}$${bestHour.net.toFixed(2)} from ${bestHour.trades} trades at this hour. Win rate: ${bestHour.winRate.toFixed(0)}%.`,
        })
      }
      if (worstHour.net < 0 && worstHour.trades >= 2) {
        list.push({
          type: 'warning',
          icon: Clock,
          title: `Avoid trading at ${worstHour.label}:00`,
          detail: `You've lost $${Math.abs(worstHour.net).toFixed(2)} from ${worstHour.trades} trades at this hour. Consider skipping this time slot.`,
        })
      }
    }

    // 2. Best day of week
    const dows = byDayOfWeek(trades).filter((d) => d.trades > 0)
    if (dows.length > 0) {
      const bestDay = [...dows].sort((a, b) => b.net - a.net)[0]
      if (bestDay.net > 0) {
        list.push({
          type: 'positive',
          icon: TrendingUp,
          title: `${bestDay.label} is your best day`,
          detail: `${bestDay.net > 0 ? '+' : ''}$${bestDay.net.toFixed(2)} net with ${bestDay.winRate.toFixed(0)}% win rate across ${bestDay.trades} trades.`,
        })
      }
    }

    // 3. Most profitable instrument
    const instruments = byInstrument(trades)
    const topInstrument = instruments[0]
    if (
      topInstrument &&
      topInstrument.net > 0 &&
      topInstrument.symbol &&
      topInstrument.symbol !== 'Unspecified'
    ) {
      list.push({
        type: 'positive',
        icon: Target,
        title: `Top instrument: ${topInstrument.symbol}`,
        detail: `${topInstrument.net > 0 ? '+' : ''}$${topInstrument.net.toFixed(2)} net from ${topInstrument.trades} trades. Profit factor: ${isFinite(topInstrument.profitFactor) ? topInstrument.profitFactor.toFixed(2) : '∞'}.`,
      })
    }

    // 4. Best strategy
    const strategies = byStrategy(trades)
    const topStrategy = strategies[0]
    if (
      topStrategy &&
      topStrategy.net > 0 &&
      topStrategy.strategy &&
      topStrategy.strategy !== 'Unspecified'
    ) {
      list.push({
        type: 'positive',
        icon: Zap,
        title: `"${topStrategy.strategy}" is working well`,
        detail: `${topStrategy.net > 0 ? '+' : ''}$${topStrategy.net.toFixed(2)} net with ${topStrategy.winRate.toFixed(0)}% win rate. Keep using this setup.`,
      })
    }

    // 5. Win rate insight
    if (stats.winRate >= 60) {
      list.push({
        type: 'positive',
        icon: Check,
        title: `Strong win rate: ${stats.winRate.toFixed(1)}%`,
        detail: `You're winning more than 6 out of 10 trades. Focus on quality over quantity to maintain this.`,
      })
    } else if (stats.winRate < 40 && stats.total >= 5) {
      list.push({
        type: 'warning',
        icon: AlertTriangle,
        title: `Win rate needs attention: ${stats.winRate.toFixed(1)}%`,
        detail: `Less than 40% win rate. Consider reviewing your entry criteria or reducing trade frequency.`,
      })
    }

    // 6. Profit factor insight
    if (stats.profitFactor > 2) {
      list.push({
        type: 'positive',
        icon: TrendingUp,
        title: `Excellent profit factor: ${isFinite(stats.profitFactor) ? stats.profitFactor.toFixed(2) : '∞'}`,
        detail: `Your profits are more than double your losses. This is a sustainable trading approach.`,
      })
    } else if (stats.profitFactor < 1 && stats.total >= 5) {
      list.push({
        type: 'negative',
        icon: TrendingDown,
        title: `Profit factor below 1: ${stats.profitFactor.toFixed(2)}`,
        detail: `You're losing more than you're making. Focus on cutting losses early or improving entry quality.`,
      })
    }

    // 7. Max drawdown insight
    if (stats.maxDrawdown > 0) {
      list.push({
        type: stats.maxDrawdown > 200 ? 'warning' : 'neutral',
        icon: TrendingDown,
        title: `Max drawdown: $${stats.maxDrawdown.toFixed(2)}`,
        detail: `Your largest peak-to-trough drop was $${stats.maxDrawdown.toFixed(2)}. Recovery factor: ${isFinite(stats.recoveryFactor) ? stats.recoveryFactor.toFixed(2) : '∞'}.`,
      })
    }

    // 8. Streak insight
    if (stats.maxWinStreak >= 3) {
      list.push({
        type: 'positive',
        icon: Zap,
        title: `${stats.maxWinStreak} win streak achieved`,
        detail: `Your longest winning streak is ${stats.maxWinStreak} trades. Currently: ${stats.currentStreak > 0 ? `${stats.currentStreak} wins` : stats.currentStreak < 0 ? `${Math.abs(stats.currentStreak)} losses` : 'no streak'}.`,
      })
    }

    // 9. Expectancy insight
    if (stats.expectancy > 0) {
      list.push({
        type: 'positive',
        icon: TrendingUp,
        title: `Positive expectancy: $${stats.expectancy.toFixed(2)}/trade`,
        detail: `On average, you earn $${stats.expectancy.toFixed(2)} per trade. Over 100 trades, that's $${(stats.expectancy * 100).toFixed(2)}.`,
      })
    }

    // 10. Risk management insight
    const tradesWithRisk = trades.filter((t) => t.plannedRisk && t.plannedRisk > 0)
    const riskUsage = trades.length > 0 ? (tradesWithRisk.length / trades.length) * 100 : 0
    if (riskUsage < 50 && trades.length >= 10) {
      list.push({
        type: 'warning',
        icon: AlertTriangle,
        title: `Risk tracking: only ${riskUsage.toFixed(0)}% of trades`,
        detail: `You're not logging planned risk on most trades. Tracking R multiples helps identify your true edge.`,
      })
    } else if (riskUsage >= 80) {
      list.push({
        type: 'positive',
        icon: Check,
        title: `Disciplined risk tracking: ${riskUsage.toFixed(0)}%`,
        detail: `You consistently log planned risk. This helps calculate R multiples and evaluate trade quality.`,
      })
    }

    return list
  }, [trades])

  // Show first 4 by default; expand to show all. Hook must run before the
  // early return so React's rules-of-hooks order stays stable across renders.
  const [expanded, setExpanded] = React.useState(false)

  if (insights.length === 0) {
    return null
  }

  const visibleInsights = expanded ? insights : insights.slice(0, 4)

  // Token-based row styles. Positive → win tint + green left border,
  // warning/negative/neutral → be tint + amber left border.
  const typeStyles = {
    positive: {
      icon: 'text-[var(--win)]',
      bg: 'bg-[var(--win-bg)]',
      border: 'border-l-4 border-[var(--win)]',
    },
    negative: {
      icon: 'text-[var(--loss)]',
      bg: 'bg-[var(--be-bg)]',
      border: 'border-l-4 border-[var(--be)]',
    },
    warning: {
      icon: 'text-[var(--be)]',
      bg: 'bg-[var(--be-bg)]',
      border: 'border-l-4 border-[var(--be)]',
    },
    neutral: {
      icon: 'text-[var(--be)]',
      bg: 'bg-[var(--be-bg)]',
      border: 'border-l-4 border-[var(--be)]',
    },
  }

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
            <Brain className="h-4 w-4 text-primary" />
            AI Insights
          </CardTitle>
          <CardDescription>{insights.length} insights found</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {visibleInsights.map((insight, i) => {
            const style = typeStyles[insight.type]
            return (
              <div
                key={i}
                className={cn(
                  'flex items-start gap-3 rounded-lg px-4 py-3',
                  style.bg,
                  style.border
                )}
              >
                <insight.icon
                  className={cn('mt-0.5 h-4 w-4 flex-shrink-0', style.icon)}
                />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-[var(--foreground)]">
                    {insight.title}
                  </div>
                  <div className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    {insight.detail}
                  </div>
                </div>
              </div>
            )
          })}
          {insights.length > 4 && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="mt-1 text-xs text-muted-foreground transition-colors hover:text-[var(--foreground)]"
            >
              {expanded ? 'Show less' : `Show all ${insights.length}`}
            </button>
          )}
        </CardContent>
      </Card>
    </motion.div>
  )
}
