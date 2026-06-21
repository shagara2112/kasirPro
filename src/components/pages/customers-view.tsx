'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  Users,
  Star,
  ShoppingBag,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronsLeft,
  ChevronsRight,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Eye,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Receipt,
  X,
} from 'lucide-react'

import { useAppStore } from '@/store/app-store'
import type { Customer, Transaction } from '@/lib/types'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from '@/components/ui/alert-dialog'

// ── Helpers ──────────────────────────────────────────────────────────────────

const ITEMS_PER_PAGE = 10

const formatCurrency = (amount: number): string =>
  `Rp ${new Intl.NumberFormat('id-ID').format(amount)}`

type SortField = 'name' | 'totalSpent' | 'points' | 'visitCount'
type SortDir = 'asc' | 'desc'

interface SortState {
  field: SortField
  dir: SortDir
}

interface CustomerFormData {
  name: string
  phone: string
  email: string
  address: string
}

const emptyForm: CustomerFormData = {
  name: '',
  phone: '',
  email: '',
  address: '',
}

// ── Sort Icon ────────────────────────────────────────────────────────────────

function SortIcon({ field, sort }: { field: SortField; sort: SortState }) {
  if (sort.field !== field) return <ArrowUpDown className="ml-1 inline size-3.5 opacity-40" />
  return sort.dir === 'asc' ? (
    <ArrowUp className="ml-1 inline size-3.5" />
  ) : (
    <ArrowDown className="ml-1 inline size-3.5" />
  )
}

// ── Mobile Customer Card ─────────────────────────────────────────────────────

function CustomerCardMobile({
  customer,
  onEdit,
  onDelete,
  onView,
}: {
  customer: Customer
  onEdit: (c: Customer) => void
  onDelete: (c: Customer) => void
  onView: (c: Customer) => void
}) {
  return (
    <Card className="overflow-hidden">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-sm font-semibold">{customer.name}</h3>
            {customer.phone && (
              <p className="mt-0.5 text-xs text-muted-foreground">{customer.phone}</p>
            )}
          </div>
          <div className="flex shrink-0 gap-1">
            <Button variant="ghost" size="icon" className="size-8" onClick={() => onView(customer)}>
              <Eye className="size-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="size-8" onClick={() => onEdit(customer)}>
              <Pencil className="size-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-8 text-destructive"
              onClick={() => onDelete(customer)}
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
          <div>
            <span className="text-muted-foreground">Total Belanja</span>
            <p className="font-medium">{formatCurrency(customer.totalSpent)}</p>
          </div>
          <div>
            <span className="text-muted-foreground">Poin</span>
            <p className="flex items-center gap-1 font-medium">
              <Star className="size-3 text-amber-500" />
              {customer.points}
            </p>
          </div>
          <div>
            <span className="text-muted-foreground">Kunjungan</span>
            <p className="font-medium">{customer.visitCount}x</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ── Pagination helper ────────────────────────────────────────────────────────

function generatePageNumbers(current: number, total: number): (number | '...')[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }
  const pages: (number | '...')[] = [1]
  if (current > 3) pages.push('...')
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)
  for (let i = start; i <= end; i++) pages.push(i)
  if (current < total - 2) pages.push('...')
  pages.push(total)
  return pages
}

// ── Main Component ───────────────────────────────────────────────────────────

