'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  Store,
  CreditCard,
  Printer,
  User,
  Plus,
  Trash2,
  Loader2,
  Save,
  Eye,
  EyeOff,
  AlertTriangle,
  Receipt,
  Ticket,
  Pencil,
} from 'lucide-react'

import { useAppStore } from '@/store/app-store'
import type { PaymentMethod, Voucher } from '@/lib/types'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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
import { Skeleton } from '@/components/ui/skeleton'

// ── Helpers ──────────────────────────────────────────────────────────────────

function formatCurrency(amount: number): string {
  return `Rp ${new Intl.NumberFormat('id-ID').format(amount)}`
}

function getTypeBadgeVariant(type: string) {
  switch (type) {
    case 'cash':
      return 'bg-emerald-100 text-emerald-700 border-emerald-200'
    case 'digital':
      return 'bg-sky-100 text-sky-700 border-sky-200'
    case 'edc':
      return 'bg-amber-100 text-amber-700 border-amber-200'
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200'
  }
}

function getTypeLabel(type: string) {
  switch (type) {
    case 'cash':
      return 'Tunai'
    case 'digital':
      return 'Digital'
    case 'edc':
      return 'EDC'
    default:
      return type
  }
}

// ── Component ────────────────────────────────────────────────────────────────

export function SettingsView() {
  const business = useAppStore((s) => s.business)
  const user = useAppStore((s) => s.user)
  const paymentMethods = useAppStore((s) => s.paymentMethods)
  const setPaymentMethods = useAppStore((s) => s.setPaymentMethods)

  return (
    <div className="space-y-0">
      <Tabs defaultValue="profil" className="w-full">
        <TabsList className="mb-6 flex-wrap">
          <TabsTrigger value="profil" className="gap-1.5">
            <Store className="size-4" />
            <span className="hidden sm:inline">Profil Usaha</span>
            <span className="sm:hidden">Profil</span>
          </TabsTrigger>
          <TabsTrigger value="pembayaran" className="gap-1.5">
            <CreditCard className="size-4" />
            <span className="hidden sm:inline">Metode Pembayaran</span>
            <span className="sm:hidden">Bayar</span>
          </TabsTrigger>
          <TabsTrigger value="struk" className="gap-1.5">
            <Printer className="size-4" />
            <span className="hidden sm:inline">Struk & Cetak</span>
            <span className="sm:hidden">Struk</span>
          </TabsTrigger>
          <TabsTrigger value="voucher" className="gap-1.5">
            <Ticket className="size-4" />
            <span className="hidden sm:inline">Voucher</span>
            <span className="sm:hidden">Voucher</span>
          </TabsTrigger>
          <TabsTrigger value="akun" className="gap-1.5">
            <User className="size-4" />
            <span className="hidden sm:inline">Akun</span>
            <span className="sm:hidden">Akun</span>
          </TabsTrigger>
        </TabsList>

        {/* ── Tab 1: Profil Usaha ──────────────────────────────────────── */}
        <TabsContent value="profil">
          <BusinessProfileTab businessId={business?.id} />
        </TabsContent>

        {/* ── Tab 2: Metode Pembayaran ────────────────────────────────── */}
        <TabsContent value="pembayaran">
          <PaymentMethodsTab
            businessId={business?.id}
            paymentMethods={paymentMethods}
            setPaymentMethods={setPaymentMethods}
          />
        </TabsContent>

        {/* ── Tab 3: Struk & Cetak ────────────────────────────────────── */}
        <TabsContent value="struk">
          <ReceiptSettingsTab business={business} />
        </TabsContent>

        {/* ── Tab 4: Voucher ─────────────────────────────────────────── */}
        <TabsContent value="voucher">
          <VoucherTab businessId={business?.id} />
        </TabsContent>

        {/* ── Tab 5: Akun ─────────────────────────────────────────────── */}
        <TabsContent value="akun">
          <AccountTab user={user} />
        </TabsContent>
      </Tabs>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════════
// TAB 1: Business Profile
// ═══════════════════════════════════════════════════════════════════════════════

function BusinessProfileTab({ businessId }: { businessId?: string }) {
  const business = useAppStore((s) => s.business)

  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    name: business?.name ?? '',
    address: business?.address ?? '',
    phone: business?.phone ?? '',
    email: business?.email ?? '',
    taxId: business?.taxId ?? '',
    taxRate: business?.taxRate?.toString() ?? '11',
    footerText: business?.footerText ?? '',
    businessType: business?.businessType ?? 'retail',
  })

  // Fetch settings on mount
  useEffect(() => {
    if (!businessId) return
    let cancelled = false
    ;(async () => {
      setLoading(true)
      try {
        const res = await fetch(`/api/settings?businessId=${businessId}`)
        if (!res.ok) throw new Error('Failed to fetch')
        const data = await res.json()
        if (!cancelled) {
          setForm({
            name: data.name ?? '',
            address: data.address ?? '',
            phone: data.phone ?? '',
            email: data.email ?? '',
            taxId: data.taxId ?? '',
            taxRate: data.taxRate?.toString() ?? '11',
            footerText: data.footerText ?? '',
            businessType: data.businessType ?? 'retail',
          })
        }
      } catch {
        // use defaults
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [businessId])

  const handleSave = useCallback(async () => {
    if (!businessId) return
    setSaving(true)
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ businessId, ...form }),
      })
      if (!res.ok) throw new Error()
      toast.success('Pengaturan berhasil disimpan')
    } catch {
      toast.error('Gagal menyimpan pengaturan')
    } finally {
      setSaving(false)
    }
  }, [businessId, form])

  const updateField = (field: string, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }))

  if (loading) {
    return (
      <Card>
        <CardContent className="space-y-5 p-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-9 w-full" />
            </div>
          ))}
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Informasi Usaha</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-2">
            <Label htmlFor="business-name">Nama Usaha</Label>
            <Input
              id="business-name"
              value={form.name}
              onChange={(e) => updateField('name', e.target.value)}
              placeholder="Masukkan nama usaha"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="business-phone">Telepon</Label>
            <Input
              id="business-phone"
              value={form.phone}
              onChange={(e) => updateField('phone', e.target.value)}
              placeholder="08xxxxxxxxxx"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="business-address">Alamat</Label>
          <Textarea
            id="business-address"
            value={form.address}
            onChange={(e) => updateField('address', e.target.value)}
            placeholder="Masukkan alamat lengkap"
            rows={3}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-2">
            <Label htmlFor="business-email">Email</Label>
            <Input
              id="business-email"
              type="email"
              value={form.email}
              onChange={(e) => updateField('email', e.target.value)}
              placeholder="email@usaha.com"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="business-npwp">NPWP</Label>
            <Input
              id="business-npwp"
              value={form.taxId}
              onChange={(e) => updateField('taxId', e.target.value)}
              placeholder="XX.XXX.XXX.X-XXX.XXX"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="business-tax-rate">Tarif Pajak (%)</Label>
            <div className="relative">
              <Input
                id="business-tax-rate"
                type="text"
                inputMode="numeric"
                value={form.taxRate ?? ''}
                onChange={(e) => {
                  const val = parseFloat(e.target.value.replace(/\D/g, '')) || 0
                  updateField('taxRate', Math.min(val, 100).toString())
                }}
                placeholder="11"
                className="pr-8"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">%</span>
            </div>
            <p className="text-xs text-slate-400">Tarif pajak yang diterapkan pada setiap transaksi penjualan</p>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="receipt-footer">Teks Footer Struk</Label>
          <Textarea
            id="receipt-footer"
            value={form.footerText}
            onChange={(e) => updateField('footerText', e.target.value)}
            placeholder="Teks yang ditampilkan di bagian bawah struk"
            rows={2}
          />
          <p className="text-xs text-slate-400">
            Akan muncul di bagian bawah setiap struk yang dicetak
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="business-type">Jenis Usaha</Label>
          <Select value={form.businessType} onValueChange={(v) => updateField('businessType', v)}>
            <SelectTrigger id="business-type" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="retail">Retail / Toko (Tidak ada meja)</SelectItem>
              <SelectItem value="fnb">F&B / Restoran (Dengan meja & KOT)</SelectItem>
              <SelectItem value="service">Jasa / Service</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-slate-400">
            F&B mengaktifkan manajemen meja, dine-in/takeaway, dan Kitchen Order Ticket
          </p>
        </div>

        <div className="flex justify-end pt-2">
          <Button
            onClick={handleSave}
            disabled={saving}
            className="bg-emerald-600 hover:bg-emerald-700 text-white min-w-[120px]"
          >
            {saving ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Save className="size-4" />
            )}
            <span className="ml-2">Simpan</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

