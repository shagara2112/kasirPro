'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  Plus,
  Pencil,
  Trash2,
  Ticket,
  Search,
  Tag,
  Percent,
  DollarSign,
  Calendar,
  ToggleLeft,
  ToggleRight,
  Copy,
  Check,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Progress } from '@/components/ui/progress'

import { useAppStore } from '@/store/app-store'
import type { Voucher } from '@/lib/types'
import { toast } from 'sonner'
import { formatRupiah } from '@/lib/format'

interface VoucherWithCount extends Voucher {
  _count?: { transactions: number }
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function VoucherView() {
  const { business } = useAppStore()

  const [vouchers, setVouchers] = useState<VoucherWithCount[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingVoucher, setEditingVoucher] = useState<VoucherWithCount | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // Form fields
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [type, setType] = useState<'percentage' | 'flat'>('percentage')
  const [value, setValue] = useState('')
  const [minPurchase, setMinPurchase] = useState('')
  const [maxDiscount, setMaxDiscount] = useState('')
  const [usageLimit, setUsageLimit] = useState('')
  const [validFrom, setValidFrom] = useState('')
  const [validUntil, setValidUntil] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [saving, setSaving] = useState(false)

  // Copy state per voucher
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const fetchVouchers = useCallback(async () => {
    if (!business?.id) return
    setLoading(true)
    try {
      const res = await fetch(`/api/vouchers?businessId=${business.id}`)
      const data = await res.json()
      if (Array.isArray(data)) {
        setVouchers(data)
      } else {
        setVouchers([])
      }
    } catch {
      toast.error('Gagal memuat voucher')
    } finally {
      setLoading(false)
    }
  }, [business?.id])

  useEffect(() => {
    fetchVouchers()
  }, [fetchVouchers])

  const resetForm = useCallback(() => {
    setCode('')
    setName('')
    setType('percentage')
    setValue('')
    setMinPurchase('')
    setMaxDiscount('')
    setUsageLimit('')
    setValidFrom('')
    setValidUntil('')
    setIsActive(true)
    setEditingVoucher(null)
  }, [])

  const openCreateDialog = useCallback(() => {
    resetForm()
    setDialogOpen(true)
  }, [resetForm])

  const openEditDialog = useCallback((voucher: VoucherWithCount) => {
    setEditingVoucher(voucher)
    setCode(voucher.code)
    setName(voucher.name)
    setType(voucher.type as 'percentage' | 'flat')
    setValue(String(voucher.value))
    setMinPurchase(String(voucher.minPurchase || 0))
    setMaxDiscount(voucher.maxDiscount ? String(voucher.maxDiscount) : '')
    setUsageLimit(String(voucher.usageLimit))
    setValidFrom(voucher.validFrom ? voucher.validFrom.slice(0, 10) : '')
    setValidUntil(voucher.validUntil ? voucher.validUntil.slice(0, 10) : '')
    setIsActive(voucher.isActive)
    setDialogOpen(true)
  }, [])

  const handleSave = async () => {
    if (!business?.id) return
    if (!code.trim()) {
      toast.error('Kode voucher wajib diisi')
      return
    }
    if (!name.trim()) {
      toast.error('Nama voucher wajib diisi')
      return
    }
    const numValue = parseFloat(value)
    if (isNaN(numValue) || numValue <= 0) {
      toast.error('Nilai diskon harus lebih dari 0')
      return
    }
    if (type === 'percentage' && numValue > 100) {
      toast.error('Persentase diskon tidak boleh lebih dari 100%')
      return
    }

    setSaving(true)
    try {
      const payload = {
        code: code.trim().toUpperCase(),
        name: name.trim(),
        type,
        value: numValue,
        minPurchase: parseFloat(minPurchase) || 0,
        maxDiscount: type === 'percentage' && maxDiscount ? parseFloat(maxDiscount) : null,
        usageLimit: parseInt(usageLimit) || 0,
        validFrom: validFrom || null,
        validUntil: validUntil || null,
        isActive,
        businessId: business.id,
      }

      if (editingVoucher) {
        const res = await fetch('/api/vouchers', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: editingVoucher.id, ...payload }),
        })
        if (!res.ok) throw new Error()
        toast.success('Voucher berhasil diperbarui')
      } else {
        const res = await fetch('/api/vouchers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
        if (!res.ok) throw new Error()
        toast.success('Voucher berhasil dibuat')
      }

      setDialogOpen(false)
      resetForm()
      fetchVouchers()
    } catch {
      toast.error('Gagal menyimpan voucher')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Yakin ingin menghapus voucher ini? Tindakan ini tidak dapat dibatalkan.')) return
    setDeletingId(id)
    try {
      const res = await fetch(`/api/vouchers?id=${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
      toast.success('Voucher berhasil dihapus')
      fetchVouchers()
    } catch {
      toast.error('Gagal menghapus voucher')
    } finally {
      setDeletingId(null)
    }
  }

  const handleToggleActive = async (voucher: VoucherWithCount) => {
    try {
      const res = await fetch('/api/vouchers', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: voucher.id, isActive: !voucher.isActive }),
      })
      if (!res.ok) throw new Error()
      toast.success(`Voucher ${voucher.isActive ? 'dinonaktifkan' : 'diaktifkan'}`)
      fetchVouchers()
    } catch {
      toast.error('Gagal mengubah status voucher')
    }
  }

  const handleCopyCode = async (voucher: VoucherWithCount) => {
    try {
      await navigator.clipboard.writeText(voucher.code)
      toast.success(`Kode ${voucher.code} disalin`)
      setCopiedId(voucher.id)
      setTimeout(() => setCopiedId(null), 1000)
    } catch {
      toast.error('Gagal menyalin kode')
    }
  }

  // Filter vouchers client-side
  const filteredVouchers = vouchers.filter((v) => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return v.code.toLowerCase().includes(q) || v.name.toLowerCase().includes(q)
  })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Voucher Diskon</h1>
          <p className="text-muted-foreground text-sm">
            Kelola kode voucher untuk diskon transaksi
          </p>
        </div>
        <Button onClick={openCreateDialog} className="shrink-0">
          <Plus className="mr-2 h-4 w-4" />
          Buat Voucher
        </Button>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Cari kode atau nama voucher..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Loading State */}
      {loading && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="overflow-hidden">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <Skeleton className="h-6 w-28" />
                  <Skeleton className="h-5 w-16 rounded-full" />
                </div>
                <Skeleton className="h-4 w-40" />
              </CardHeader>
              <CardContent className="space-y-3">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-2 w-full" />
                <Skeleton className="h-4 w-1/2" />
                <Separator />
                <div className="flex gap-2">
                  <Skeleton className="h-8 w-8 rounded-md" />
                  <Skeleton className="h-8 w-8 rounded-md" />
                  <Skeleton className="h-8 w-8 rounded-md" />
                  <Skeleton className="h-8 w-8 rounded-md" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && filteredVouchers.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="bg-muted flex h-16 w-16 items-center justify-center rounded-full">
            <Ticket className="text-muted-foreground h-8 w-8" />
          </div>
          <h3 className="mt-4 text-lg font-medium">Belum ada voucher</h3>
          <p className="text-muted-foreground mt-1 text-sm">
            {search.trim()
              ? 'Tidak ada voucher yang cocok dengan pencarian.'
              : 'Buat voucher pertama Anda untuk memberikan diskon transaksi.'}
          </p>
          {!search.trim() && (
            <Button onClick={openCreateDialog} className="mt-4">
              <Plus className="mr-2 h-4 w-4" />
              Buat Voucher
            </Button>
          )}
        </div>
      )}

      {/* Voucher Cards Grid */}
      {!loading && filteredVouchers.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredVouchers.map((voucher) => {
            const usedCount = voucher.usedCount || 0
            const progressPercent =
              voucher.usageLimit > 0
                ? Math.min((usedCount / voucher.usageLimit) * 100, 100)
                : 0

            return (
              <Card
                key={voucher.id}
                className={`overflow-hidden border-l-4 ${
                  voucher.isActive ? 'border-l-emerald-500' : 'border-l-gray-300'
                } ${!voucher.isActive ? 'opacity-70' : ''}`}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <Tag className="h-4 w-4 shrink-0 text-muted-foreground" />
                        <span className="font-mono text-lg font-bold tracking-wide">
                          {voucher.code}
                        </span>
                      </div>
                      <p className="text-muted-foreground mt-1 truncate text-sm">
                        {voucher.name}
                      </p>
                    </div>
                    <Badge
                      variant={voucher.isActive ? 'default' : 'secondary'}
                      className={
                        voucher.isActive
                          ? 'bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20'
                          : 'bg-gray-500/10 text-gray-500 hover:bg-gray-500/20'
                      }
                    >
                      {voucher.isActive ? 'Aktif' : 'Nonaktif'}
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="space-y-3">
                  <Separator />

                  {/* Discount Info */}
                  <div className="flex items-center gap-2 text-sm font-medium">
                    {voucher.type === 'percentage' ? (
                      <>
                        <Percent className="h-4 w-4 text-primary" />
                        <span>Diskon {voucher.value}%</span>
                      </>
                    ) : (
                      <>
                        <DollarSign className="h-4 w-4 text-primary" />
                        <span>Diskon {formatRupiah(voucher.value)}</span>
                      </>
                    )}
                  </div>

                  {/* Max Discount (percentage only) */}
                  {voucher.type === 'percentage' && voucher.maxDiscount && voucher.maxDiscount > 0 && (
                    <p className="text-muted-foreground text-xs">
                      Maks. diskon: {formatRupiah(voucher.maxDiscount)}
                    </p>
                  )}

                  {/* Min Purchase */}
                  {voucher.minPurchase > 0 && (
                    <p className="text-muted-foreground text-xs">
                      Min. belanja: {formatRupiah(voucher.minPurchase)}
                    </p>
                  )}

                  {/* Usage Progress */}
                  <div className="space-y-1">
                    <p className="text-muted-foreground text-xs">
                      {usedCount}/{voucher.usageLimit === 0 ? '∞' : voucher.usageLimit} digunakan
                    </p>
                    {voucher.usageLimit > 0 && (
                      <Progress value={progressPercent} className="h-1.5" />
                    )}
                  </div>

                  {/* Validity Period */}
                  {(voucher.validFrom || voucher.validUntil) && (
                    <div className="flex items-center gap-2 text-muted-foreground text-xs">
                      <Calendar className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">
                        {voucher.validFrom && voucher.validUntil
                          ? `${formatDate(voucher.validFrom)} – ${formatDate(voucher.validUntil)}`
                          : voucher.validFrom
                            ? `Mulai ${formatDate(voucher.validFrom)}`
                            : voucher.validUntil
                              ? `Sampai ${formatDate(voucher.validUntil)}`
                              : null}
                      </span>
                    </div>
                  )}

                  <Separator />

                  {/* Actions */}
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => openEditDialog(voucher)}
                      title="Edit"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => handleToggleActive(voucher)}
                      title={voucher.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                    >
                      {voucher.isActive ? (
                        <ToggleRight className="h-4 w-4 text-emerald-500" />
                      ) : (
                        <ToggleLeft className="h-4 w-4 text-gray-400" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => handleDelete(voucher.id)}
                      disabled={deletingId === voucher.id}
                      title="Hapus"
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 ml-auto"
                      onClick={() => handleCopyCode(voucher)}
                      title="Salin kode"
                    >
                      {copiedId === voucher.id ? (
                        <Check className="h-4 w-4 text-emerald-500" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={(open) => {
        if (!open) resetForm()
        setDialogOpen(open)
      }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingVoucher ? 'Edit Voucher' : 'Buat Voucher Baru'}</DialogTitle>
            <DialogDescription>
              {editingVoucher
                ? 'Ubah informasi voucher diskon.'
                : 'Isi detail voucher diskon baru.'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Kode Voucher */}
            <div className="space-y-2">
              <Label htmlFor="voucher-code">Kode Voucher</Label>
              <Input
                id="voucher-code"
                placeholder="DISKON10"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                disabled={!!editingVoucher}
              />
            </div>

            {/* Nama Voucher */}
            <div className="space-y-2">
              <Label htmlFor="voucher-name">Nama Voucher</Label>
              <Input
                id="voucher-name"
                placeholder="Diskon Akhir Tahun"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            {/* Tipe Diskon */}
            <div className="space-y-2">
              <Label>Tipe Diskon</Label>
              <Select value={type} onValueChange={(v) => setType(v as 'percentage' | 'flat')}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="percentage">Persen</SelectItem>
                  <SelectItem value="flat">Rupiah</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Nilai Diskon */}
            <div className="space-y-2">
              <Label htmlFor="voucher-value">Nilai Diskon</Label>
              <div className="relative">
                {type === 'flat' && (
                  <span className="absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted-foreground">
                    Rp
                  </span>
                )}
                <Input
                  id="voucher-value"
                  type="number"
                  min="0"
                  max={type === 'percentage' ? '100' : undefined}
                  placeholder={type === 'percentage' ? '10' : '50000'}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  className={type === 'flat' ? 'pl-10' : ''}
                />
                {type === 'percentage' && (
                  <span className="absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted-foreground">
                    %
                  </span>
                )}
              </div>
            </div>

            {/* Maks. Diskon (percentage only) */}
            {type === 'percentage' && (
              <div className="space-y-2">
                <Label htmlFor="voucher-max-discount">Maks. Diskon</Label>
                <div className="relative">
                  <span className="absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted-foreground">
                    Rp
                  </span>
                  <Input
                    id="voucher-max-discount"
                    type="number"
                    min="0"
                    placeholder="Kosongkan tanpa batas"
                    value={maxDiscount}
                    onChange={(e) => setMaxDiscount(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
            )}

            {/* Min. Belanja */}
            <div className="space-y-2">
              <Label htmlFor="voucher-min-purchase">Min. Belanja</Label>
              <div className="relative">
                <span className="absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted-foreground">
                  Rp
                </span>
                <Input
                  id="voucher-min-purchase"
                  type="number"
                  min="0"
                  placeholder="0"
                  value={minPurchase}
                  onChange={(e) => setMinPurchase(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            {/* Batas Penggunaan */}
            <div className="space-y-2">
              <Label htmlFor="voucher-usage-limit">Batas Penggunaan</Label>
              <Input
                id="voucher-usage-limit"
                type="number"
                min="0"
                placeholder="0 = tak terbatas"
                value={usageLimit}
                onChange={(e) => setUsageLimit(e.target.value)}
              />
            </div>

            {/* Periode Aktif */}
            <div className="space-y-2">
              <Label>Periode Aktif</Label>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <span className="text-muted-foreground text-xs">Dari</span>
                  <Input
                    type="date"
                    value={validFrom}
                    onChange={(e) => setValidFrom(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-muted-foreground text-xs">Sampai</span>
                  <Input
                    type="date"
                    value={validUntil}
                    onChange={(e) => setValidUntil(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Aktif Toggle */}
            <div className="flex items-center justify-between">
              <Label htmlFor="voucher-active">Aktif</Label>
              <Switch
                id="voucher-active"
                checked={isActive}
                onCheckedChange={setIsActive}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDialogOpen(false)
                resetForm()
              }}
              disabled={saving}
            >
              Batal
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? 'Menyimpan...' : 'Simpan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}