export function CustomersView() {
  const { customers, setCustomers, business } = useAppStore()

  // ── Local State ──────────────────────────────────────────────────────────
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<SortState>({ field: 'name', dir: 'asc' })
  const [page, setPage] = useState(1)

  // Form dialog
  const [formDialogOpen, setFormDialogOpen] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null)
  const [form, setForm] = useState<CustomerFormData>(emptyForm)
  const [saving, setSaving] = useState(false)

  // Detail dialog
  const [detailDialogOpen, setDetailDialogOpen] = useState(false)
  const [detailCustomer, setDetailCustomer] = useState<Customer | null>(null)
  const [customerTransactions, setCustomerTransactions] = useState<Transaction[]>([])
  const [loadingTransactions, setLoadingTransactions] = useState(false)

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null)
  const [deleting, setDeleting] = useState(false)

  // ── Data Fetching ────────────────────────────────────────────────────────

  const fetchCustomers = useCallback(async () => {
    if (!business?.id) return
    try {
      const res = await fetch(`/api/customers?businessId=${business.id}`)
      if (!res.ok) throw new Error('Gagal memuat pelanggan')
      const data: Customer[] = await res.json()
      setCustomers(data)
    } catch {
      toast.error('Gagal memuat pelanggan')
    } finally {
      setLoading(false)
    }
  }, [business?.id, setCustomers])

  useEffect(() => {
    fetchCustomers()
  }, [fetchCustomers])

  // ── Stats ────────────────────────────────────────────────────────────────

  const stats = useMemo(() => {
    const total = customers.length
    const totalPoints = customers.reduce((sum, c) => sum + c.points, 0)
    const totalVisits = customers.reduce((sum, c) => sum + c.visitCount, 0)
    const avgSpendPerVisit = totalVisits > 0
      ? customers.reduce((sum, c) => sum + c.totalSpent, 0) / totalVisits
      : 0
    return { total, totalPoints, avgSpendPerVisit }
  }, [customers])

  // ── Filtered / Sorted / Paginated ────────────────────────────────────────

  const filtered = useMemo(() => {
    let result = [...customers]

    if (search.trim()) {
      const q = search.toLowerCase()
      result = result.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.phone && c.phone.toLowerCase().includes(q))
      )
    }

    result.sort((a, b) => {
      const dir = sort.dir === 'asc' ? 1 : -1
      switch (sort.field) {
        case 'name':
          return dir * a.name.localeCompare(b.name)
        case 'totalSpent':
          return dir * (a.totalSpent - b.totalSpent)
        case 'points':
          return dir * (a.points - b.points)
        case 'visitCount':
          return dir * (a.visitCount - b.visitCount)
        default:
          return 0
      }
    })

    return result
  }, [customers, search, sort])

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE))
  const currentPage = Math.min(page, totalPages)
  const paginated = filtered.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  )

  useEffect(() => {
    setPage(1)
  }, [search])

  // ── Sort handler ─────────────────────────────────────────────────────────

  const handleSort = (field: SortField) => {
    setSort((prev) => ({
      field,
      dir: prev.field === field && prev.dir === 'asc' ? 'desc' : 'asc',
    }))
  }

  // ── CRUD handlers ────────────────────────────────────────────────────────

  const openAdd = () => {
    setEditingCustomer(null)
    setForm(emptyForm)
    setFormDialogOpen(true)
  }

  const openEdit = (customer: Customer) => {
    setEditingCustomer(customer)
    setForm({
      name: customer.name,
      phone: customer.phone || '',
      email: customer.email || '',
      address: customer.address || '',
    })
    setFormDialogOpen(true)
  }

  const openDetail = async (customer: Customer) => {
    setDetailCustomer(customer)
    setCustomerTransactions([])
    setDetailDialogOpen(true)
    setLoadingTransactions(true)

    if (business?.id) {
      try {
        const res = await fetch(
          `/api/transactions?businessId=${business.id}&customerId=${customer.id}&limit=5`
        )
        if (res.ok) {
          const data = await res.json()
          setCustomerTransactions(data.data || [])
        }
      } catch {
        // Silently fail - transactions are supplementary info
      } finally {
        setLoadingTransactions(false)
      }
    }
  }

  const saveCustomer = async () => {
    if (!form.name.trim()) {
      toast.error('Nama pelanggan wajib diisi')
      return
    }
    if (!business?.id) return

    setSaving(true)
    try {
      const url = editingCustomer ? '/api/customers' : '/api/customers'
      const method = editingCustomer ? 'PUT' : 'POST'
      const body = editingCustomer
        ? { id: editingCustomer.id, ...form, phone: form.phone || null, email: form.email || null, address: form.address || null }
        : { businessId: business.id, ...form, phone: form.phone || null, email: form.email || null, address: form.address || null }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Gagal menyimpan pelanggan')
      }

      toast.success(editingCustomer ? 'Pelanggan berhasil diperbarui' : 'Pelanggan berhasil ditambahkan')
      setFormDialogOpen(false)
      fetchCustomers()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menyimpan pelanggan')
    } finally {
      setSaving(false)
    }
  }

  const deleteCustomer = async () => {
    if (!deleteTarget || !business?.id) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/customers?id=${deleteTarget.id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Gagal menghapus pelanggan')
      toast.success('Pelanggan berhasil dihapus')
      setDeleteTarget(null)
      fetchCustomers()
    } catch {
      toast.error('Gagal menghapus pelanggan')
    } finally {
      setDeleting(false)
    }
  }

  // ── Loading skeleton ─────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-10 w-full max-w-xs" />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-lg" />
          ))}
        </div>
        <Skeleton className="h-96 rounded-lg" />
      </div>
    )
  }

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Manajemen Pelanggan</h1>
          <p className="text-sm text-muted-foreground">
            Kelola data pelanggan dan program loyalitas
          </p>
        </div>
        <Button onClick={openAdd} className="bg-emerald-600 hover:bg-emerald-700">
          <Plus className="mr-2 size-4" />
          Tambah Pelanggan
        </Button>
      </div>

      {/* ── Search ────────────────────────────────────────────────────────── */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Cari nama atau telepon..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
        {search && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-1 top-1/2 size-7 -translate-y-1/2"
            onClick={() => setSearch('')}
          >
            <X className="size-3.5" />
          </Button>
        )}
      </div>

      {/* ── Stats Row ─────────────────────────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-emerald-100">
                <Users className="size-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Pelanggan</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-amber-100">
                <Star className="size-5 text-amber-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Poin Terkumpul</p>
                <p className="text-2xl font-bold">{stats.totalPoints.toLocaleString('id-ID')}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-sky-100">
                <ShoppingBag className="size-5 text-sky-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Rata-rata Belanja/Kunjungan</p>
                <p className="text-2xl font-bold">{formatCurrency(Math.round(stats.avgSpendPerVisit))}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Desktop Table ─────────────────────────────────────────────────── */}
      <div className="hidden md:block">
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="cursor-pointer select-none" onClick={() => handleSort('name')}>
                    Nama <SortIcon field="name" sort={sort} />
                  </TableHead>
                  <TableHead>Telepon</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead className="cursor-pointer select-none text-right" onClick={() => handleSort('totalSpent')}>
                    Total Belanja <SortIcon field="totalSpent" sort={sort} />
                  </TableHead>
                  <TableHead className="cursor-pointer select-none text-right" onClick={() => handleSort('points')}>
                    <span className="inline-flex items-center gap-1">
                      <Star className="size-3.5 text-amber-500" />
                      Poin <SortIcon field="points" sort={sort} />
                    </span>
                  </TableHead>
                  <TableHead className="cursor-pointer select-none text-right" onClick={() => handleSort('visitCount')}>
                    Kunjungan <SortIcon field="visitCount" sort={sort} />
                  </TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginated.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                      {search ? 'Tidak ada pelanggan yang cocok' : 'Belum ada pelanggan'}
                    </TableCell>
                  </TableRow>
                ) : (
                  paginated.map((customer) => (
                    <TableRow key={customer.id}>
                      <TableCell className="font-medium">{customer.name}</TableCell>
                      <TableCell className="text-muted-foreground">{customer.phone || '—'}</TableCell>
                      <TableCell className="text-muted-foreground">{customer.email || '—'}</TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(customer.totalSpent)}
                      </TableCell>
                      <TableCell className="text-right">
                        <span className="inline-flex items-center gap-1 font-medium">
                          <Star className="size-3 text-amber-500" />
                          {customer.points}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">{customer.visitCount}x</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            onClick={() => openDetail(customer)}
                          >
                            <Eye className="size-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            onClick={() => openEdit(customer)}
                          >
                            <Pencil className="size-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8 text-destructive"
                            onClick={() => setDeleteTarget(customer)}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>

            {/* ── Pagination ──────────────────────────────────────────────── */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t px-4 py-3">
                <p className="text-sm text-muted-foreground">
                  Menampilkan {(currentPage - 1) * ITEMS_PER_PAGE + 1}–
                  {Math.min(currentPage * ITEMS_PER_PAGE, filtered.length)} dari{' '}
                  {filtered.length} pelanggan
                </p>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-8"
                    disabled={currentPage <= 1}
                    onClick={() => setPage(1)}
                  >
                    <ChevronsLeft className="size-3.5" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-8"
                    disabled={currentPage <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    <ChevronLeft className="size-3.5" />
                  </Button>

                  {generatePageNumbers(currentPage, totalPages).map((p, i) =>
                    p === '...' ? (
                      <span key={`ellipsis-${i}`} className="px-1 text-muted-foreground">
                        ...
                      </span>
                    ) : (
                      <Button
                        key={p}
                        variant={p === currentPage ? 'default' : 'outline'}
                        size="icon"
                        className="size-8"
                        onClick={() => setPage(p as number)}
                      >
                        {p}
                      </Button>
                    )
                  )}

                  <Button
                    variant="outline"
                    size="icon"
                    className="size-8"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    <ChevronRight className="size-3.5" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-8"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage(totalPages)}
                  >
                    <ChevronsRight className="size-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Mobile Cards ──────────────────────────────────────────────────── */}
      <div className="space-y-3 md:hidden">
        {paginated.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              {search ? 'Tidak ada pelanggan yang cocok' : 'Belum ada pelanggan'}
            </CardContent>
          </Card>
        ) : (
          paginated.map((customer) => (
            <CustomerCardMobile
              key={customer.id}
              customer={customer}
              onEdit={openEdit}
              onDelete={setDeleteTarget}
              onView={openDetail}
            />
          ))
        )}

        {/* Mobile pagination */}
        {totalPages > 1 && (
          <div className="flex flex-col items-center gap-3 pt-2">
            <p className="text-sm text-muted-foreground">
              {(currentPage - 1) * ITEMS_PER_PAGE + 1}–
              {Math.min(currentPage * ITEMS_PER_PAGE, filtered.length)} dari{' '}
              {filtered.length}
            </p>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                className="size-8"
                disabled={currentPage <= 1}
                onClick={() => setPage(1)}
              >
                <ChevronsLeft className="size-3.5" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="size-8"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                <ChevronLeft className="size-3.5" />
              </Button>
              {generatePageNumbers(currentPage, totalPages).map((p, i) =>
                p === '...' ? (
                  <span key={`ellipsis-m-${i}`} className="px-1 text-muted-foreground">
                    ...
                  </span>
                ) : (
                  <Button
                    key={p}
                    variant={p === currentPage ? 'default' : 'outline'}
                    size="icon"
                    className="size-8"
                    onClick={() => setPage(p as number)}
                  >
                    {p}
                  </Button>
                )
              )}
              <Button
                variant="outline"
                size="icon"
                className="size-8"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                <ChevronRight className="size-3.5" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="size-8"
                disabled={currentPage >= totalPages}
                onClick={() => setPage(totalPages)}
              >
                <ChevronsRight className="size-3.5" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* ── Form Dialog (Add / Edit) ──────────────────────────────────────── */}
      <Dialog open={formDialogOpen} onOpenChange={setFormDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingCustomer ? 'Edit Pelanggan' : 'Tambah Pelanggan'}</DialogTitle>
            <DialogDescription>
              {editingCustomer
                ? 'Perbarui informasi pelanggan'
                : 'Isi data pelanggan baru'}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <Label htmlFor="cust-name">
                Nama <span className="text-destructive">*</span>
              </Label>
              <Input
                id="cust-name"
                placeholder="Nama pelanggan"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="cust-phone">Telepon</Label>
              <Input
                id="cust-phone"
                placeholder="08xxxxxxxxxx"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="cust-email">Email</Label>
              <Input
                id="cust-email"
                type="email"
                placeholder="email@contoh.com"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="cust-address">Alamat</Label>
              <Textarea
                id="cust-address"
                placeholder="Alamat lengkap"
                value={form.address}
                onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setFormDialogOpen(false)} disabled={saving}>
              Batal
            </Button>
            <Button
              onClick={saveCustomer}
              disabled={saving}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              {saving && <Loader2 className="mr-2 size-4 animate-spin" />}
              {editingCustomer ? 'Simpan Perubahan' : 'Tambah Pelanggan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Detail Dialog ─────────────────────────────────────────────────── */}
      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Detail Pelanggan</DialogTitle>
            <DialogDescription>Informasi lengkap pelanggan</DialogDescription>
          </DialogHeader>

          {detailCustomer && (
            <div className="flex-1 overflow-y-auto -mx-6 px-6">
              {/* Customer info card */}
              <Card className="mb-4">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-lg font-semibold">{detailCustomer.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        Bergabung sejak{' '}
                        {new Date(detailCustomer.createdAt).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setDetailDialogOpen(false)
                        openEdit(detailCustomer)
                      }}
                    >
                      <Pencil className="mr-1.5 size-3.5" />
                      Edit
                    </Button>
                  </div>

                  <Separator className="my-3" />

                  <div className="space-y-2 text-sm">
                    {detailCustomer.phone && (
                      <div className="flex items-center gap-2">
                        <Phone className="size-4 text-muted-foreground" />
                        <span>{detailCustomer.phone}</span>
                      </div>
                    )}
                    {detailCustomer.email && (
                      <div className="flex items-center gap-2">
                        <Mail className="size-4 text-muted-foreground" />
                        <span>{detailCustomer.email}</span>
                      </div>
                    )}
                    {detailCustomer.address && (
                      <div className="flex items-start gap-2">
                        <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                        <span>{detailCustomer.address}</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-3 mb-4">
                <Card>
                  <CardContent className="p-3 text-center">
                    <p className="text-xs text-muted-foreground">Total Belanja</p>
                    <p className="text-sm font-bold">{formatCurrency(detailCustomer.totalSpent)}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-3 text-center">
                    <p className="text-xs text-muted-foreground">Kunjungan</p>
                    <p className="text-sm font-bold">{detailCustomer.visitCount}x</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-3 text-center">
                    <p className="text-xs text-muted-foreground">Poin</p>
                    <p className="flex items-center justify-center gap-1 text-sm font-bold">
                      <Star className="size-3.5 text-amber-500" />
                      {detailCustomer.points}
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Recent Transactions */}
              <div>
                <h4 className="mb-2 text-sm font-semibold flex items-center gap-2">
                  <Receipt className="size-4" />
                  Transaksi Terakhir
                </h4>

                {loadingTransactions ? (
                  <div className="space-y-2">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <Skeleton key={i} className="h-12 rounded-lg" />
                    ))}
                  </div>
                ) : customerTransactions.length === 0 ? (
                  <Card>
                    <CardContent className="py-8 text-center text-sm text-muted-foreground">
                      Belum ada transaksi
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-2">
                    {customerTransactions.map((tx) => (
                      <Card key={tx.id}>
                        <CardContent className="flex items-center justify-between p-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-medium">{tx.invoiceNo}</p>
                              <Badge
                                variant={tx.status === 'completed' ? 'default' : 'secondary'}
                                className={
                                  tx.status === 'completed'
                                    ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-100 text-[10px]'
                                    : 'text-[10px]'
                                }
                              >
                                {tx.status === 'completed' ? 'Selesai' : tx.status}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Calendar className="size-3" />
                              {new Date(tx.date).toLocaleDateString('id-ID', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                              <span className="mx-1">·</span>
                              {tx.paymentMethodName || tx.paymentType}
                            </div>
                          </div>
                          <p className="text-sm font-semibold shrink-0 ml-3">
                            {formatCurrency(tx.total)}
                          </p>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ── Delete Confirmation ───────────────────────────────────────────── */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Pelanggan?</AlertDialogTitle>
            <AlertDialogDescription>
              Pelanggan <strong>{deleteTarget?.name}</strong> akan dihapus secara permanen.
              Data poin dan riwayat belanja pelanggan ini juga akan hilang. Tindakan ini
              tidak dapat dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={deleteCustomer}
              disabled={deleting}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {deleting && <Loader2 className="mr-2 size-4 animate-spin" />}
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}