// ═══════════════════════════════════════════════════════════════════════════════
// TAB 2: Payment Methods
// ═══════════════════════════════════════════════════════════════════════════════

function PaymentMethodsTab({
  businessId,
  paymentMethods,
  setPaymentMethods,
}: {
  businessId?: string
  paymentMethods: PaymentMethod[]
  setPaymentMethods: (methods: PaymentMethod[]) => void
}) {
  const [loading, setLoading] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [newType, setNewType] = useState('cash')
  const [creating, setCreating] = useState(false)

  // Fetch payment methods
  const fetchMethods = useCallback(async () => {
    if (!businessId) return
    setLoading(true)
    try {
      const res = await fetch(
        `/api/payment-methods?businessId=${businessId}`
      )
      if (!res.ok) throw new Error()
      const data = await res.json()
      setPaymentMethods(data)
    } catch {
      toast.error('Gagal memuat metode pembayaran')
    } finally {
      setLoading(false)
    }
  }, [businessId, setPaymentMethods])

  useEffect(() => {
    fetchMethods()
  }, [fetchMethods])

  // Create
  const handleCreate = useCallback(async () => {
    if (!businessId || !newName.trim()) return
    setCreating(true)
    try {
      const res = await fetch('/api/payment-methods', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId,
          name: newName.trim(),
          type: newType,
        }),
      })
      if (!res.ok) throw new Error()
      toast.success('Metode pembayaran berhasil ditambahkan')
      setDialogOpen(false)
      setNewName('')
      setNewType('cash')
      fetchMethods()
    } catch {
      toast.error('Gagal menambah metode pembayaran')
    } finally {
      setCreating(false)
    }
  }, [businessId, newName, newType, fetchMethods])

  // Toggle active
  const handleToggle = useCallback(
    async (method: PaymentMethod) => {
      try {
        const res = await fetch('/api/payment-methods', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: method.id,
            isActive: !method.isActive,
          }),
        })
        if (!res.ok) throw new Error()
        fetchMethods()
      } catch {
        toast.error('Gagal mengubah status metode pembayaran')
      }
    },
    [fetchMethods]
  )

  // Delete
  const handleDelete = useCallback(
    async (id: string) => {
      try {
        const res = await fetch(
          `/api/payment-methods?id=${id}`,
          { method: 'DELETE' }
        )
        if (!res.ok) throw new Error()
        toast.success('Metode pembayaran berhasil dihapus')
        fetchMethods()
      } catch {
        toast.error('Gagal menghapus metode pembayaran')
      }
    },
    [fetchMethods]
  )

  if (loading && paymentMethods.length === 0) {
    return (
      <Card>
        <CardContent className="space-y-4 p-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Metode Pembayaran
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Kelola metode pembayaran yang tersedia di kasir
          </p>
        </div>
        <Button
          onClick={() => setDialogOpen(true)}
          className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
          size="sm"
        >
          <Plus className="size-4" />
          Tambah Metode
        </Button>
      </div>

      {/* List */}
      {paymentMethods.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="size-12 rounded-full bg-slate-100 flex items-center justify-center mb-3">
              <CreditCard className="size-5 text-slate-400" />
            </div>
            <p className="text-sm text-slate-500">
              Belum ada metode pembayaran
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Tambahkan metode pembayaran untuk transaksi
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {paymentMethods.map((method) => (
            <Card key={method.id} className="border-slate-200">
              <CardContent className="flex items-center gap-4 p-4">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div
                    className={`size-9 rounded-lg flex items-center justify-center shrink-0 ${
                      method.type === 'cash'
                        ? 'bg-emerald-100'
                        : method.type === 'digital'
                          ? 'bg-sky-100'
                          : 'bg-amber-100'
                    }`}
                  >
                    <CreditCard
                      className={`size-4 ${
                        method.type === 'cash'
                          ? 'text-emerald-600'
                          : method.type === 'digital'
                            ? 'text-sky-600'
                            : 'text-amber-600'
                      }`}
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {method.name}
                    </p>
                    <Badge
                      variant="outline"
                      className={`text-[10px] px-1.5 py-0 border mt-0.5 ${getTypeBadgeVariant(method.type)}`}
                    >
                      {getTypeLabel(method.type)}
                    </Badge>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <span className="text-xs text-slate-500 hidden sm:inline">
                      Aktif
                    </span>
                    <Switch
                      checked={method.isActive}
                      onCheckedChange={() => handleToggle(method)}
                    />
                  </label>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 text-slate-400 hover:text-red-600 hover:bg-red-50"
                    onClick={() => handleDelete(method.id)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tambah Metode Pembayaran</DialogTitle>
            <DialogDescription>
              Tambahkan metode pembayaran baru yang tersedia di kasir Anda.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="pm-name">Nama Metode</Label>
              <Input
                id="pm-name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Contoh: GoPay, QRIS, BCA Debit"
                onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
              />
            </div>
            <div className="space-y-2">
              <Label>Tipe</Label>
              <Select value={newType} onValueChange={setNewType}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Tunai</SelectItem>
                  <SelectItem value="digital">Digital</SelectItem>
                  <SelectItem value="edc">EDC</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDialogOpen(false)}
            >
              Batal
            </Button>
            <Button
              onClick={handleCreate}
              disabled={creating || !newName.trim()}
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {creating && <Loader2 className="size-4 animate-spin" />}
              <span className="ml-1.5">Tambah</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════════
// TAB 3: Receipt & Print Settings
// ═══════════════════════════════════════════════════════════════════════════════

function ReceiptSettingsTab({ business }: { business: ReturnType<typeof useAppStore.getState>['business'] }) {
  const { setBusiness } = useAppStore()
  const [showLogo, setShowLogo] = useState(business?.receiptShowLogo ?? true)
  const [showAddress, setShowAddress] = useState(business?.receiptShowAddress ?? true)
  const [showNpwp, setShowNpwp] = useState(business?.receiptShowNpwp ?? false)
  const [paperSize, setPaperSize] = useState(business?.receiptPaperSize ?? '80mm')
  const [copies, setCopies] = useState(business?.receiptCopies ?? 1)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setShowLogo(business?.receiptShowLogo ?? true)
    setShowAddress(business?.receiptShowAddress ?? true)
    setShowNpwp(business?.receiptShowNpwp ?? false)
    setPaperSize(business?.receiptPaperSize ?? '80mm')
    setCopies(business?.receiptCopies ?? 1)
  }, [business])

  const handleSave = useCallback(async () => {
    if (!business) return
    setSaving(true)
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId: business.id,
          receiptShowLogo: showLogo,
          receiptShowAddress: showAddress,
          receiptShowNpwp: showNpwp,
          receiptPaperSize: paperSize,
          receiptCopies: copies,
        }),
      })
      if (!res.ok) {
        const json = await res.json().catch(() => ({}))
        throw new Error(json.error ?? 'Gagal menyimpan')
      }
      const updated = await res.json()
      setBusiness({ ...business, ...updated })
      toast.success('Pengaturan struk berhasil disimpan')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Terjadi kesalahan')
    } finally {
      setSaving(false)
    }
  }, [business, showLogo, showAddress, showNpwp, paperSize, copies, setBusiness])

  const now = new Date()
  const dateStr = now.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
  const timeStr = now.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  })

  const receiptWidth = paperSize === '58mm' ? 'w-[220px]' : 'w-[280px]'

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Preview */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Receipt className="size-4 text-slate-500" />
            Pratinjau Struk
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center">
            <div
              className={`${receiptWidth} bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden`}
            >
              <div className="p-4 font-mono text-[11px] leading-relaxed text-slate-800">
                {/* Header */}
                {showLogo && (
                  <div className="text-center mb-1">
                    <div className="inline-block size-8 bg-slate-200 rounded" />
                  </div>
                )}
                <p className="text-center font-bold text-[13px]">
                  {business?.name ?? 'Nama Usaha'}
                </p>
                {showAddress && business?.address && (
                  <p className="text-center text-[10px] text-slate-500">
                    {business.address}
                  </p>
                )}
                {showNpwp && (
                  <p className="text-center text-[10px] text-slate-500">
                    NPWP: {business?.taxId ?? 'XX.XXX.XXX.X-XXX.XXX'}
                  </p>
                )}
                <div className="border-t border-dashed border-slate-300 mt-2 pt-2">
                  <div className="flex justify-between">
                    <span>INV-20260620-001</span>
                    <span>Kasir: Admin</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{dateStr}</span>
                    <span>{timeStr}</span>
                  </div>
                </div>

                {/* Items */}
                <div className="border-t border-dashed border-slate-300 mt-2 pt-2 space-y-1">
                  <div>
                    <p className="font-medium">Kopi Susu Gula Aren</p>
                    <div className="flex justify-between text-slate-500">
                      <span>2 x {formatCurrency(18000)}</span>
                      <span>{formatCurrency(36000)}</span>
                    </div>
                  </div>
                  <div>
                    <p className="font-medium">Roti Bakar Cokelat</p>
                    <div className="flex justify-between text-slate-500">
                      <span>1 x {formatCurrency(15000)}</span>
                      <span>{formatCurrency(15000)}</span>
                    </div>
                  </div>
                </div>

                {/* Totals */}
                <div className="border-t border-dashed border-slate-300 mt-2 pt-2 space-y-0.5">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>{formatCurrency(51000)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Diskon</span>
                    <span>-{formatCurrency(0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>PPN 11%</span>
                    <span>{formatCurrency(5610)}</span>
                  </div>
                  <div className="border-t border-slate-400 mt-1 pt-1 flex justify-between font-bold text-[12px]">
                    <span>TOTAL</span>
                    <span>{formatCurrency(56610)}</span>
                  </div>
                  <div className="flex justify-between mt-1">
                    <span>Tunai</span>
                    <span>{formatCurrency(100000)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Kembalian</span>
                    <span>{formatCurrency(43390)}</span>
                  </div>
                </div>

                {/* Footer */}
                <div className="border-t border-dashed border-slate-300 mt-2 pt-2 text-center text-[10px] text-slate-400">
                  <p>Terima kasih atas kunjungan Anda!</p>
                  <p>
                    {business?.footerText ??
                      'Barang yang sudah dibeli tidak dapat dikembalikan'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Settings */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Pengaturan Struk</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Toggles */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-sm font-medium">Tampilkan Logo</Label>
                <p className="text-xs text-slate-400">
                  Tampilkan logo usaha di struk
                </p>
              </div>
              <Switch checked={showLogo} onCheckedChange={setShowLogo} />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-sm font-medium">
                  Tampilkan Alamat
                </Label>
                <p className="text-xs text-slate-400">
                  Tampilkan alamat usaha di struk
                </p>
              </div>
              <Switch checked={showAddress} onCheckedChange={setShowAddress} />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-sm font-medium">Tampilkan NPWP</Label>
                <p className="text-xs text-slate-400">
                  Tampilkan nomor NPWP di struk
                </p>
              </div>
              <Switch checked={showNpwp} onCheckedChange={setShowNpwp} />
            </div>
          </div>

          {/* Paper Size */}
          <div className="space-y-2">
            <Label>Ukuran Kertas</Label>
            <Select value={paperSize} onValueChange={setPaperSize}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="58mm">58mm (Thermal mini)</SelectItem>
                <SelectItem value="80mm">80mm (Thermal standar)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Copies */}
          <div className="space-y-2">
            <Label htmlFor="copies">Jumlah Salinan</Label>
            <Input
              id="copies"
              type="number"
              min={1}
              max={5}
              value={copies}
              onChange={(e) => {
                const val = parseInt(e.target.value) || 1
                setCopies(Math.min(5, Math.max(1, val)))
              }}
              className="w-32"
            />
            <p className="text-xs text-slate-400">Maksimal 5 salinan</p>
          </div>

          <div className="flex justify-end pt-2">
            <Button
              onClick={handleSave}
              disabled={saving}
              className="bg-emerald-600 hover:bg-emerald-700 text-white min-w-[140px]"
            >
              {saving ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              <span className="ml-2">Simpan Pengaturan</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════════
// TAB 4: Account
// ═══════════════════════════════════════════════════════════════════════════════

function AccountTab({ user }: { user: ReturnType<typeof useAppStore.getState>['user'] }) {
  const [showOldPassword, setShowOldPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [passwordForm, setPasswordForm] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
  })

  const handleChangePassword = useCallback(() => {
    if (!passwordForm.oldPassword || !passwordForm.newPassword) {
      toast.error('Harap isi semua field password')
      return
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('Konfirmasi password tidak cocok')
      return
    }
    toast.info('Fitur ini akan segera tersedia')
    setPasswordForm({ oldPassword: '', newPassword: '', confirmPassword: '' })
  }, [passwordForm])

  const updatePasswordField = (field: string, value: string) =>
    setPasswordForm((prev) => ({ ...prev, [field]: value }))

  return (
    <div className="space-y-6">
      {/* User Info Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Informasi Akun</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="size-14 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
              <span className="text-lg font-semibold text-emerald-700">
                {user?.name?.charAt(0).toUpperCase() ?? 'U'}
              </span>
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-slate-900">
                {user?.name ?? 'Pengguna'}
              </h3>
              <p className="text-sm text-slate-500">{user?.email ?? '-'}</p>
              <Badge
                variant="outline"
                className="text-[10px] bg-emerald-50 text-emerald-700 border-emerald-200"
              >
                {user?.role === 'owner' ? 'Pemilik' : 'Admin'}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Change Password */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Ubah Password</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="old-password">Password Lama</Label>
            <div className="relative">
              <Input
                id="old-password"
                type={showOldPassword ? 'text' : 'password'}
                value={passwordForm.oldPassword}
                onChange={(e) =>
                  updatePasswordField('oldPassword', e.target.value)
                }
                placeholder="Masukkan password lama"
                className="pr-10"
              />
              <Button
                variant="ghost"
                size="icon"
                type="button"
                className="absolute right-1 top-1/2 -translate-y-1/2 size-7 text-slate-400 hover:text-slate-600"
                onClick={() => setShowOldPassword(!showOldPassword)}
              >
                {showOldPassword ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="new-password">Password Baru</Label>
            <div className="relative">
              <Input
                id="new-password"
                type={showNewPassword ? 'text' : 'password'}
                value={passwordForm.newPassword}
                onChange={(e) =>
                  updatePasswordField('newPassword', e.target.value)
                }
                placeholder="Masukkan password baru"
                className="pr-10"
              />
              <Button
                variant="ghost"
                size="icon"
                type="button"
                className="absolute right-1 top-1/2 -translate-y-1/2 size-7 text-slate-400 hover:text-slate-600"
                onClick={() => setShowNewPassword(!showNewPassword)}
              >
                {showNewPassword ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirm-password">Konfirmasi Password Baru</Label>
            <div className="relative">
              <Input
                id="confirm-password"
                type={showConfirmPassword ? 'text' : 'password'}
                value={passwordForm.confirmPassword}
                onChange={(e) =>
                  updatePasswordField('confirmPassword', e.target.value)
                }
                placeholder="Ulangi password baru"
                className="pr-10"
              />
              <Button
                variant="ghost"
                size="icon"
                type="button"
                className="absolute right-1 top-1/2 -translate-y-1/2 size-7 text-slate-400 hover:text-slate-600"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              >
                {showConfirmPassword ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </Button>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Button
              onClick={handleChangePassword}
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              Ubah Password
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Danger Zone */}
      <Card className="border-red-200">
        <CardHeader>
          <CardTitle className="text-base text-red-600 flex items-center gap-2">
            <AlertTriangle className="size-4" />
            Zona Berbahaya
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-slate-900">
                Hapus Akun
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Tindakan ini tidak dapat dibatalkan. Semua data usaha Anda akan
                dihapus secara permanen.
              </p>
            </div>
            <Button
              variant="outline"
              className="border-red-300 text-red-600 hover:bg-red-50 hover:text-red-700 shrink-0"
              onClick={() => setDeleteDialogOpen(true)}
            >
              Hapus Akun
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Delete Confirmation */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-red-600 flex items-center gap-2">
              <AlertTriangle className="size-5" />
              Hapus Akun?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-slate-600 leading-relaxed">
              Tindakan ini akan menghapus akun Anda beserta{' '}
              <strong>semua data usaha</strong> termasuk produk, transaksi,
              pelanggan, dan pengaturan secara permanen. Tindakan ini{' '}
              <strong>tidak dapat dibatalkan</strong>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700 text-white"
              onClick={() => {
                setDeleteDialogOpen(false)
                toast.info('Fitur ini akan segera tersedia')
              }}
            >
              Ya, Hapus Akun
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════════
// TAB 4: Voucher
// ═══════════════════════════════════════════════════════════════════════════════

function VoucherTab({ businessId }: { businessId?: string }) {
  const [vouchers, setVouchers] = useState<Voucher[]>([])
  const [loading, setLoading] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Voucher | null>(null)
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  const emptyForm = {
    code: '',
    name: '',
    type: 'percentage',
    value: '',
    minPurchase: '0',
    maxDiscount: '',
    usageLimit: '0',
    validFrom: '',
    validUntil: '',
    isActive: true,
  }
  const [form, setForm] = useState(emptyForm)

  // Fetch vouchers
  const fetchVouchers = useCallback(async () => {
    if (!businessId) return
    setLoading(true)
    try {
      const res = await fetch(`/api/vouchers?businessId=${businessId}`)
      if (!res.ok) throw new Error()
      const data = await res.json()
      setVouchers(data)
    } catch {
      toast.error('Gagal memuat voucher')
    } finally {
      setLoading(false)
    }
  }, [businessId])

  useEffect(() => {
    fetchVouchers()
  }, [fetchVouchers])

  // Determine voucher status
  const getVoucherStatus = useCallback((v: Voucher) => {
    if (v.validUntil && new Date(v.validUntil) < new Date()) return 'expired'
    if (v.isActive) return 'active'
    return 'inactive'
  }, [])

  // Format value display
  const formatValue = useCallback((v: Voucher) => {
    if (v.type === 'percentage') return `${v.value}%`
    return formatCurrency(v.value)
  }, [])

  // Open dialog for create
  const openCreate = useCallback(() => {
    setEditingId(null)
    setForm(emptyForm)
    setDialogOpen(true)
  }, [])

  // Open dialog for edit
  const openEdit = useCallback((v: Voucher) => {
    setEditingId(v.id)
    setForm({
      code: v.code,
      name: v.name,
      type: v.type,
      value: v.value.toString(),
      minPurchase: v.minPurchase.toString(),
      maxDiscount: v.maxDiscount?.toString() ?? '',
      usageLimit: v.usageLimit.toString(),
      validFrom: v.validFrom ? v.validFrom.split('T')[0] : '',
      validUntil: v.validUntil?.split('T')[0] ?? '',
      isActive: v.isActive,
    })
    setDialogOpen(true)
  }, [])

  // Save (create or update)
  const handleSave = useCallback(async () => {
    if (!businessId || !form.code.trim() || !form.name.trim() || !form.value) return
    setSaving(true)
    try {
      const body = {
        ...(editingId ? { id: editingId } : { businessId }),
        code: form.code.trim().toUpperCase(),
        name: form.name.trim(),
        type: form.type,
        value: parseFloat(form.value) || 0,
        minPurchase: parseFloat(form.minPurchase) || 0,
        maxDiscount: form.type === 'percentage' && form.maxDiscount
          ? parseFloat(form.maxDiscount) || null
          : null,
        usageLimit: parseInt(form.usageLimit) || 0,
        validFrom: form.validFrom || null,
        validUntil: form.validUntil || null,
        isActive: form.isActive,
      }
      const res = await fetch('/api/vouchers', {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) throw new Error()
      toast.success(editingId ? 'Voucher berhasil diperbarui' : 'Voucher berhasil ditambahkan')
      setDialogOpen(false)
      fetchVouchers()
    } catch {
      toast.error(editingId ? 'Gagal memperbarui voucher' : 'Gagal menambah voucher')
    } finally {
      setSaving(false)
    }
  }, [businessId, editingId, form, fetchVouchers])

  // Toggle active
  const handleToggle = useCallback(
    async (v: Voucher) => {
      try {
        const res = await fetch('/api/vouchers', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: v.id, isActive: !v.isActive }),
        })
        if (!res.ok) throw new Error()
        fetchVouchers()
      } catch {
        toast.error('Gagal mengubah status voucher')
      }
    },
    [fetchVouchers]
  )

  // Delete
  const handleDelete = useCallback(async () => {
    if (!deleteTarget) return
    try {
      const res = await fetch(`/api/vouchers?id=${deleteTarget.id}`, {
        method: 'DELETE',
      })
      if (!res.ok) throw new Error()
      toast.success('Voucher berhasil dihapus')
      setDeleteDialogOpen(false)
      setDeleteTarget(null)
      fetchVouchers()
    } catch {
      toast.error('Gagal menghapus voucher')
    }
  }, [deleteTarget, fetchVouchers])

  const statusBadge: Record<string, string> = {
    active: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    inactive: 'bg-slate-100 text-slate-500 border-slate-200',
    expired: 'bg-red-100 text-red-700 border-red-200',
  }

  const statusLabel: Record<string, string> = {
    active: 'Aktif',
    inactive: 'Nonaktif',
    expired: 'Kedaluwarsa',
  }

  const updateField = (field: string, value: string | boolean) =>
    setForm((prev) => ({ ...prev, [field]: value }))

  if (loading && vouchers.length === 0) {
    return (
      <Card>
        <CardContent className="space-y-4 p-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Voucher</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Kelola voucher diskon untuk transaksi di kasir
          </p>
        </div>
        <Button
          onClick={openCreate}
          className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
          size="sm"
        >
          <Plus className="size-4" />
          Tambah Voucher
        </Button>
      </div>

      {/* List */}
      {vouchers.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="size-12 rounded-full bg-slate-100 flex items-center justify-center mb-3">
              <Ticket className="size-5 text-slate-400" />
            </div>
            <p className="text-sm text-slate-500">Belum ada voucher</p>
            <p className="text-xs text-slate-400 mt-1">
              Tambahkan voucher diskon untuk pelanggan Anda
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-slate-200">
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs text-slate-500">
                  <th className="p-3 font-medium">Kode</th>
                  <th className="p-3 font-medium">Nama</th>
                  <th className="p-3 font-medium">Tipe</th>
                  <th className="p-3 font-medium">Nilai</th>
                  <th className="p-3 font-medium">Min. Belanja</th>
                  <th className="p-3 font-medium">Maks. Diskon</th>
                  <th className="p-3 font-medium">Penggunaan</th>
                  <th className="p-3 font-medium">Status</th>
                  <th className="p-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {vouchers.map((v) => {
                  const status = getVoucherStatus(v)
                  return (
                    <tr
                      key={v.id}
                      className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50"
                    >
                      <td className="p-3">
                        <span className="font-mono font-semibold text-slate-900">
                          {v.code}
                        </span>
                      </td>
                      <td className="p-3 text-slate-700">{v.name}</td>
                      <td className="p-3">
                        <Badge
                          variant="outline"
                          className={`text-[10px] px-1.5 py-0 border ${
                            v.type === 'percentage'
                              ? 'bg-violet-100 text-violet-700 border-violet-200'
                              : 'bg-amber-100 text-amber-700 border-amber-200'
                          }`}
                        >
                          {v.type === 'percentage' ? 'Persentase' : 'Nominal'}
                        </Badge>
                      </td>
                      <td className="p-3 font-medium text-slate-900">
                        {formatValue(v)}
                      </td>
                      <td className="p-3 text-slate-600">
                        {v.minPurchase > 0 ? formatCurrency(v.minPurchase) : '-'}
                      </td>
                      <td className="p-3 text-slate-600">
                        {v.type === 'percentage' && v.maxDiscount
                          ? formatCurrency(v.maxDiscount)
                          : '-'}
                      </td>
                      <td className="p-3 text-slate-600">
                        {v.usageLimit > 0
                          ? `${v.usedCount}/${v.usageLimit}`
                          : `${v.usedCount}/∞`}
                      </td>
                      <td className="p-3">
                        <Badge
                          variant="outline"
                          className={`text-[10px] px-1.5 py-0 border ${statusBadge[status]}`}
                        >
                          {statusLabel[status]}
                        </Badge>
                      </td>
                      <td className="p-3">
                        <div className="flex items-center justify-end gap-1">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <Switch
                              checked={status !== 'expired' && v.isActive}
                              disabled={status === 'expired'}
                              onCheckedChange={() => handleToggle(v)}
                            />
                          </label>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8 text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                            onClick={() => openEdit(v)}
                          >
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8 text-slate-400 hover:text-red-600 hover:bg-red-50"
                            onClick={() => {
                              setDeleteTarget(v)
                              setDeleteDialogOpen(true)
                            }}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden divide-y divide-slate-100">
            {vouchers.map((v) => {
              const status = getVoucherStatus(v)
              return (
                <div key={v.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono font-semibold text-slate-900 text-sm">
                        {v.code}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        {v.name}
                      </p>
                    </div>
                    <Badge
                      variant="outline"
                      className={`text-[10px] px-1.5 py-0 border shrink-0 ${statusBadge[status]}`}
                    >
                      {statusLabel[status]}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                    <div>
                      <span className="text-slate-400">Tipe: </span>
                      <span className="text-slate-700">
                        {v.type === 'percentage' ? 'Persentase' : 'Nominal'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">Nilai: </span>
                      <span className="font-medium text-slate-900">
                        {formatValue(v)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">Min. Belanja: </span>
                      <span className="text-slate-700">
                        {v.minPurchase > 0 ? formatCurrency(v.minPurchase) : '-'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">Maks. Diskon: </span>
                      <span className="text-slate-700">
                        {v.type === 'percentage' && v.maxDiscount
                          ? formatCurrency(v.maxDiscount)
                          : '-'}
                      </span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-slate-400">Penggunaan: </span>
                      <span className="text-slate-700">
                        {v.usageLimit > 0
                          ? `${v.usedCount}/${v.usageLimit}`
                          : `${v.usedCount}/∞`}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-1 pt-1">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <span className="text-xs text-slate-500">Aktif</span>
                      <Switch
                        checked={status !== 'expired' && v.isActive}
                        disabled={status === 'expired'}
                        onCheckedChange={() => handleToggle(v)}
                      />
                    </label>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                      onClick={() => openEdit(v)}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 text-slate-400 hover:text-red-600 hover:bg-red-50"
                      onClick={() => {
                        setDeleteTarget(v)
                        setDeleteDialogOpen(true)
                      }}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        </Card>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingId ? 'Edit Voucher' : 'Tambah Voucher'}
            </DialogTitle>
            <DialogDescription>
              {editingId
                ? 'Perbarui informasi voucher diskon.'
                : 'Buat voucher diskon baru untuk pelanggan Anda.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="voucher-code">Kode Voucher</Label>
                <Input
                  id="voucher-code"
                  value={form.code}
                  onChange={(e) =>
                    updateField('code', e.target.value.toUpperCase())
                  }
                  placeholder="DISKON10"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="voucher-name">Nama Voucher</Label>
                <Input
                  id="voucher-name"
                  value={form.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  placeholder="Diskon Akhir Tahun"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Tipe Diskon</Label>
                <Select
                  value={form.type}
                  onValueChange={(val) => updateField('type', val)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percentage">Persentase (%)</SelectItem>
                    <SelectItem value="flat">Nominal (Rp)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="voucher-value">
                  {form.type === 'percentage' ? 'Persentase (%)' : 'Nominal (Rp)'}
                </Label>
                <Input
                  id="voucher-value"
                  type="number"
                  min={0}
                  max={form.type === 'percentage' ? 100 : undefined}
                  value={form.value}
                  onChange={(e) => updateField('value', e.target.value)}
                  placeholder={form.type === 'percentage' ? '10' : '50000'}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="voucher-min-purchase">Min. Belanja (Rp)</Label>
                <Input
                  id="voucher-min-purchase"
                  type="number"
                  min={0}
                  value={form.minPurchase}
                  onChange={(e) => updateField('minPurchase', e.target.value)}
                  placeholder="0"
                />
                <p className="text-xs text-slate-400">0 = tanpa minimum</p>
              </div>
              {form.type === 'percentage' && (
                <div className="space-y-2">
                  <Label htmlFor="voucher-max-discount">Maks. Diskon (Rp)</Label>
                  <Input
                    id="voucher-max-discount"
                    type="number"
                    min={0}
                    value={form.maxDiscount}
                    onChange={(e) => updateField('maxDiscount', e.target.value)}
                    placeholder="Kosongkan = tanpa batas"
                  />
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="voucher-usage-limit">Batas Penggunaan</Label>
              <Input
                id="voucher-usage-limit"
                type="number"
                min={0}
                value={form.usageLimit}
                onChange={(e) => updateField('usageLimit', e.target.value)}
                placeholder="0"
              />
              <p className="text-xs text-slate-400">0 = tidak terbatas</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="voucher-valid-from">Berlaku Mulai</Label>
                <Input
                  id="voucher-valid-from"
                  type="date"
                  value={form.validFrom}
                  onChange={(e) => updateField('validFrom', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="voucher-valid-until">Berlaku Sampai</Label>
                <Input
                  id="voucher-valid-until"
                  type="date"
                  value={form.validUntil}
                  onChange={(e) => updateField('validUntil', e.target.value)}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Batal
            </Button>
            <Button
              onClick={handleSave}
              disabled={
                saving || !form.code.trim() || !form.name.trim() || !form.value
              }
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {saving && <Loader2 className="size-4 animate-spin" />}
              <span className="ml-1.5">{editingId ? 'Simpan' : 'Tambah'}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="size-5 text-red-500" />
              Hapus Voucher?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-slate-600 leading-relaxed">
              Voucher <strong className="font-mono">{deleteTarget?.code}</strong>{' '}
              akan dihapus secara permanen. Tindakan ini tidak dapat dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700 text-white"
              onClick={handleDelete}
            >
              Ya, Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}