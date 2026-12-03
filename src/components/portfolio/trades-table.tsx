'use client'

import * as React from 'react'
import {
  Trash2, Pencil, ArrowDownUp, Loader2, Inbox, ImageIcon, ExternalLink,
  Download, X, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import {
  Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
} from '@/components/ui/tooltip'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader,
  AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import {
  Popover, PopoverContent, PopoverTrigger,
} from '@/components/ui/popover'
import { useDeleteTrade } from '@/hooks/use-trades'
import { type Trade } from '@/lib/trade-types'
import { useToast } from '@/hooks/use-toast'
import { EditTradeDialog } from '@/components/portfolio/edit-trade-dialog'
import { ImageModal } from '@/components/portfolio/image-modal'
import { cn } from '@/lib/utils'

type SortKey = 'date' | 'time' | 'instrument' | 'lotSize' | 'side' | 'result' | 'amount'

function fmtDate(iso: string): string {
  const d = new Date(iso)
  const y = d.getFullYear()
  const m = (d.getMonth() + 1).toString().padStart(2, '0')
  const day = d.getDate().toString().padStart(2, '0')
  return `${y}-${m}-${day}`
}

function fmtTime(iso: string): string {
  const d = new Date(iso)
  const h = d.getHours().toString().padStart(2, '0')
  const m = d.getMinutes().toString().padStart(2, '0')
  return `${h}:${m}`
}

function fmtMoney(n: number): string {
  const sign = n > 0 ? '+' : n < 0 ? '-' : ''
  return `${sign}$${Math.abs(n).toFixed(2)}`
}

const sideBadge: Record<string, string> = {
  BUY: 'bg-[var(--win-bg)] text-[var(--win)]',
  SELL: 'bg-[var(--loss-bg)] text-[var(--loss)]',
}

const resultBadge: Record<string, string> = {
  TP: 'bg-[var(--win-bg)] text-[var(--win)]',
  SL: 'bg-[var(--loss-bg)] text-[var(--loss)]',
  BE: 'bg-[var(--be-bg)] text-[var(--be)]',
}

const resultLabel: Record<string, string> = {
  TP: 'Win',
  SL: 'Loss',
  BE: 'Breakeven',
}

/* ── Comment cell — Tooltip on desktop (hover), Popover on mobile (tap) ── */
function CommentCell({ comment }: { comment: string }) {
  const [isTouch, setIsTouch] = React.useState(false)
  React.useEffect(() => {
    setIsTouch('ontouchstart' in window || navigator.maxTouchPoints > 0)
  }, [])

  if (comment.length <= 50) {
    return (
      <span className="max-w-full truncate text-center text-xs text-muted-foreground">
        {comment}
      </span>
    )
  }

  if (!isTouch) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="max-w-full cursor-help truncate text-center text-xs text-muted-foreground">
              {comment}
            </span>
          </TooltipTrigger>
          <TooltipContent className="max-w-xs whitespace-normal break-words">
            {comment}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    )
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <span className="max-w-full cursor-pointer truncate text-center text-xs text-muted-foreground underline decoration-dotted decoration-muted-foreground/40 underline-offset-2">
          {comment}
        </span>
      </PopoverTrigger>
      <PopoverContent side="top" align="center" sideOffset={8} collisionPadding={16} className="max-w-xs whitespace-normal break-words text-xs z-[200]">
        {comment}
      </PopoverContent>
    </Popover>
  )
}

function SortHeader({
  k, label, sortKey, sortDir, onToggle, className,
}: {
  k: SortKey; label: string; sortKey: SortKey; sortDir: 'asc' | 'desc'; onToggle: (k: SortKey) => void; className?: string
}) {
  return (
    <TableHead className={className}>
      <button
        onClick={() => onToggle(k)}
        className="inline-flex items-center gap-1 text-xs font-medium uppercase tracking-wide hover:text-foreground"
      >
        {label}
        <ArrowDownUp className={cn('h-3 w-3 transition-opacity', sortKey === k ? 'opacity-100 text-primary' : 'opacity-30')} />
      </button>
    </TableHead>
  )
}

const PER_PAGE_OPTIONS = [10, 20, 50]

