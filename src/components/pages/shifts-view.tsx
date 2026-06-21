'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  Clock,
  Play,
  Square,
  RefreshCw,
  Wallet,
  TrendingUp,
  Receipt,
  AlertTriangle,
  Loader2,
  Printer,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'

import { useAppStore } from '@/store/app-store'
import type { Shift } from '@/lib/types'
import { useIsMobile } from '@/hooks/use-mobile'
import { formatRp, formatDate } from '@/lib/format'
import { printHTML } from '@/lib/export'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '@/components/ui/table'

const ITEMS_PER_PAGE = 10

export function ShiftsView() {
  const { business, user } = useAppStore()
  const isMobile = useIsMobile()

  const [loading, setLoading] = useState(true)
  const [shifts, setShifts] = useState<Shift[]>([])
  const [openShift, setOpenShift] = useState<Shift | null>(null)

  const [openDialog, setOpenDialog] = useState(false)
  const [openingCash, setOpeningCash] = useState('0')
  const [submitting, setSubmitting] = useState(false)

  const [closeDialog, setCloseDialog] = useState(false)
  const [xReport, setXReport] = useState<(Shift & { grossSales?: number }) | null>(null)
  const [countedCash, setCountedCash] = useState('0')
  const [closeNote, setCloseNote] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const [closing, setClosing] = useState(false)

  const [currentPage, setCurrentPage] = useState(1)

  const fetchData = useCallback(async () => {
    if (!business?.id) return
    setLoading(true)
    try {
      const [listRes, openRes] = await Promise.all([
        fetch(`/api/shifts?businessId=${business.id}&limit=100`),
        fetch(`/api/shifts?businessId=${business.id}&open=true`),
      ])
      const listJson = await listRes.json()
      const openJson = await openRes.json()
      setShifts(listJson.data ?? [])
      setOpenShift(openJson.data ?? null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memuat data shift')
    } finally {
      setLoading(false)
    }
  }, [business?.id])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  async function handleOpenShift() {
    if (!business?.id) return
    const employeeName = user?.name ?? 'Kasir'
    setSubmitting(true)
    try {
      const res = await fetch('/api/shifts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId: business.id,
          employeeName,
          openingCash: Number(openingCash) || 0,
        }),
      })
      if (!res.ok) {
        const json = await res.json().catch(() => ({}))
        throw new Error(json.error ?? 'Gagal membuka shift')
      }
      toast.success('Shift dibuka')
      setOpenDialog(false)
      setOpeningCash('0')
      await fetchData()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Terjadi kesalahan')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleOpenCloseDialog() {
    if (!openShift) return
    setCloseDialog(true)
    setCountedCash(String(openShift.openingCash))
    setCloseNote('')
    await refreshXReport()
  }

  async function refreshXReport() {
    if (!openShift) return
    setRefreshing(true)
    try {
      const res = await fetch(`/api/shifts/${openShift.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'refresh', businessId: openShift.businessId }),
      })
      if (!res.ok) throw new Error('Gagal memuat X-report')
      const data = await res.json()
      setXReport(data)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Terjadi kesalahan')
    } finally {
      setRefreshing(false)
    }
  }

  async function handleCloseShift() {
    if (!openShift || !xReport) return
    setClosing(true)
    try {
      const res = await fetch(`/api/shifts/${openShift.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'close',
          businessId: openShift.businessId,
          countedCash: Number(countedCash) || 0,
          note: closeNote,
        }),
      })
      if (!res.ok) {
        const json = await res.json().catch(() => ({}))
        throw new Error(json.error ?? 'Gagal menutup shift')
      }
      const closed = await res.json()
      toast.success(
        `Shift ditutup. Selisih kas: ${formatRp(closed.difference)}`
      )
      setCloseDialog(false)
      setXReport(null)
      await fetchData()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Terjadi kesalahan')
    } finally {
      setClosing(false)
    }
  }

  function printZReport(shift: Shift) {
    const diff = shift.difference
    const diffColor = diff === 0 ? '#16a34a' : diff > 0 ? '#2563eb' : '#dc2626'
    const html = `<div class="receipt">
      <div class="center bold lg">LAPORAN SHIFT (Z-REPORT)</div>
      <div class="center">${escapeHTML(business?.name ?? '')}</div>
      <hr/>
      <div class="sm">No: SHIFT-${String(shift.shiftNumber).padStart(3, '0')}</div>
      <div class="sm">Kasir: ${escapeHTML(shift.employeeName)}</div>
      <div class="sm">Buka: ${formatDate(shift.openedAt, 'dd/MM/yyyy HH:mm')}</div>
      <div class="sm">Tutup: ${shift.closedAt ? formatDate(shift.closedAt, 'dd/MM/yyyy HH:mm') : '-'}</div>
      <hr/>
      ${row('Kas Awal', formatRp(shift.openingCash))}
      ${row('Penjualan Tunai', formatRp(shift.cashSales))}
      ${row('Penjualan Non-Tunai', formatRp(shift.nonCashSales))}
      ${row('Refund', '-' + formatRp(shift.refunds))}
      ${row('Jumlah Transaksi', String(shift.transactionCount))}
      <hr/>
      ${row('Kas Seharusnya', formatRp(shift.expectedCash))}
      ${row('Kas Terhitung', formatRp(shift.countedCash))}
      <div class="bold right lg" style="color:${diffColor}">SELISIH: ${formatRp(diff)}</div>
      ${shift.note ? `<hr/><div class="sm">Catatan: ${escapeHTML(shift.note)}</div>` : ''}
      <hr/><div class="center sm">Dokumen ini sah tanpa tanda tangan</div>
    </div>`
    printHTML(`Z-Report-SHIFT-${shift.shiftNumber}`, html)
  }

  const totalPages = Math.max(1, Math.ceil(shifts.length / ITEMS_PER_PAGE))
  const paginated = shifts.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE)

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Clock className="h-6 w-6 text-emerald-600" />
            Shift Kasir
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Kelola shift kasir dan rekonsiliasi kas (X/Z report)
          </p>
        </div>
        {!openShift ? (
          <Button onClick={() => setOpenDialog(true)} className="gap-2 bg-emerald-600 hover:bg-emerald-700">
            <Play className="h-4 w-4" />
            Buka Shift
          </Button>
        ) : (
          <Button onClick={handleOpenCloseDialog} variant="destructive" className="gap-2">
            <Square className="h-4 w-4" />
            Tutup Shift
          </Button>
        )}
      </div>

      {/* Open shift status */}
      {openShift ? (
        <Card className="border-emerald-200 bg-emerald-50/50 dark:border-emerald-900 dark:bg-emerald-950/20">
          <CardContent className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/40">
                  <Clock className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-semibold">Shift Aktif #{openShift.shiftNumber}</p>
                    <Badge className="bg-emerald-100 text-emerald-700 border-0 dark:bg-emerald-900/40 dark:text-emerald-400">
                      Berjalan
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {openShift.employeeName} · sejak {formatDate(openShift.openedAt)}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-foreground">Kas Awal</p>
                <p className="text-lg font-bold">{formatRp(openShift.openingCash)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center gap-2 p-8">
            <Clock className="h-10 w-10 text-muted-foreground/30" />
            <p className="text-sm text-muted-foreground">Tidak ada shift aktif</p>
            <p className="text-xs text-muted-foreground">Buka shift untuk mulai mencatat penjualan</p>
          </CardContent>
        </Card>
      )}

      {/* History */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Riwayat Shift</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {shifts.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 p-12">
              <Clock className="h-10 w-10 text-muted-foreground/30" />
              <p className="text-sm text-muted-foreground">Belum ada riwayat shift</p>
            </div>
          ) : isMobile ? (
            <div className="space-y-3 p-4">
              {paginated.map((s) => (
                <Card key={s.id}>
                  <CardContent className="p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">Shift #{s.shiftNumber}</span>
                      <ShiftBadge status={s.status} />
                    </div>
                    <p className="text-sm text-muted-foreground">{s.employeeName}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(s.openedAt)} — {s.closedAt ? formatDate(s.closedAt) : '...'}
                    </p>
                    <div className="grid grid-cols-2 gap-2 border-t pt-2 text-xs">
                      <div><span className="text-muted-foreground">Tunai:</span> {formatRp(s.cashSales)}</div>
                      <div><span className="text-muted-foreground">Non-tunai:</span> {formatRp(s.nonCashSales)}</div>
                      <div><span className="text-muted-foreground">Kas:</span> {formatRp(s.countedCash)}</div>
                      <div><span className="text-muted-foreground">Selisih:</span>{' '}
                        <span className={s.difference === 0 ? 'text-emerald-600' : s.difference > 0 ? 'text-blue-600' : 'text-red-600'}>
                          {formatRp(s.difference)}
                        </span>
                      </div>
                    </div>
                    {s.status === 'closed' && (
                      <Button variant="outline" size="sm" className="w-full gap-1" onClick={() => printZReport(s)}>
                        <Printer className="h-3.5 w-3.5" /> Cetak Z-Report
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-4">Shift</TableHead>
                    <TableHead>Kasir</TableHead>
                    <TableHead>Buka</TableHead>
                    <TableHead>Tutup</TableHead>
                    <TableHead className="text-right">Tunai</TableHead>
                    <TableHead className="text-right">Non-Tunai</TableHead>
                    <TableHead className="text-right">Selisih</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                    <TableHead className="pr-4 text-center">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginated.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell className="pl-4 font-medium">#{s.shiftNumber}</TableCell>
                      <TableCell>{s.employeeName}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{formatDate(s.openedAt, 'dd/MM/yy HH:mm')}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {s.closedAt ? formatDate(s.closedAt, 'dd/MM/yy HH:mm') : '-'}
                      </TableCell>
                      <TableCell className="text-right">{formatRp(s.cashSales)}</TableCell>
                      <TableCell className="text-right">{formatRp(s.nonCashSales)}</TableCell>
                      <TableCell className={`text-right font-medium ${s.difference === 0 ? 'text-emerald-600' : s.difference > 0 ? 'text-blue-600' : 'text-red-600'}`}>
                        {formatRp(s.difference)}
                      </TableCell>
                      <TableCell className="text-center"><ShiftBadge status={s.status} /></TableCell>
                      <TableCell className="pr-4 text-center">
                        {s.status === 'closed' && (
                          <Button variant="ghost" size="sm" className="gap-1 h-7" onClick={() => printZReport(s)}>
                            <Printer className="h-3.5 w-3.5" /> Z-Report
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 border-t p-3">
              <Button variant="outline" size="icon" className="h-8 w-8" disabled={currentPage <= 1} onClick={() => setCurrentPage((p) => p - 1)}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="text-sm text-muted-foreground">Halaman {currentPage} / {totalPages}</span>
              <Button variant="outline" size="icon" className="h-8 w-8" disabled={currentPage >= totalPages} onClick={() => setCurrentPage((p) => p + 1)}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Open shift dialog */}
      <Dialog open={openDialog} onOpenChange={setOpenDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Play className="h-5 w-5 text-emerald-600" /> Buka Shift Baru
            </DialogTitle>
            <DialogDescription>Mulai shift kasir Anda</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Kasir</Label>
              <Input value={user?.name ?? 'Kasir'} disabled />
            </div>
            <div className="space-y-2">
              <Label htmlFor="opening-cash">Saldo Kas Awal</Label>
              <Input
                id="opening-cash"
                type="text"
                inputMode="numeric"
                value={openingCash}
                onChange={(e) => setOpeningCash(e.target.value.replace(/\D/g, '') || '0')}
              />
              <p className="text-xs text-muted-foreground">Uang tunai di laci kasir saat mulai</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenDialog(false)} disabled={submitting}>Batal</Button>
            <Button onClick={handleOpenShift} disabled={submitting} className="gap-2 bg-emerald-600 hover:bg-emerald-700">
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Buka Shift
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Close shift dialog (X-report + settle) */}
      <Dialog open={closeDialog} onOpenChange={setCloseDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Square className="h-5 w-5 text-red-600" /> Tutup Shift & Rekonsiliasi
            </DialogTitle>
            <DialogDescription>X-Report live — hitung kas fisik lalu tutup shift</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {xReport ? (
              <div className="rounded-lg border bg-muted/30 p-4 space-y-2 text-sm">
                <div className="flex items-center justify-between"><span className="text-muted-foreground flex items-center gap-1"><Wallet className="h-3.5 w-3.5" /> Kas Awal</span><span>{formatRp(xReport.openingCash)}</span></div>
                <div className="flex items-center justify-between"><span className="text-muted-foreground flex items-center gap-1"><Receipt className="h-3.5 w-3.5" /> Penjualan Tunai</span><span>{formatRp(xReport.cashSales)}</span></div>
                <div className="flex items-center justify-between"><span className="text-muted-foreground flex items-center gap-1"><TrendingUp className="h-3.5 w-3.5" /> Penjualan Non-Tunai</span><span>{formatRp(xReport.nonCashSales)}</span></div>
                <div className="flex items-center justify-between"><span className="text-muted-foreground">Jumlah Transaksi</span><span>{xReport.transactionCount}</span></div>
                <Separator />
                <div className="flex items-center justify-between font-bold"><span>Kas Seharusnya</span><span>{formatRp(xReport.expectedCash)}</span></div>
              </div>
            ) : (
              <Skeleton className="h-40 w-full" />
            )}
            <div className="flex justify-end">
              <Button variant="ghost" size="sm" onClick={refreshXReport} disabled={refreshing} className="gap-1">
                {refreshing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                Refresh
              </Button>
            </div>
            <div className="space-y-2">
              <Label htmlFor="counted-cash">Kas Fisik Terhitung</Label>
              <Input
                id="counted-cash"
                type="text"
                inputMode="numeric"
                value={countedCash}
                onChange={(e) => setCountedCash(e.target.value.replace(/\D/g, '') || '0')}
              />
            </div>
            {xReport && (
              <div className={`rounded-lg p-3 text-sm flex items-center justify-between ${Number(countedCash) - xReport.expectedCash === 0 ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400' : Number(countedCash) - xReport.expectedCash > 0 ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-400' : 'bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-400'}`}>
                <span className="flex items-center gap-1"><AlertTriangle className="h-4 w-4" /> Selisih</span>
                <span className="font-bold">{formatRp(Number(countedCash) - xReport.expectedCash)}</span>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="close-note">Catatan (opsional)</Label>
              <Textarea id="close-note" value={closeNote} onChange={(e) => setCloseNote(e.target.value)} rows={2} placeholder="Alasan selisih, dll." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCloseDialog(false)} disabled={closing}>Batal</Button>
            <Button variant="destructive" onClick={handleCloseShift} disabled={closing} className="gap-2">
              {closing && <Loader2 className="h-4 w-4 animate-spin" />}
              Tutup & Setor
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function ShiftBadge({ status }: { status: string }) {
  if (status === 'open') {
    return <Badge className="bg-emerald-100 text-emerald-700 border-0 dark:bg-emerald-900/40 dark:text-emerald-400">Berjalan</Badge>
  }
  return <Badge variant="secondary">Selesai</Badge>
}

function row(label: string, value: string): string {
  return `<tr><td>${escapeHTML(label)}</td><td class="right">${value}</td></tr>`
}

function escapeHTML(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}
