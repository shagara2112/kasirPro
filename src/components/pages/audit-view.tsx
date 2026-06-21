'use client'

import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import {
  ScrollText,
  Search,
  Filter,
  X,
  AlertTriangle,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'

import { useAppStore } from '@/store/app-store'
import type { AuditLog } from '@/lib/types'
import { useIsMobile } from '@/hooks/use-mobile'
import { formatDate } from '@/lib/format'

import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '@/components/ui/table'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const ITEMS_PER_PAGE = 15

const ACTION_STYLES: Record<string, string> = {
  create: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  update: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  delete: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  void: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  return: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400',
  login: 'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400',
  logout: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  shift_open: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  shift_close: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  stock_adjust: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400',
  stock_transfer: 'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400',
}

const ACTION_LABELS: Record<string, string> = {
  create: 'Buat',
  update: 'Ubah',
  delete: 'Hapus',
  void: 'Batal',
  return: 'Retur',
  login: 'Masuk',
  logout: 'Keluar',
  shift_open: 'Buka Shift',
  shift_close: 'Tutup Shift',
  stock_adjust: 'Stok',
  stock_transfer: 'Transfer',
}

const ENTITY_OPTIONS = [
  { value: 'all', label: 'Semua Modul' },
  { value: 'transaction', label: 'Transaksi' },
  { value: 'product', label: 'Produk' },
  { value: 'customer', label: 'Pelanggan' },
  { value: 'expense', label: 'Pengeluaran' },
  { value: 'shift', label: 'Shift' },
  { value: 'stock', label: 'Stok' },
]

export function AuditView() {
  const { business } = useAppStore()
  const isMobile = useIsMobile()

  const [loading, setLoading] = useState(true)
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [search, setSearch] = useState('')
  const [entityFilter, setEntityFilter] = useState('all')

  const [currentPage, setCurrentPage] = useState(1)

  useEffect(() => {
    async function fetchLogs() {
      if (!business?.id) return
      setLoading(true)
      try {
        const res = await fetch(`/api/audit-logs?businessId=${business.id}&limit=500`)
        if (!res.ok) throw new Error('Gagal memuat audit log')
        const json = await res.json()
        setLogs(json.data ?? [])
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Terjadi kesalahan')
      } finally {
        setLoading(false)
      }
    }
    fetchLogs()
  }, [business?.id])

  const filtered = useMemo(() => {
    let result = [...logs]
    if (entityFilter !== 'all') {
      result = result.filter((l) => l.entity === entityFilter)
    }
    if (search.trim()) {
      const q = search.toLowerCase().trim()
      result = result.filter(
        (l) =>
          l.description.toLowerCase().includes(q) ||
          l.userName?.toLowerCase().includes(q) ||
          l.action.toLowerCase().includes(q) ||
          l.entity.toLowerCase().includes(q)
      )
    }
    return result
  }, [logs, search, entityFilter])

  useEffect(() => setCurrentPage(1), [search, entityFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE))
  const paginated = filtered.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  )

  function getActionBadge(action: string) {
    const cls = ACTION_STYLES[action] ?? 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
    return (
      <Badge className={`border-0 ${cls}`}>
        {ACTION_LABELS[action] ?? action}
      </Badge>
    )
  }

  function clearFilters() {
    setSearch('')
    setEntityFilter('all')
  }
  const hasFilters = search || entityFilter !== 'all'

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="space-y-1">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
        <Card>
          <CardContent className="p-0">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 border-b px-4 py-3">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 flex-1" />
                <Skeleton className="h-4 w-24" />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <ScrollText className="h-6 w-6 text-emerald-600" />
          Audit Log
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Pelacakan semua perubahan: transaksi, retur, stok, shift, dll.
        </p>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Cari deskripsi, user, atau aksi..."
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select value={entityFilter} onValueChange={setEntityFilter}>
              <SelectTrigger className="w-full sm:w-auto">
                <Filter className="mr-2 h-4 w-4 text-muted-foreground" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ENTITY_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="shrink-0">
                <X className="mr-1 h-4 w-4" />
                Reset
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 p-12">
            <ScrollText className="h-10 w-10 text-muted-foreground/30" />
            <p className="text-sm text-muted-foreground">
              {hasFilters ? 'Tidak ada log yang cocok' : 'Belum ada aktivitas tercatat'}
            </p>
          </CardContent>
        </Card>
      ) : isMobile ? (
        <div className="space-y-3">
          {paginated.map((log) => (
            <Card key={log.id}>
              <CardContent className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  {getActionBadge(log.action)}
                  <span className="text-xs text-muted-foreground">
                    {formatDate(log.createdAt)}
                  </span>
                </div>
                <p className="text-sm">{log.description}</p>
                <div className="flex items-center justify-between text-xs text-muted-foreground border-t pt-2">
                  <span>Modul: {log.entity}</span>
                  <span>{log.userName ?? 'Sistem'}</span>
                </div>
              </CardContent>
            </Card>
          ))}
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            total={filtered.length}
            onPage={setCurrentPage}
          />
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-4">Waktu</TableHead>
                    <TableHead>Aksi</TableHead>
                    <TableHead>Modul</TableHead>
                    <TableHead>Deskripsi</TableHead>
                    <TableHead className="pr-4">Oleh</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginated.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="pl-4 text-xs text-muted-foreground whitespace-nowrap">
                        {formatDate(log.createdAt)}
                      </TableCell>
                      <TableCell>{getActionBadge(log.action)}</TableCell>
                      <TableCell className="text-sm capitalize">{log.entity}</TableCell>
                      <TableCell className="text-sm">{log.description}</TableCell>
                      <TableCell className="pr-4 text-sm text-muted-foreground">
                        {log.userName ?? 'Sistem'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <div className="border-t px-4">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                total={filtered.length}
                onPage={setCurrentPage}
              />
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

function Pagination({
  currentPage,
  totalPages,
  total,
  onPage,
}: {
  currentPage: number
  totalPages: number
  total: number
  onPage: (p: number) => void
}) {
  if (totalPages <= 1) {
    return (
      <p className="py-4 text-sm text-muted-foreground">
        Menampilkan {total} log
      </p>
    )
  }
  return (
    <div className="flex items-center justify-between py-4">
      <p className="text-sm text-muted-foreground">
        Halaman {currentPage} dari {totalPages} · {total} log
      </p>
      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8"
          disabled={currentPage <= 1}
          onClick={() => onPage(currentPage - 1)}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8"
          disabled={currentPage >= totalPages}
          onClick={() => onPage(currentPage + 1)}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
