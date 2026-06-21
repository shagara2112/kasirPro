'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  Search,
  Building2,
  MoreHorizontal,
  Trash2,
  Edit,
  Eye,
} from 'lucide-react'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAppStore } from '@/store/app-store'
import type { AdminBusiness } from '@/lib/types'
import { toast } from 'sonner'
import { formatRupiah } from '@/lib/format'

const PLAN_LABELS: Record<string, string> = {
  free: 'Gratis',
  starter: 'Starter',
  pro: 'Pro',
  enterprise: 'Enterprise',
}

const STATUS_LABELS: Record<string, string> = {
  active: 'Aktif',
  inactive: 'Nonaktif',
  expired: 'Kedaluwarsa',
}

const PLAN_BADGE_CLASSES: Record<string, string> = {
  free: 'bg-gray-100 text-gray-700 hover:bg-gray-100',
  starter: 'bg-blue-100 text-blue-700 hover:bg-blue-100',
  pro: 'bg-emerald-100 text-emerald-700 hover:bg-emerald-100',
  enterprise: 'bg-purple-100 text-purple-700 hover:bg-purple-100',
}

const STATUS_BADGE_CLASSES: Record<string, string> = {
  active: 'bg-green-100 text-green-700 hover:bg-green-100',
  inactive: 'bg-red-100 text-red-700 hover:bg-red-100',
  expired: 'bg-amber-100 text-amber-700 hover:bg-amber-100',
}

interface EditFormData {
  subscriptionPlan: string
  subscriptionStatus: string
  maxProducts: number
  maxEmployees: number
  maxOutlets: number
  subscriptionExpiry: string
}