export function TradesTable({ trades }: { trades: Trade[] }) {
  const { toast } = useToast()
  const del = useDeleteTrade()
  const [sortKey, setSortKey] = React.useState<SortKey>('date')
  const [sortDir, setSortDir] = React.useState<'asc' | 'desc'>('desc')
  const [editTrade, setEditTrade] = React.useState<Trade | null>(null)
  const [imageState, setImageState] = React.useState<{ src: string; title: string } | null>(null)

  // Row selection state
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set())
  // Pagination state
  const [page, setPage] = React.useState(1)
  const [perPage, setPerPage] = React.useState(10)
  const [goToPage, setGoToPage] = React.useState('')

  const toggleSort = (k: SortKey) => {
    if (sortKey === k) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(k)
      setSortDir('desc')
    }
  }

  const sorted = React.useMemo(() => {
    const arr = [...trades]
    arr.sort((a, b) => {
      let av: string | number
      let bv: string | number
      switch (sortKey) {
        case 'date':
        case 'time':
          av = new Date(a.tradeAt).getTime()
          bv = new Date(b.tradeAt).getTime()
          break
        case 'instrument':
          av = (a.instrument || '').toLowerCase()
          bv = (b.instrument || '').toLowerCase()
          break
        case 'lotSize':
          av = a.lotSize ?? -1
          bv = b.lotSize ?? -1
          break
        case 'side':
          av = a.side
          bv = b.side
          break
        case 'result':
          av = a.result
          bv = b.result
          break
        case 'amount':
          av = a.amount
          bv = b.amount
          break
      }
      if (av < bv) return sortDir === 'asc' ? -1 : 1
      if (av > bv) return sortDir === 'asc' ? 1 : -1
      return 0
    })
    return arr
  }, [trades, sortKey, sortDir])

  // Reset to page 1 when data changes (filters/sort).
  React.useEffect(() => { setPage(1) }, [trades, sortKey, sortDir])

  // Clean up selection when trades change (deleted/filtered).
  React.useEffect(() => {
    setSelectedIds((prev) => {
      const ids = new Set(trades.map((t) => t.id))
      const next = new Set<string>()
      prev.forEach((id) => { if (ids.has(id)) next.add(id) })
      return next.size === prev.size ? prev : next
    })
  }, [trades])

  const totalPages = Math.max(1, Math.ceil(sorted.length / perPage))
  const currentPage = Math.min(page, totalPages)
  const pageStart = (currentPage - 1) * perPage
  const pageTrades = sorted.slice(pageStart, pageStart + perPage)

  const allOnPageSelected = pageTrades.length > 0 && pageTrades.every((t) => selectedIds.has(t.id))
  const someOnPageSelected = pageTrades.some((t) => selectedIds.has(t.id))

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleSelectAllOnPage = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (allOnPageSelected) {
        pageTrades.forEach((t) => next.delete(t.id))
      } else {
        pageTrades.forEach((t) => next.add(t.id))
      }
      return next
    })
  }

  const clearSelection = () => setSelectedIds(new Set())

  const handleDelete = async (id: string) => {
    try {
      await del.mutateAsync(id)
      toast({ title: 'Trade deleted' })
    } catch (e) {
      toast({ title: 'Delete failed', description: e instanceof Error ? e.message : 'Unknown error', variant: 'destructive' })
    }
  }

  const handleBulkDelete = async () => {
    const ids = Array.from(selectedIds)
    let ok = 0
    let fail = 0
    for (const id of ids) {
      try {
        await del.mutateAsync(id)
        ok++
      } catch {
        fail++
      }
    }
    clearSelection()
    if (fail === 0) {
      toast({ title: `${ok} trade${ok === 1 ? '' : 's'} deleted` })
    } else {
      toast({ title: `${ok} deleted, ${fail} failed`, variant: 'destructive' })
    }
  }

  const handleBulkExport = () => {
    const selected = sorted.filter((t) => selectedIds.has(t.id))
    const headers = ['Date', 'Time', 'Instrument', 'Side', 'Result', 'Amount', 'Lot', 'Strategy', 'Comment']
    const rows = selected.map((t) => [
      fmtDate(t.tradeAt), fmtTime(t.tradeAt), t.instrument, t.side, t.result,
      t.amount.toFixed(2), t.lotSize ?? '', t.strategy ?? '', (t.comment || '').replace(/"/g, '""'),
    ])
    const csv = [headers, ...rows].map((r) => r.map((c) => `"${c}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `selected-trades-${Date.now()}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleGoToPage = () => {
    const n = parseInt(goToPage, 10)
    if (!isNaN(n) && n >= 1 && n <= totalPages) {
      setPage(n)
      setGoToPage('')
    }
  }

  // Page number array with ellipsis
  const pageNumbers: (number | '…')[] = React.useMemo(() => {
    const total = totalPages
    const cur = currentPage
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
    const pages: (number | '…')[] = [1]
    if (cur > 3) pages.push('…')
    for (let i = Math.max(2, cur - 1); i <= Math.min(total - 1, cur + 1); i++) pages.push(i)
    if (cur < total - 2) pages.push('…')
    pages.push(total)
    return pages
  }, [currentPage, totalPages])

  if (trades.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/60 bg-card/40 py-16 text-center">
        <Inbox className="h-10 w-10 text-muted-foreground/40" />
        <p className="mt-3 text-sm font-medium">No trades match your filters</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Adjust the filters above or add a new trade.
        </p>
      </div>
    )
  }

  return (
    <>
      {/* Edit dialog */}
      {editTrade && (
        <EditTradeDialog
          trade={editTrade}
          open={!!editTrade}
          onOpenChange={(o) => !o && setEditTrade(null)}
        />
      )}

      {/* Image modal */}
      {imageState && (
        <ImageModal
          open={!!imageState}
          onOpenChange={(o) => !o && setImageState(null)}
          src={imageState.src}
          title={imageState.title}
        />
      )}

      {/* Table */}
      <div className="overflow-hidden">
        <div className="scroll-gold max-h-[40rem] overflow-auto">
          <Table style={{ tableLayout: 'fixed', width: '100%', minWidth: '780px' }}>
            <TableHeader className="sticky top-0 z-10 bg-muted/70">
              <TableRow className="border-border hover:bg-transparent">
                {/* Checkbox header — select all on page */}
                <TableHead className="w-[40px] pl-4 align-middle">
                  <Checkbox
                    checked={allOnPageSelected ? true : someOnPageSelected ? 'indeterminate' : false}
                    onCheckedChange={toggleSelectAllOnPage}
                    aria-label="Select all on page"
                    className="border-foreground/30"
                  />
                </TableHead>
                <SortHeader k="date" label="Date" sortKey={sortKey} sortDir={sortDir} onToggle={toggleSort} className="w-[110px] align-middle" />
                <SortHeader k="time" label="Time" sortKey={sortKey} sortDir={sortDir} onToggle={toggleSort} className="w-[55px] align-middle" />
                <SortHeader k="instrument" label="Instrument" sortKey={sortKey} sortDir={sortDir} onToggle={toggleSort} className="w-[80px] align-middle" />
                <SortHeader k="lotSize" label="Lot" sortKey={sortKey} sortDir={sortDir} onToggle={toggleSort} className="w-[50px] text-center align-middle" />
                <SortHeader k="side" label="Side" sortKey={sortKey} sortDir={sortDir} onToggle={toggleSort} className="w-[60px] align-middle" />
                <SortHeader k="result" label="Result" sortKey={sortKey} sortDir={sortDir} onToggle={toggleSort} className="w-[80px] align-middle" />
                <SortHeader k="amount" label="Amount" sortKey={sortKey} sortDir={sortDir} onToggle={toggleSort} className="w-[80px] text-center align-middle" />
                <TableHead className="w-[100px] align-middle">Comment</TableHead>
                <TableHead className="w-[70px] text-center align-middle">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pageTrades.map((t) => {
                const selected = selectedIds.has(t.id)
                return (
                  <TableRow
                    key={t.id}
                    className={cn(
                      'border-border transition-colors',
                      selected ? 'bg-accent' : 'hover:bg-muted/30'
                    )}
                  >
                    {/* Checkbox cell */}
                    <TableCell className="pl-4 align-middle">
                      <Checkbox
                        checked={selected}
                        onCheckedChange={() => toggleSelect(t.id)}
                        aria-label={`Select trade ${t.instrument}`}
                        className="border-foreground/30"
                      />
                    </TableCell>
                    <TableCell className="font-mono text-xs align-middle">{fmtDate(t.tradeAt)}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground align-middle">{fmtTime(t.tradeAt)}</TableCell>
                    <TableCell className="text-xs align-middle">
                      {t.instrument ? (
                        <span className="font-medium text-foreground">{t.instrument}</span>
                      ) : (
                        <span className="text-muted-foreground/40">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-center font-mono text-xs text-muted-foreground align-middle">
                      {t.lotSize != null ? t.lotSize : <span className="text-muted-foreground/40">—</span>}
                    </TableCell>
                    <TableCell className="align-middle">
                      <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold', sideBadge[t.side])}>
                        {t.side}
                      </span>
                    </TableCell>
                    <TableCell className="align-middle">
                      <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold', resultBadge[t.result])}>
                        {resultLabel[t.result] ?? t.result}
                      </span>
                    </TableCell>
                    <TableCell
                      className={cn(
                        'text-center font-mono text-sm font-semibold align-middle',
                        t.amount > 0 ? 'text-[var(--win)]' : t.amount < 0 ? 'text-[var(--loss)]' : 'text-muted-foreground'
                      )}
                    >
                      {fmtMoney(t.amount)}
                    </TableCell>
                    <TableCell className="overflow-hidden align-middle">
                      <div className="flex flex-col items-center gap-1">
                        {t.comment ? (
                          <CommentCell comment={t.comment} />
                        ) : (
                          <span className="text-xs text-muted-foreground/40">—</span>
                        )}
                        {t.imageUrl && (
                          t.imageKind === 'link' ? (
                            <a
                              href={t.imageUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex w-fit items-center gap-1 rounded-md border border-border/50 bg-background px-1.5 py-0.5 text-[10px] font-medium text-primary transition-colors hover:bg-primary/10"
                            >
                              <ExternalLink className="h-2.5 w-2.5" />
                              screenshot
                            </a>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setImageState({ src: t.imageUrl!, title: `${t.side} ${t.result} · ${fmtDate(t.tradeAt)} ${fmtTime(t.tradeAt)}` })}
                              className="inline-flex w-fit items-center gap-1 rounded-md border border-border/50 bg-background px-1.5 py-0.5 text-[10px] font-medium text-primary transition-colors hover:bg-primary/10"
                            >
                              <ImageIcon className="h-2.5 w-2.5" />
                              View Image
                            </button>
                          )
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-center align-middle">
                      <div className="flex items-center justify-center gap-0.5">
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-primary" aria-label="Edit trade" onClick={() => setEditTrade(t)}>
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Edit</TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" aria-label="Delete trade">
                              {del.isPending && del.variables === t.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Trash2 className="h-3.5 w-3.5" />
                              )}
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete this trade?</AlertDialogTitle>
                              <AlertDialogDescription>
                                {t.side} · {t.result} · {fmtDate(t.tradeAt)} {fmtTime(t.tradeAt)} — this cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDelete(t.id)}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              >
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>

        {/* Pagination footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3">
          {/* Left: per-page selector */}
          <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
            <span>Showing per page</span>
            <select
              value={perPage}
              onChange={(e) => { setPerPage(Number(e.target.value)); setPage(1) }}
              className="h-8 rounded-lg border border-border bg-card px-2 text-[13px] text-foreground outline-none"
            >
              {PER_PAGE_OPTIONS.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
            <span className="ml-2 text-foreground">{sorted.length} {sorted.length === 1 ? 'trade' : 'trades'}</span>
          </div>

          {/* Center: page numbers */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setPage(1)}
              disabled={currentPage <= 1}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted disabled:opacity-30 disabled:hover:bg-transparent"
              aria-label="First page"
            >
              <ChevronsLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted disabled:opacity-30 disabled:hover:bg-transparent"
              aria-label="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            {pageNumbers.map((pn, i) =>
              pn === '…' ? (
                <span key={`e${i}`} className="px-2 text-[13px] text-muted-foreground">…</span>
              ) : (
                <button
                  key={pn}
                  type="button"
                  onClick={() => setPage(pn)}
                  className={cn(
                    'flex h-8 min-w-[32px] items-center justify-center rounded-lg px-2 text-[13px] font-medium transition-colors',
                    pn === currentPage
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  {pn}
                </button>
              )
            )}
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted disabled:opacity-30 disabled:hover:bg-transparent"
              aria-label="Next page"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setPage(totalPages)}
              disabled={currentPage >= totalPages}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted disabled:opacity-30 disabled:hover:bg-transparent"
              aria-label="Last page"
            >
              <ChevronsRight className="h-4 w-4" />
            </button>
          </div>

          {/* Right: go to page */}
          {totalPages > 1 && (
            <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
              <span>Go to page</span>
              <input
                type="number"
                min={1}
                max={totalPages}
                value={goToPage}
                onChange={(e) => setGoToPage(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleGoToPage() }}
                className="h-8 w-16 rounded-lg border border-border bg-card px-2 text-[13px] text-foreground outline-none"
              />
              <button
                type="button"
                onClick={handleGoToPage}
                className="flex h-8 items-center rounded-lg border border-border bg-card px-3 text-[13px] font-medium text-foreground transition-colors hover:bg-muted"
              >
                Go
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Floating bulk action bar — slide-up when >=1 selected */}
      {selectedIds.size > 0 && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <div className="flex items-center gap-2 rounded-xl border border-border bg-popover px-3 py-2.5 shadow-lg">
            <span className="px-1 text-[13px] font-medium text-foreground">
              {selectedIds.size} Selected
            </span>
            <div className="h-5 w-px bg-border" />
            <button
              type="button"
              onClick={handleBulkExport}
              className="flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-[13px] font-medium text-foreground transition-colors hover:bg-muted"
            >
              <Download className="h-3.5 w-3.5" />
              Export
            </button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <button
                  type="button"
                  className="flex h-8 items-center gap-1.5 rounded-lg bg-destructive px-3 text-[13px] font-medium text-destructive-foreground transition-opacity hover:opacity-90"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete {selectedIds.size} trade{selectedIds.size === 1 ? '' : 's'}?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently delete {selectedIds.size} selected trade{selectedIds.size === 1 ? '' : 's'}. This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleBulkDelete}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Delete all
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <button
              type="button"
              onClick={clearSelection}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              aria-label="Clear selection"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </>
  )
}
