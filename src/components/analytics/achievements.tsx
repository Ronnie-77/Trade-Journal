'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import {
  Trophy, Target, Zap, TrendingUp, Camera, Shield, Flame,
  Award, Star, Crown, Medal, Rocket, DollarSign, Clock, Lock,
} from 'lucide-react'
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from '@/components/ui/card'
import { type Trade } from '@/lib/trade-types'
import { computeStats } from '@/lib/trade-stats'
import { cn } from '@/lib/utils'

interface Achievement {
  id: string
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>
  title: string
  description: string
  unlocked: boolean
  progress?: { current: number; target: number }
  tier: 'bronze' | 'silver' | 'gold' | 'platinum'
}

type TierKey = Achievement['tier']

// Static tier styling — uses literal CSS var strings applied via inline `style`
// so the tier colors render correctly regardless of Tailwind JIT scanning.
const TIER_STYLES: Record<TierKey, { label: string; color: string; bg: string }> = {
  bronze: { label: 'Bronze', color: 'var(--tier-bronze)', bg: 'var(--tier-bronze-bg)' },
  silver: { label: 'Silver', color: 'var(--tier-silver)', bg: 'var(--tier-silver-bg)' },
  gold: { label: 'Gold', color: 'var(--tier-gold)', bg: 'var(--tier-gold-bg)' },
  platinum: { label: 'Platinum', color: 'var(--tier-platinum)', bg: 'var(--tier-platinum-bg)' },
}

type StatusFilter = 'all' | 'unlocked' | 'locked'
type TierFilter = 'all' | TierKey