export function AdminBusinessesView() {
  const [businesses, setBusinesses] = useState<AdminBusiness[]>([])
  const [loading, setLoading] = useState(true)
  const [filterPlan, setFilterPlan] = useState('all')
  const [filterStatus, setFilterStatus] = useState('all')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const limit = 20
  const [selectedBusiness, setSelectedBusiness] = useState<AdminBusiness | null>(null)
  const [editForm, setEditForm] = useState<EditFormData>({
    subscriptionPlan: 'free',
    subscriptionStatus: 'active',
    maxProducts: 0,
    maxEmployees: 0,
    maxOutlets: 0,
    subscriptionExpiry: '',
  })
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<AdminBusiness | null>(null)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  // Debounced search: input value vs actual query
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput)
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  const fetchBusinesses = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      if (filterPlan !== 'all') params.set('plan', filterPlan)
      if (filterStatus !== 'all') params.set('status', filterStatus)
      params.set('page', String(page))
      params.set('limit', String(limit))

      const res = await fetch(`/api/admin/businesses?${params.toString()}`)
      if (!res.ok) throw new Error('Gagal memuat data bisnis')
      const data = await res.json()
      setBusinesses(data.businesses || [])
      setTotal(data.total || 0)
    } catch {
      toast.error('Gagal memuat data bisnis')
    } finally {
      setLoading(false)
    }
  }, [search, filterPlan, filterStatus, page])

  useEffect(() => {
    fetchBusinesses()
  }, [fetchBusinesses])

  // Reset page when filters change
  const handleFilterPlanChange = (value: string) => {
    setFilterPlan(value)
    setPage(1)
  }

  const handleFilterStatusChange = (value: string) => {
    setFilterStatus(value)
    setPage(1)
  }

  const handleOpenEdit = (business: AdminBusiness) => {
    setSelectedBusiness(business)
    setEditForm({
      subscriptionPlan: business.subscriptionPlan,
      subscriptionStatus: business.subscriptionStatus,
      maxProducts: business.maxProducts,
      maxEmployees: business.maxEmployees,
      maxOutlets: business.maxOutlets,
      subscriptionExpiry: business.subscriptionExpiry
        ? business.subscriptionExpiry.split('T')[0]
        : '',
    })
    setEditDialogOpen(true)
  }

  const handleSaveEdit = async () => {
    if (!selectedBusiness) return
    setSaving(true)
    try {
      const res = await fetch('/api/admin/businesses', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selectedBusiness.id,
          ...editForm,
        }),
      })
      if (!res.ok) throw new Error('Gagal memperbarui bisnis')
      toast.success('Bisnis berhasil diperbarui')
      setEditDialogOpen(false)
      fetchBusinesses()
    } catch {
      toast.error('Gagal memperbarui bisnis')
    } finally {
      setSaving(false)
    }
  }

  const handleOpenDelete = (business: AdminBusiness) => {
    setDeleteTarget(business)
    setDeleteDialogOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/admin/businesses?id=${deleteTarget.id}`, {
        method: 'DELETE',
      })
      if (!res.ok) throw new Error('Gagal menghapus bisnis')
      toast.success('Bisnis berhasil dihapus')
      setDeleteDialogOpen(false)
      setDeleteTarget(null)
      fetchBusinesses()
    } catch {
      toast.error('Gagal menghapus bisnis')
    } finally {
      setDeleting(false)
    }
  }

  const totalPages = Math.ceil(total / limit)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Kelola Bisnis</h1>
        <p className="text-muted-foreground">
          Kelola semua bisnis yang terdaftar di POS Pintar
        </p>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Cari nama bisnis, email, atau slug..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="flex gap-3">
              <Select value={filterPlan} onValueChange={handleFilterPlanChange}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Paket" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Paket</SelectItem>
                  <SelectItem value="free">Gratis</SelectItem>
                  <SelectItem value="starter">Starter</SelectItem>
                  <SelectItem value="pro">Pro</SelectItem>
                  <SelectItem value="enterprise">Enterprise</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterStatus} onValueChange={handleFilterStatusChange}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Status</SelectItem>
                  <SelectItem value="active">Aktif</SelectItem>
                  <SelectItem value="inactive">Nonaktif</SelectItem>
                  <SelectItem value="expired">Kedaluwarsa</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Building2 className="h-5 w-5" />
            Daftar Bisnis
            {!loading && <Badge variant="secondary">{total}</Badge>}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
          ) : businesses.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Building2 className="mb-3 h-12 w-12 text-muted-foreground/40" />
              <p className="text-sm font-medium text-muted-foreground">
                Tidak ada bisnis ditemukan
              </p>
              <p className="mt-1 text-xs text-muted-foreground/70">
                Coba ubah filter atau kata kunci pencarian
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12 text-center">No</TableHead>
                    <TableHead>Nama Bisnis</TableHead>
                    <TableHead>Paket</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-center">Produk</TableHead>
                    <TableHead className="text-center">Pengguna</TableHead>
                    <TableHead className="text-center">Transaksi</TableHead>
                    <TableHead className="text-center">Pelanggan</TableHead>
                    <TableHead className="w-16 text-center">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {businesses.map((business, index) => (
                    <TableRow key={business.id}>
                      <TableCell className="text-center text-muted-foreground">
                        {(page - 1) * limit + index + 1}
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{business.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {business.slug}
                          </p>
                          {business.email && (
                            <p className="text-xs text-muted-foreground">
                              {business.email}
                            </p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="secondary"
                          className={
                            PLAN_BADGE_CLASSES[business.subscriptionPlan] || ''
                          }
                        >
                          {PLAN_LABELS[business.subscriptionPlan] ||
                            business.subscriptionPlan}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="secondary"
                          className={
                            STATUS_BADGE_CLASSES[business.subscriptionStatus] ||
                            ''
                          }
                        >
                          {STATUS_LABELS[business.subscriptionStatus] ||
                            business.subscriptionStatus}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        {business._count.products}
                      </TableCell>
                      <TableCell className="text-center">
                        {business._count.users}
                      </TableCell>
                      <TableCell className="text-center">
                        {business._count.transactions}
                      </TableCell>
                      <TableCell className="text-center">
                        {business._count.customers}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreHorizontal className="h-4 w-4" />
                              <span className="sr-only">Menu aksi</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleOpenEdit(business)}>
                              <Eye className="mr-2 h-4 w-4" />
                              Lihat Detail
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleOpenEdit(business)}>
                              <Edit className="mr-2 h-4 w-4" />
                              Ubah Paket/Status
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive focus:text-destructive"
                              onClick={() => handleOpenDelete(business)}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Hapus Bisnis
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {/* Pagination */}
          {!loading && businesses.length > 0 && (
            <div className="mt-4 flex items-center justify-between border-t pt-4">
              <p className="text-sm text-muted-foreground">
                {total > 0
                  ? `${(page - 1) * limit + 1}–${Math.min(page * limit, total)} dari ${total} bisnis`
                  : '0 bisnis'}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Sebelumnya
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Berikutnya
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>
              {selectedBusiness ? selectedBusiness.name : 'Detail Bisnis'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">
                Ubah paket, status, dan batasan untuk bisnis ini.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Paket Langganan</label>
                <Select
                  value={editForm.subscriptionPlan}
                  onValueChange={(value) =>
                    setEditForm((prev) => ({ ...prev, subscriptionPlan: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="free">Gratis</SelectItem>
                    <SelectItem value="starter">Starter</SelectItem>
                    <SelectItem value="pro">Pro</SelectItem>
                    <SelectItem value="enterprise">Enterprise</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Status Langganan</label>
                <Select
                  value={editForm.subscriptionStatus}
                  onValueChange={(value) =>
                    setEditForm((prev) => ({
                      ...prev,
                      subscriptionStatus: value,
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Aktif</SelectItem>
                    <SelectItem value="inactive">Nonaktif</SelectItem>
                    <SelectItem value="expired">Kedaluwarsa</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Maks. Produk</label>
                <Input
                  type="number"
                  min={0}
                  value={editForm.maxProducts}
                  onChange={(e) =>
                    setEditForm((prev) => ({
                      ...prev,
                      maxProducts: parseInt(e.target.value) || 0,
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Maks. Karyawan</label>
                <Input
                  type="number"
                  min={0}
                  value={editForm.maxEmployees}
                  onChange={(e) =>
                    setEditForm((prev) => ({
                      ...prev,
                      maxEmployees: parseInt(e.target.value) || 0,
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Maks. Outlet</label>
                <Input
                  type="number"
                  min={0}
                  value={editForm.maxOutlets}
                  onChange={(e) =>
                    setEditForm((prev) => ({
                      ...prev,
                      maxOutlets: parseInt(e.target.value) || 0,
                    }))
                  }
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Tanggal Kadaluarsa</label>
              <Input
                type="date"
                value={editForm.subscriptionExpiry}
                onChange={(e) =>
                  setEditForm((prev) => ({
                    ...prev,
                    subscriptionExpiry: e.target.value,
                  }))
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditDialogOpen(false)}
              disabled={saving}
            >
              Batal
            </Button>
            <Button onClick={handleSaveEdit} disabled={saving}>
              {saving ? (
                <>
                  <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                  Menyimpan...
                </>
              ) : (
                'Simpan'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Hapus Bisnis</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-muted-foreground">
              Apakah Anda yakin ingin menghapus bisnis{' '}
              <span className="font-semibold text-foreground">
                {deleteTarget?.name}
              </span>
              ? Tindakan ini tidak dapat dibatalkan dan semua data terkait akan
              dihapus secara permanen.
            </p>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
              disabled={deleting}
            >
              Batal
            </Button>
            <Button
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={deleting}
            >
              {deleting ? (
                <>
                  <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-destructive-foreground border-t-transparent" />
                  Menghapus...
                </>
              ) : (
                <>
                  <Trash2 className="mr-2 h-4 w-4" />
                  Hapus
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}