'use client'

import { useState, useEffect } from 'react'
import { Plus, Pencil, Trash2, CreditCard, Check, X, Package } from 'lucide-react'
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
  DialogFooter,
} from '@/components/ui/dialog'
import { Switch } from '@/components/ui/switch'
import type { SubscriptionPlan } from '@/lib/types'
import { toast } from 'sonner'
import { formatRupiah } from '@/lib/format'

interface PlanFormState {
  name: string
  displayName: string
  price: string
  maxProducts: string
  maxEmployees: string
  maxOutlets: string
  features: string
  isActive: boolean
  sortOrder: string
}

const initialForm: PlanFormState = {
  name: '',
  displayName: '',
  price: '0',
  maxProducts: '10',
  maxEmployees: '1',
  maxOutlets: '1',
  features: '',
  isActive: true,
  sortOrder: '0',
}

function getPlanBorderColor(plan: SubscriptionPlan): string {
  switch (plan.name.toLowerCase()) {
    case 'free':
      return 'border-l-gray-400'
    case 'starter':
      return 'border-l-blue-500'
    case 'pro':
      return 'border-l-emerald-500'
    case 'enterprise':
      return 'border-l-purple-500'
    default:
      return 'border-l-gray-300'
  }
}

function parseFeatures(featuresJson: string): string[] {
  try {
    const parsed = JSON.parse(featuresJson)
    if (Array.isArray(parsed)) return parsed
    return []
  } catch {
    return []
  }
}