export function Achievements({ trades }: { trades: Trade[] }) {
  const stats = computeStats(trades)

  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>('all')
  const [tierFilter, setTierFilter] = React.useState<TierFilter>('all')

  const achievements: Achievement[] = React.useMemo(() => {
    const totalTrades = trades.length
    const wins = trades.filter((t) => t.result === 'TP').length
    const losses = trades.filter((t) => t.result === 'SL').length
    const screenshots = trades.filter((t) => t.imageUrl).length
    const withRisk = trades.filter((t) => t.plannedRisk && t.plannedRisk > 0).length
    const profitable = stats.net > 0
    const greenDays = new Set(
      trades.filter((t) => t.amount > 0).map((t) => {
        const d = new Date(t.tradeAt)
        return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
      })
    ).size

    return [
      // Trade count achievements
      { id: 'first-trade', icon: Rocket, title: 'First Steps', description: 'Log your first trade', unlocked: totalTrades >= 1, progress: { current: Math.min(totalTrades, 1), target: 1 }, tier: 'bronze' as const },
      { id: 'ten-trades', icon: Target, title: 'Getting Serious', description: 'Log 10 trades', unlocked: totalTrades >= 10, progress: { current: Math.min(totalTrades, 10), target: 10 }, tier: 'bronze' as const },
      { id: 'fifty-trades', icon: Target, title: 'Dedicated Trader', description: 'Log 50 trades', unlocked: totalTrades >= 50, progress: { current: Math.min(totalTrades, 50), target: 50 }, tier: 'silver' as const },
      { id: 'hundred-trades', icon: Trophy, title: 'Century Club', description: 'Log 100 trades', unlocked: totalTrades >= 100, progress: { current: Math.min(totalTrades, 100), target: 100 }, tier: 'gold' as const },
      { id: 'five-hundred', icon: Crown, title: 'Trading Machine', description: 'Log 500 trades', unlocked: totalTrades >= 500, progress: { current: Math.min(totalTrades, 500), target: 500 }, tier: 'platinum' as const },

      // Win streak achievements
      { id: 'streak-3', icon: Flame, title: 'Hot Streak', description: 'Win 3 trades in a row', unlocked: stats.maxWinStreak >= 3, progress: { current: Math.min(stats.maxWinStreak, 3), target: 3 }, tier: 'bronze' as const },
      { id: 'streak-5', icon: Flame, title: 'On Fire', description: 'Win 5 trades in a row', unlocked: stats.maxWinStreak >= 5, progress: { current: Math.min(stats.maxWinStreak, 5), target: 5 }, tier: 'silver' as const },
      { id: 'streak-10', icon: Flame, title: 'Unstoppable', description: 'Win 10 trades in a row', unlocked: stats.maxWinStreak >= 10, progress: { current: Math.min(stats.maxWinStreak, 10), target: 10 }, tier: 'gold' as const },

      // Profitability achievements
      { id: 'first-profit', icon: DollarSign, title: 'In the Green', description: 'Achieve positive net P&L', unlocked: profitable && totalTrades >= 3, progress: { current: profitable && totalTrades >= 3 ? 1 : 0, target: 1 }, tier: 'bronze' as const },
      { id: 'profit-100', icon: DollarSign, title: 'Century Profit', description: 'Reach $100 net profit', unlocked: stats.net >= 100, progress: { current: Math.min(Math.max(stats.net, 0), 100), target: 100 }, tier: 'silver' as const },
      { id: 'profit-1000', icon: DollarSign, title: 'Grand Profit', description: 'Reach $1,000 net profit', unlocked: stats.net >= 1000, progress: { current: Math.min(Math.max(stats.net, 0), 1000), target: 1000 }, tier: 'gold' as const },
      { id: 'profit-10000', icon: Crown, title: 'Profit Legend', description: 'Reach $10,000 net profit', unlocked: stats.net >= 10000, progress: { current: Math.min(Math.max(stats.net, 0), 10000), target: 10000 }, tier: 'platinum' as const },

      // Win rate achievements
      { id: 'wr-50', icon: Star, title: 'Coin Flip Beater', description: 'Achieve 50%+ win rate (min 10 trades)', unlocked: stats.winRate >= 50 && totalTrades >= 10, progress: { current: totalTrades >= 10 ? Math.min(stats.winRate, 50) : 0, target: 50 }, tier: 'bronze' as const },
      { id: 'wr-60', icon: Star, title: 'Sharp Shooter', description: 'Achieve 60%+ win rate (min 10 trades)', unlocked: stats.winRate >= 60 && totalTrades >= 10, progress: { current: totalTrades >= 10 ? Math.min(stats.winRate, 60) : 0, target: 60 }, tier: 'silver' as const },
      { id: 'wr-70', icon: Star, title: 'Elite Trader', description: 'Achieve 70%+ win rate (min 20 trades)', unlocked: stats.winRate >= 70 && totalTrades >= 20, progress: { current: totalTrades >= 20 ? Math.min(stats.winRate, 70) : 0, target: 70 }, tier: 'gold' as const },

      // Consistency achievements
      { id: 'green-days-5', icon: TrendingUp, title: 'Consistent', description: '5 profitable trading days', unlocked: greenDays >= 5, progress: { current: Math.min(greenDays, 5), target: 5 }, tier: 'bronze' as const },
      { id: 'green-days-20', icon: TrendingUp, title: 'Consistency King', description: '20 profitable trading days', unlocked: greenDays >= 20, progress: { current: Math.min(greenDays, 20), target: 20 }, tier: 'gold' as const },

      // Risk management achievements
      { id: 'risk-tracker', icon: Shield, title: 'Risk Manager', description: 'Log planned risk on 10 trades', unlocked: withRisk >= 10, progress: { current: Math.min(withRisk, 10), target: 10 }, tier: 'silver' as const },
      { id: 'risk-master', icon: Shield, title: 'Risk Master', description: 'Log planned risk on 50 trades', unlocked: withRisk >= 50, progress: { current: Math.min(withRisk, 50), target: 50 }, tier: 'gold' as const },

      // Screenshot achievements
      { id: 'screenshot-5', icon: Camera, title: 'Visual Logger', description: 'Add screenshots to 5 trades', unlocked: screenshots >= 5, progress: { current: Math.min(screenshots, 5), target: 5 }, tier: 'bronze' as const },
      { id: 'screenshot-20', icon: Camera, title: 'Chart Master', description: 'Add screenshots to 20 trades', unlocked: screenshots >= 20, progress: { current: Math.min(screenshots, 20), target: 20 }, tier: 'silver' as const },

      // Profit factor achievements
      { id: 'pf-2', icon: Award, title: 'Edge Master', description: 'Achieve profit factor of 2.0+', unlocked: stats.profitFactor >= 2 && totalTrades >= 5, progress: { current: totalTrades >= 5 ? Math.min(stats.profitFactor, 2) : 0, target: 2 }, tier: 'silver' as const },
      { id: 'pf-3', icon: Award, title: 'Edge Legend', description: 'Achieve profit factor of 3.0+', unlocked: stats.profitFactor >= 3 && totalTrades >= 10, progress: { current: totalTrades >= 10 ? Math.min(stats.profitFactor, 3) : 0, target: 3 }, tier: 'platinum' as const },
    ]
  }, [trades, stats])

  const unlockedCount = achievements.filter((a) => a.unlocked).length
  const totalCount = achievements.length
  const progressPct = totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0

  const filtered = achievements.filter((a) => {
    if (statusFilter === 'unlocked' && !a.unlocked) return false
    if (statusFilter === 'locked' && a.unlocked) return false
    if (tierFilter !== 'all' && a.tier !== tierFilter) return false
    return true
  })

  const statusTabs: { key: StatusFilter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'unlocked', label: 'Unlocked' },
    { key: 'locked', label: 'Locked' },
  ]

  const tierTabs: { key: TierFilter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'bronze', label: 'Bronze' },
    { key: 'silver', label: 'Silver' },
    { key: 'gold', label: 'Gold' },
    { key: 'platinum', label: 'Platinum' },
  ]

  function pillClasses(active: boolean) {
    return cn(
      'rounded-full px-3 py-1 text-xs font-medium transition-colors',
      active
        ? 'bg-primary text-primary-foreground'
        : 'border border-border bg-card text-muted-foreground hover:bg-muted'
    )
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
            <Trophy className="h-4 w-4 text-primary" />
            Achievements
          </CardTitle>
          <CardDescription>
            {unlockedCount} of {totalCount} unlocked
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Progress bar */}
          <div className="mb-4">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-medium text-foreground">
                {unlockedCount} of {totalCount} unlocked
              </span>
              <span className="tabular-nums text-muted-foreground">{progressPct}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${progressPct}%`, backgroundColor: 'var(--primary)' }}
              />
            </div>
          </div>

          {/* Filter tabs */}
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              {statusTabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={pillClasses(statusFilter === tab.key)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="mx-1 h-4 w-px bg-border" />
            <div className="flex items-center gap-1.5">
              {tierTabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setTierFilter(tab.key)}
                  className={pillClasses(tierFilter === tab.key)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Card grid */}
          {filtered.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {filtered.map((a) => {
                const tierStyle = TIER_STYLES[a.tier]
                return (
                  <div
                    key={a.id}
                    className={cn(
                      'relative flex flex-col items-center overflow-hidden rounded-xl border border-border bg-card p-4 text-center',
                      !a.unlocked && 'opacity-60'
                    )}
                  >
                    {/* Tier tint background overlay for unlocked achievements */}
                    {a.unlocked && (
                      <div
                        className="pointer-events-none absolute inset-0"
                        style={{ backgroundColor: tierStyle.bg }}
                      />
                    )}
                    {/* Icon */}
                    <div className="relative z-10 mb-2">
                      {a.unlocked ? (
                        <a.icon
                          className="h-8 w-8"
                          style={{ color: tierStyle.color }}
                        />
                      ) : (
                        <div className="relative">
                          <a.icon className="h-8 w-8 text-muted-foreground grayscale" />
                          <Lock
                            className="absolute -bottom-1 -right-1 h-4 w-4 text-muted-foreground"
                            strokeWidth={2.5}
                          />
                        </div>
                      )}
                    </div>
                    {/* Title */}
                    <div className="relative z-10 text-sm font-semibold text-foreground">
                      {a.title}
                    </div>
                    {/* Description */}
                    <div className="relative z-10 mt-0.5 text-xs text-muted-foreground">
                      {a.description}
                    </div>
                    {/* Tier badge */}
                    <div className="relative z-10 mt-3 flex items-center gap-1.5">
                      <span
                        className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
                        style={{ backgroundColor: tierStyle.bg, color: tierStyle.color }}
                      >
                        {tierStyle.label}
                      </span>
                      {!a.unlocked && (
                        <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                          Locked
                        </span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="py-8 text-center">
              <Medal className="mx-auto h-10 w-10 text-muted-foreground/40" />
              <p className="mt-3 text-sm text-muted-foreground">
                No achievements match your filters.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  )
}
