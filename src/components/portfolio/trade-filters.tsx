'use client'

import * as React from 'react'
import { RotateCcw, Calendar as CalendarIcon } from 'lucide-react'
import {
  Popover, PopoverContent, PopoverTrigger,
} from '@/components/ui/popover'
import { Calendar } from '@/components/ui/calendar'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  ToggleGroup, ToggleGroupItem,
} from '@/components/ui/toggle-group'
import { type TradeFilters } from '@/lib/trade-types'
import {
  useAllInstruments, CATEGORY_ORDER, type InstrumentCategory,
} from '@/lib/instruments-store'
import { useAllTrades } from '@/hooks/use-trades'
import { cn } from '@/lib/utils'

function toDateInput(date: Date | undefined): string | undefined {
  if (!date) return undefined
  const y = date.getFullYear()
  const m = (date.getMonth() + 1).toString().padStart(2, '0')
  const d = date.getDate().toString().padStart(2, '0')
  return `${y}-${m}-${d}`
}

interface Props {
  filters: TradeFilters
  onChange: (f: TradeFilters) => void
  resultCount: number
}

export function TradeFilters({ filters, onChange, resultCount }: Props) {
  const hasActive =
    filters.side !== 'ALL' ||
    filters.result !== 'ALL' ||
    (filters.instrument && filters.instrument !== 'ALL') ||
    !!filters.fromDate ||
    !!filters.toDate

  const set = (patch: Partial<TradeFilters>) =>
    onChange({ ...filters, ...patch })

  const clear = () =>
    onChange({
      side: 'ALL',
      result: 'ALL',
      instrument: 'ALL',
      fromDate: undefined,
      toDate: undefined,
    })

  const storeInstruments = useAllInstruments()
  const { data: allTrades } = useAllTrades()

  const filterInstruments: { symbol: string; category?: InstrumentCategory }[] =
    React.useMemo(() => {
      const seen = new Map<string, InstrumentCategory | undefined>()
      for (const i of storeInstruments) seen.set(i.symbol.toUpperCase(), i.category)
      if (allTrades) {
        for (const t of allTrades) {
          const sym = (t.instrument || '').trim().toUpperCase()
          if (!sym) continue
          if (!seen.has(sym)) seen.set(sym, undefined)
        }
      }
      return [...seen.entries()]
        .map(([symbol, category]) => ({ symbol, category }))
        .sort((a, b) => a.symbol.localeCompare(b.symbol))
    }, [storeInstruments, allTrades])

  const groupedFilter = React.useMemo(() => {
    const map = new Map<InstrumentCategory, { symbol: string }[]>()
    for (const i of filterInstruments) {
      const cat = i.category ?? 'Other'
      const arr = map.get(cat) ?? []
      arr.push({ symbol: i.symbol })
      map.set(cat, arr)
    }
    return CATEGORY_ORDER
      .map((c) => ({ category: c, items: map.get(c) ?? [] }))
      .filter((g) => g.items.length > 0)
  }, [filterInstruments])

  // Popover-friendly layout: single column of fields, no card wrapper.
  return (
    <div className="flex flex-col gap-3">
      {/* Date range — two columns */}
      <div className="grid grid-cols-2 gap-3">
        {/* From date */}
        <div>
          <Label className="mb-1.5 block text-[11px] text-muted-foreground">From</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" type="button" size="sm" className="w-full justify-start font-normal">
                <CalendarIcon className="mr-1.5 h-3 w-3 text-muted-foreground" />
                {filters.fromDate || 'Any'}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={filters.fromDate ? new Date(filters.fromDate + 'T00:00:00') : undefined}
                onSelect={(d) => set({ fromDate: toDateInput(d) })}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>

        {/* To date */}
        <div>
          <Label className="mb-1.5 block text-[11px] text-muted-foreground">To</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" type="button" size="sm" className="w-full justify-start font-normal">
                <CalendarIcon className="mr-1.5 h-3 w-3 text-muted-foreground" />
                {filters.toDate || 'Any'}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={filters.toDate ? new Date(filters.toDate + 'T00:00:00') : undefined}
                onSelect={(d) => set({ toDate: toDateInput(d) })}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>

      {/* Instrument */}
      <div>
        <Label className="mb-1.5 block text-[11px] text-muted-foreground">Instrument</Label>
        <Select
          value={filters.instrument || 'ALL'}
          onValueChange={(v) => set({ instrument: v as TradeFilters['instrument'] })}
        >
          <SelectTrigger size="sm" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="max-h-72">
            <SelectItem value="ALL">All instruments</SelectItem>
            {groupedFilter.map((g) => (
              <React.Fragment key={g.category}>
                <SelectItem
                  value={`__grp_${g.category}`}
                  disabled
                  className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70"
                >
                  {g.category}
                </SelectItem>
                {g.items.map((it) => (
                  <SelectItem key={it.symbol} value={it.symbol} className="pl-6 font-mono text-xs">
                    {it.symbol}
                  </SelectItem>
                ))}
              </React.Fragment>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Side — toggle group */}
      <div>
        <Label className="mb-1.5 block text-[11px] text-muted-foreground">Side</Label>
        <ToggleGroup
          type="single"
          value={filters.side || 'ALL'}
          onValueChange={(v) => set({ side: (v as TradeFilters['side']) || 'ALL' })}
          className="w-full"
        >
          <ToggleGroupItem value="ALL" className="flex-1 text-xs data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
            All
          </ToggleGroupItem>
          <ToggleGroupItem value="BUY" className="flex-1 text-xs data-[state=on]:bg-[var(--win)] data-[state=on]:text-white">
            BUY
          </ToggleGroupItem>
          <ToggleGroupItem value="SELL" className="flex-1 text-xs data-[state=on]:bg-[var(--loss)] data-[state=on]:text-white">
            SELL
          </ToggleGroupItem>
        </ToggleGroup>
      </div>

      {/* Result */}
      <div>
        <Label className="mb-1.5 block text-[11px] text-muted-foreground">Result</Label>
        <Select
          value={filters.result || 'ALL'}
          onValueChange={(v) => set({ result: v as TradeFilters['result'] })}
        >
          <SelectTrigger size="sm" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All results</SelectItem>
            <SelectItem value="TP">TP · profit</SelectItem>
            <SelectItem value="SL">SL · loss</SelectItem>
            <SelectItem value="BE">Break-even</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Clear */}
      <Button
        variant="ghost"
        size="sm"
        onClick={clear}
        disabled={!hasActive}
        className={cn('w-full', !hasActive && 'opacity-40')}
      >
        <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
        Clear filters
      </Button>
    </div>
  )
}