export function AdminPlansView() {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | null>(null)
  const [form, setForm] = useState<PlanFormState>(initialForm)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)

  const fetchPlans = async () => {
    try {
      const res = await fetch('/api/admin/plans')
      if (!res.ok) throw new Error('Gagal mengambil data paket')
      const data = await res.json()
      setPlans(data)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Terjadi kesalahan')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPlans()
  }, [])

  const openCreateDialog = () => {
    setEditingPlan(null)
    setForm(initialForm)
    setDialogOpen(true)
  }

  const openEditDialog = (plan: SubscriptionPlan) => {
    setEditingPlan(plan)
    const featuresList = parseFeatures(plan.features)
    setForm({
      name: plan.name,
      displayName: plan.displayName,
      price: String(plan.price),
      maxProducts: String(plan.maxProducts),
      maxEmployees: String(plan.maxEmployees),
      maxOutlets: String(plan.maxOutlets),
      features: featuresList.join('\n'),
      isActive: plan.isActive,
      sortOrder: String(plan.sortOrder),
    })
    setDialogOpen(true)
  }

  const handleSave = async () => {
    if (!form.name.trim() || !form.displayName.trim()) {
      toast.error('Nama paket dan nama tampilan wajib diisi')
      return
    }

    const featuresArray = form.features
      .split('\n')
      .map((f) => f.trim())
      .filter((f) => f.length > 0)

    const payload = {
      name: form.name.trim(),
      displayName: form.displayName.trim(),
      price: Number(form.price) || 0,
      maxProducts: Number(form.maxProducts) || 0,
      maxEmployees: Number(form.maxEmployees) || 0,
      maxOutlets: Number(form.maxOutlets) || 0,
      features: JSON.stringify(featuresArray),
      isActive: form.isActive,
      sortOrder: Number(form.sortOrder) || 0,
    }

    setSaving(true)
    try {
      const url = editingPlan
        ? `/api/admin/plans?id=${editingPlan.id}`
        : '/api/admin/plans'
      const method = editingPlan ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || 'Gagal menyimpan paket')
      }

      toast.success(editingPlan ? 'Paket berhasil diperbarui' : 'Paket berhasil dibuat')
      setDialogOpen(false)
      fetchPlans()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Terjadi kesalahan')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (plan: SubscriptionPlan) => {
    if (!confirm(`Yakin ingin menghapus paket "${plan.displayName}"?`)) return

    setDeleting(plan.id)
    try {
      const res = await fetch(`/api/admin/plans?id=${plan.id}`, {
        method: 'DELETE',
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || 'Gagal menghapus paket')
      }

      toast.success('Paket berhasil dihapus')
      fetchPlans()
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Terjadi kesalahan'
      )
    } finally {
      setDeleting(null)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="h-8 w-48 animate-pulse rounded bg-muted" />
            <div className="mt-2 h-4 w-72 animate-pulse rounded bg-muted" />
          </div>
          <div className="h-10 w-36 animate-pulse rounded bg-muted" />
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-80 animate-pulse rounded-lg border bg-muted/50" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Kelola Paket Langganan</h2>
          <p className="text-sm text-muted-foreground">
            Atur paket langganan yang tersedia untuk bisnis
          </p>
        </div>
        <Button onClick={openCreateDialog} className="gap-2">
          <Plus className="h-4 w-4" />
          Tambah Paket
        </Button>
      </div>

      {/* Plans Grid */}
      {plans.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Package className="mb-4 h-12 w-12 text-muted-foreground/50" />
            <p className="text-lg font-medium text-muted-foreground">Belum ada paket</p>
            <p className="text-sm text-muted-foreground">
              Klik tombol &quot;Tambah Paket&quot; untuk membuat paket pertama
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
          {plans.map((plan) => {
            const features = parseFeatures(plan.features)
            const borderColor = getPlanBorderColor(plan)
            const isFree = plan.price === 0

            return (
              <Card key={plan.id} className={`border-l-4 ${borderColor}`}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-lg">{plan.displayName}</CardTitle>
                    <div className="flex shrink-0 gap-1">
                      {isFree && (
                        <Badge variant="secondary" className="text-xs">
                          Default
                        </Badge>
                      )}
                      <Badge variant={plan.isActive ? 'default' : 'outline'}>
                        {plan.isActive ? (
                          <Check className="mr-1 h-3 w-3" />
                        ) : (
                          <X className="mr-1 h-3 w-3" />
                        )}
                        {plan.isActive ? 'Aktif' : 'Nonaktif'}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex items-baseline gap-1">
                    <CreditCard className="h-4 w-4 text-muted-foreground" />
                    {isFree ? (
                      <span className="text-2xl font-bold text-emerald-600">Gratis</span>
                    ) : (
                      <span className="text-2xl font-bold">
                        {formatRupiah(plan.price)}
                      </span>
                    )}
                    {!isFree && (
                      <span className="text-sm text-muted-foreground">/bulan</span>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  {/* Features */}
                  {features.length > 0 && (
                    <div className="space-y-1.5">
                      <ul className="space-y-1">
                        {features.map((feature, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-sm">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Divider */}
                  <div className="border-t" />

                  {/* Limits */}
                  <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Produk</span>
                      <span className="font-medium">
                        {plan.maxProducts === 0 ? 'Tak terbatas' : plan.maxProducts}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Karyawan</span>
                      <span className="font-medium">
                        {plan.maxEmployees === 0 ? 'Tak terbatas' : plan.maxEmployees}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Outlet</span>
                      <span className="font-medium">
                        {plan.maxOutlets === 0 ? 'Tak terbatas' : plan.maxOutlets}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 border-t pt-4">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 gap-1.5"
                      onClick={() => openEditDialog(plan)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5 text-destructive hover:bg-destructive hover:text-destructive-foreground"
                      onClick={() => handleDelete(plan)}
                      disabled={deleting === plan.id}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {deleting === plan.id ? '...' : 'Hapus'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingPlan ? 'Edit Paket' : 'Tambah Paket Baru'}
            </DialogTitle>
          </DialogHeader>

          <div className="grid gap-4 py-2">
            {/* Internal Name */}
            <div className="space-y-2">
              <Label htmlFor="plan-name">Nama Paket (Internal)</Label>
              <Input
                id="plan-name"
                placeholder="contoh: free, starter, pro, enterprise"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                disabled={!!editingPlan}
              />
              {editingPlan && (
                <p className="text-xs text-muted-foreground">
                  Nama internal tidak dapat diubah setelah dibuat
                </p>
              )}
            </div>

            {/* Display Name */}
            <div className="space-y-2">
              <Label htmlFor="plan-display-name">Nama Tampilan</Label>
              <Input
                id="plan-display-name"
                placeholder="contoh: Pintar Gratis, Pintar Pro"
                value={form.displayName}
                onChange={(e) => setForm({ ...form, displayName: e.target.value })}
              />
            </div>

            {/* Price */}
            <div className="space-y-2">
              <Label htmlFor="plan-price">Harga</Label>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-muted-foreground">Rp</span>
                <Input
                  id="plan-price"
                  type="number"
                  min="0"
                  placeholder="0"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Isi 0 untuk paket gratis
              </p>
            </div>

            {/* Limits */}
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="plan-products">Maks. Produk</Label>
                <Input
                  id="plan-products"
                  type="number"
                  min="0"
                  placeholder="10"
                  value={form.maxProducts}
                  onChange={(e) =>
                    setForm({ ...form, maxProducts: e.target.value })
                  }
                />
                <p className="text-xs text-muted-foreground">0 = tak terbatas</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="plan-employees">Maks. Karyawan</Label>
                <Input
                  id="plan-employees"
                  type="number"
                  min="0"
                  placeholder="1"
                  value={form.maxEmployees}
                  onChange={(e) =>
                    setForm({ ...form, maxEmployees: e.target.value })
                  }
                />
                <p className="text-xs text-muted-foreground">0 = tak terbatas</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="plan-outlets">Maks. Outlet</Label>
                <Input
                  id="plan-outlets"
                  type="number"
                  min="0"
                  placeholder="1"
                  value={form.maxOutlets}
                  onChange={(e) =>
                    setForm({ ...form, maxOutlets: e.target.value })
                  }
                />
                <p className="text-xs text-muted-foreground">0 = tak terbatas</p>
              </div>
            </div>

            {/* Features */}
            <div className="space-y-2">
              <Label htmlFor="plan-features">Fitur</Label>
              <textarea
                id="plan-features"
                className="flex min-h-[120px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 resize-none"
                placeholder={"Satu fitur per baris:\nLaporan penjualan\nManajemen stok\nMulti outlet"}
                value={form.features}
                onChange={(e) =>
                  setForm({ ...form, features: e.target.value })
                }
              />
              <p className="text-xs text-muted-foreground">
                Tulis satu fitur per baris
              </p>
            </div>

            {/* Active & Sort Order */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Switch
                  id="plan-active"
                  checked={form.isActive}
                  onCheckedChange={(checked) =>
                    setForm({ ...form, isActive: checked })
                  }
                />
                <Label htmlFor="plan-active" className="cursor-pointer">
                  Paket Aktif
                </Label>
              </div>
              <div className="flex items-center gap-2">
                <Label htmlFor="plan-sort-order" className="shrink-0">
                  Urutan
                </Label>
                <Input
                  id="plan-sort-order"
                  type="number"
                  min="0"
                  className="w-20"
                  value={form.sortOrder}
                  onChange={(e) =>
                    setForm({ ...form, sortOrder: e.target.value })
                  }
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Batal
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? 'Menyimpan...' : editingPlan ? 'Perbarui' : 'Simpan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}