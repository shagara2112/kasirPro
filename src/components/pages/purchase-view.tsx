'use client'

import { useEffect, useState, useCallback, useMemo, useRef } from 'react'
import { format, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns'
import {
  Plus,
  Search,
  ShoppingBag,
  Truck,
  Users,
  Eye,
  X,
  XCircle,
  Pencil,
  Loader2,
  ChevronsLeft,
  ChevronsRight,
  ChevronLeft,
  ChevronRight,
  Ban,
  AlertTriangle,
  PackageSearch,
  UserCheck,
  Receipt,
} from 'lucide-react'

import { useAppStore } from '@/store/app-store'
import { toast } from 'sonner'
import { useIsMobile } from '@/hooks/use-mobile'
import type { PurchaseTransaction, PurchaseTransactionItem, Supplier, Product } from '@/lib/types'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerFooter,
} from '@/components/ui/drawer'

// ── Helpers ──────────────────────────────────────────────────────────────────

const ITEMS_PER_PAGE = 10

function formatRp(amount: number): string {
  return 'Rp ' + new Intl.NumberFormat('id-ID').format(amount)
}

function formatDate(dateStr: string): string {
  try {
    return format(new Date(dateStr), 'dd/MM/yyyy HH:mm')
  } catch {
    return dateStr
  }
}

function formatDateOnly(dateStr: string): string {
  try {
    return format(new Date(dateStr), 'dd/MM/yyyy')
  } catch {
    return dateStr
  }
}

function getStatusBadge(status: string) {
  switch (status) {
    case 'diterima':
    case 'received':
      return (
        <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-0 dark:bg-emerald-900/30 dark:text-emerald-400">
          Diterima
        </Badge>
      )
    case 'menunggu':
    case 'pending':
      return (
        <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-0 dark:bg-amber-900/30 dark:text-amber-400">
          Menunggu
        </Badge>
      )
    case 'dibatalkan':
    case 'cancelled':
      return (
        <Badge className="bg-red-100 text-red-700 hover:bg-red-100 border-0 dark:bg-red-900/30 dark:text-red-400">
          Dibatalkan
        </Badge>
      )
    default:
      return <Badge variant="secondary">{status}</Badge>
  }
}

// ── Types ───────────────────────────────────────────────────────────────────

interface LineItem {
  tempId: string
  productId: string
  productName: string
  quantity: number
  unit: string
  buyPrice: number
  subtotal: number
}

interface SupplierFormData {
  name: string
  phone: string
  email: string
  address: string
  note: string
}

const emptySupplierForm: SupplierFormData = {
  name: '',
  phone: '',
  email: '',
  address: '',
  note: '',
}

// ── Component ────────────────────────────────────────────────────────────────

export function PurchasesView() {
  const { business } = useAppStore()
  const isMobile = useIsMobile()

  // ── State: Purchases ───────────────────────────────────────────────────────
  const [purchases, setPurchases] = useState<PurchaseTransaction[]>([])
  const [purchasesLoading, setPurchasesLoading] = useState(true)
  const [purchaseSearch, setPurchaseSearch] = useState('')
  const [purchaseDateFrom, setPurchaseDateFrom] = useState('')
  const [purchaseDateTo, setPurchaseDateTo] = useState('')
  const [purchaseStatusFilter, setPurchaseStatusFilter] = useState('semua')
  const [purchasePage, setPurchasePage] = useState(1)

  // ── State: Suppliers ──────────────────────────────────────────────────────
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [suppliersLoading, setSuppliersLoading] = useState(true)

  // ── State: Detail Dialog ──────────────────────────────────────────────────
  const [detailPurchase, setDetailPurchase] = useState<PurchaseTransaction | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)

  // ── State: Cancel Dialog ──────────────────────────────────────────────────
  const [cancelPurchase, setCancelPurchase] = useState<PurchaseTransaction | null>(null)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [cancelling, setCancelling] = useState(false)

  // ── State: Supplier Form Dialog ────────────────────────────────────────────
  const [supplierFormOpen, setSupplierFormOpen] = useState(false)
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null)
  const [supplierForm, setSupplierForm] = useState<SupplierFormData>(emptySupplierForm)
  const [supplierSaving, setSupplierSaving] = useState(false)

  // ── State: Create Purchase Dialog ──────────────────────────────────────────
  const [createOpen, setCreateOpen] = useState(false)
  const [createLoading, setCreateLoading] = useState(false)
  const [createSupplierId, setCreateSupplierId] = useState('')
  const [createPaymentType, setCreatePaymentType] = useState('tunai')
  const [createPaidAmount, setCreatePaidAmount] = useState<number>(0)
  const [createDiscount, setCreateDiscount] = useState<number>(0)
  const [createNote, setCreateNote] = useState('')
  const [createDueDate, setCreateDueDate] = useState('')
  const [createIsCredit, setCreateIsCredit] = useState(false)
  const [lineItems, setLineItems] = useState<LineItem[]>([])
  const [productSearch, setProductSearch] = useState('')
  const [productResults, setProductResults] = useState<Product[]>([])
  const [productSearchOpen, setProductSearchOpen] = useState(false)
  const [productSearchLoading, setProductSearchLoading] = useState(false)
  const [createSuppliers, setCreateSuppliers] = useState<Supplier[]>([])
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  // ── Computed: Summary Stats ────────────────────────────────────────────────
  const stats = useMemo(() => {
    const now = new Date()
    const monthStart = startOfMonth(now)
    const monthEnd = endOfMonth(now)

    const monthPurchases = purchases.filter((p) => {
      const d = new Date(p.date)
      return isWithinInterval(d, { start: monthStart, end: monthEnd })
    })
    const monthTotal = monthPurchases.reduce((s, p) => s + p.total, 0)

    const todayStr = format(now, 'yyyy-MM-dd')
    const todayPurchases = purchases.filter((p) => p.date.startsWith(todayStr))
    const todayCount = todayPurchases.length
    const todayTotal = todayPurchases.reduce((s, p) => s + p.total, 0)

    const activeSuppliers = suppliers.filter((s) => s.isActive).length

    return { monthTotal, todayCount, todayTotal, activeSuppliers }
  }, [purchases, suppliers])

  // ── Computed: Create Purchase Totals ──────────────────────────────────────
  const createSubtotal = useMemo(() => lineItems.reduce((s, i) => s + i.subtotal, 0), [lineItems])
  const createTax = useMemo(() => Math.round(Math.max(0, createSubtotal - createDiscount) * 0.11), [createSubtotal, createDiscount])
  const createTotal = useMemo(() => Math.max(0, createSubtotal - createDiscount) + createTax, [createSubtotal, createDiscount, createTax])

  // ── Filtered Purchases ────────────────────────────────────────────────────
  const filteredPurchases = useMemo(() => {
    let result = [...purchases]

    if (purchaseSearch) {
      const q = purchaseSearch.toLowerCase()
      result = result.filter(
        (p) =>
          p.invoiceNo.toLowerCase().includes(q) ||
          (p.supplier?.name ?? '').toLowerCase().includes(q)
      )
    }
    if (purchaseDateFrom) {
      result = result.filter((p) => p.date >= purchaseDateFrom)
    }
    if (purchaseDateTo) {
      result = result.filter((p) => p.date <= purchaseDateTo + 'T23:59:59')
    }
    if (purchaseStatusFilter !== 'semua') {
      result = result.filter((p) => {
        if (purchaseStatusFilter === 'diterima') return p.status === 'diterima' || p.status === 'received'
        if (purchaseStatusFilter === 'menunggu') return p.status === 'menunggu' || p.status === 'pending'
        if (purchaseStatusFilter === 'dibatalkan') return p.status === 'dibatalkan' || p.status === 'cancelled'
        return true
      })
    }

    return result
  }, [purchases, purchaseSearch, purchaseDateFrom, purchaseDateTo, purchaseStatusFilter])

  const purchaseTotalPages = Math.max(1, Math.ceil(filteredPurchases.length / ITEMS_PER_PAGE))
  const paginatedPurchases = filteredPurchases.slice(
    (purchasePage - 1) * ITEMS_PER_PAGE,
    purchasePage * ITEMS_PER_PAGE
  )

  // ── Fetch Purchases ────────────────────────────────────────────────────────
  const fetchPurchases = useCallback(async () => {
    if (!business?.id) return
    setPurchasesLoading(true)
    try {
      const res = await fetch(`/api/purchase-transactions?businessId=${business.id}`)
      if (!res.ok) throw new Error('Gagal memuat data pembelian')
      const data = await res.json()
      setPurchases(Array.isArray(data) ? data : data.data ?? [])
    } catch (err) {
      console.error(err)
      toast.error('Gagal memuat data pembelian')
    } finally {
      setPurchasesLoading(false)
    }
  }, [business?.id])

  // ── Fetch Suppliers ───────────────────────────────────────────────────────
  const fetchSuppliers = useCallback(async () => {
    if (!business?.id) return
    setSuppliersLoading(true)
    try {
      const res = await fetch(`/api/suppliers?businessId=${business.id}`)
      if (!res.ok) throw new Error('Gagal memuat data supplier')
      const data = await res.json()
      const list = Array.isArray(data) ? data : data.data ?? []
      setSuppliers(list)
      setCreateSuppliers(list.filter((s: Supplier) => s.isActive))
    } catch (err) {
      console.error(err)
      toast.error('Gagal memuat data supplier')
    } finally {
      setSuppliersLoading(false)
    }
  }, [business?.id])

  useEffect(() => {
    fetchPurchases()
    fetchSuppliers()
  }, [fetchPurchases, fetchSuppliers])

  // ── Reset page when filters change ──────────────────────────────────────────
  useEffect(() => {
    setPurchasePage(1)
  }, [purchaseSearch, purchaseDateFrom, purchaseDateTo, purchaseStatusFilter])

  // ── Product Search for Create Dialog ───────────────────────────────────────
  const searchProducts = useCallback(async (query: string) => {
    if (!business?.id || !query.trim()) {
      setProductResults([])
      return
    }
    setProductSearchLoading(true)
    try {
      const res = await fetch(
        `/api/products?businessId=${business.id}&search=${encodeURIComponent(query)}`
      )
      if (!res.ok) throw new Error('Gagal mencari produk')
      const data = await res.json()
      const list = Array.isArray(data) ? data : data.data ?? []
      // Filter out products already in line items
      const existingIds = new Set(lineItems.map((li) => li.productId))
      setProductResults(list.filter((p: Product) => !existingIds.has(p.id)))
    } catch {
      setProductResults([])
    } finally {
      setProductSearchLoading(false)
    }
  }, [business?.id, lineItems])

  // ── Detail Actions ────────────────────────────────────────────────────────
  const openDetail = useCallback((purchase: PurchaseTransaction) => {
    setDetailPurchase(purchase)
    setDetailOpen(true)
  }, [])

  const closeDetail = useCallback(() => {
    setDetailOpen(false)
    setTimeout(() => setDetailPurchase(null), 200)
  }, [])

  // ── Cancel Actions ─────────────────────────────────────────────────────────
  const openCancel = useCallback((purchase: PurchaseTransaction) => {
    setCancelPurchase(purchase)
    setCancelOpen(true)
  }, [])

  const closeCancel = useCallback(() => {
    setCancelOpen(false)
    setTimeout(() => setCancelPurchase(null), 200)
  }, [])

  const handleCancel = useCallback(async () => {
    if (!cancelPurchase) return
    setCancelling(true)
    try {
      const res = await fetch(`/api/purchase-transactions/${cancelPurchase.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'dibatalkan' }),
      })
      if (!res.ok) throw new Error('Gagal membatalkan pembelian')
      toast.success('Pembelian berhasil dibatalkan')
      closeCancel()
      fetchPurchases()
    } catch (err) {
      console.error(err)
      toast.error('Gagal membatalkan pembelian')
    } finally {
      setCancelling(false)
    }
  }, [cancelPurchase, closeCancel, fetchPurchases])

  // ── Supplier Form Actions ─────────────────────────────────────────────────
  const openSupplierForm = useCallback((supplier?: Supplier) => {
    if (supplier) {
      setEditingSupplier(supplier)
      setSupplierForm({
        name: supplier.name,
        phone: supplier.phone ?? '',
        email: supplier.email ?? '',
        address: supplier.address ?? '',
        note: supplier.note ?? '',
      })
    } else {
      setEditingSupplier(null)
      setSupplierForm({ ...emptySupplierForm })
    }
    setSupplierFormOpen(true)
  }, [])

  const closeSupplierForm = useCallback(() => {
    setSupplierFormOpen(false)
    setTimeout(() => {
      setEditingSupplier(null)
      setSupplierForm({ ...emptySupplierForm })
    }, 200)
  }, [])

  const handleSupplierSubmit = useCallback(async () => {
    if (!business?.id || !supplierForm.name.trim()) {
      toast.error('Nama supplier wajib diisi')
      return
    }
    setSupplierSaving(true)
    try {
      const url = editingSupplier
        ? `/api/suppliers/${editingSupplier.id}`
        : `/api/suppliers`
      const method = editingSupplier ? 'PUT' : 'POST'
      const body = editingSupplier
        ? { ...supplierForm, businessId: business.id }
        : { ...supplierForm, businessId: business.id }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) throw new Error('Gagal menyimpan supplier')
      toast.success(editingSupplier ? 'Supplier berhasil diperbarui' : 'Supplier berhasil ditambahkan')
      closeSupplierForm()
      fetchSuppliers()
    } catch (err) {
      console.error(err)
      toast.error('Gagal menyimpan supplier')
    } finally {
      setSupplierSaving(false)
    }
  }, [business?.id, editingSupplier, supplierForm, closeSupplierForm, fetchSuppliers])

  const handleToggleSupplier = useCallback(
    async (supplier: Supplier) => {
      try {
        const res = await fetch(`/api/suppliers/${supplier.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ isActive: !supplier.isActive, businessId: business?.id }),
        })
        if (!res.ok) throw new Error('Gagal mengubah status supplier')
        toast.success(`Supplier ${supplier.isActive ? 'dinonaktifkan' : 'diaktifkan'}`)
        fetchSuppliers()
      } catch (err) {
        console.error(err)
        toast.error('Gagal mengubah status supplier')
      }
    },
    [business?.id, fetchSuppliers]
  )

  // ── Create Purchase Actions ────────────────────────────────────────────────
  const openCreate = useCallback(() => {
    setCreateOpen(true)
    setCreateSupplierId('')
    setCreatePaymentType('tunai')
    setCreatePaidAmount(0)
    setCreateDiscount(0)
    setCreateNote('')
    setCreateDueDate('')
    setCreateIsCredit(false)
    setLineItems([])
    setProductSearch('')
    setProductResults([])
    setProductSearchOpen(false)
  }, [])

  const closeCreate = useCallback(() => {
    setCreateOpen(false)
  }, [])

  const addLineItem = useCallback(
    (product: Product) => {
      setLineItems((prev) => {
        if (prev.find((li) => li.productId === product.id)) return prev
        return [
          ...prev,
          {
            tempId: crypto.randomUUID(),
            productId: product.id,
            productName: product.name,
            quantity: 1,
            unit: product.unit,
            buyPrice: product.buyPrice,
            subtotal: product.buyPrice * 1,
          },
        ]
      })
      setProductSearch('')
      setProductResults([])
      setProductSearchOpen(false)
    },
    []
  )

  const updateLineItemQty = useCallback((tempId: string, qty: number) => {
    setLineItems((prev) =>
      prev.map((li) => {
        if (li.tempId === tempId) {
          const clampedQty = Math.max(1, qty)
          return { ...li, quantity: clampedQty, subtotal: li.buyPrice * clampedQty }
        }
        return li
      })
    )
  }, [])

  const updateLineItemPrice = useCallback((tempId: string, price: number) => {
    setLineItems((prev) =>
      prev.map((li) => {
        if (li.tempId === tempId) {
          const clampedPrice = Math.max(0, price)
          return { ...li, buyPrice: clampedPrice, subtotal: clampedPrice * li.quantity }
        }
        return li
      })
    )
  }, [])

  const removeLineItem = useCallback((tempId: string) => {
    setLineItems((prev) => prev.filter((li) => li.tempId !== tempId))
  }, [])

  const handleProductSearchInput = useCallback(
    (value: string) => {
      setProductSearch(value)
      setProductSearchOpen(true)
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current)
      if (value.trim()) {
        searchTimeoutRef.current = setTimeout(() => searchProducts(value), 300)
      } else {
        setProductResults([])
      }
    },
    [searchProducts]
  )

  const handleCreateSubmit = useCallback(async () => {
    if (!business?.id) return
    if (lineItems.length === 0) {
      toast.error('Tambahkan minimal 1 produk')
      return
    }

    setCreateLoading(true)
    try {
      const items = lineItems.map((li) => ({
        productId: li.productId,
        productName: li.productName,
        quantity: li.quantity,
        unit: li.unit,
        buyPrice: li.buyPrice,
        subtotal: li.subtotal,
      }))

      const res = await fetch('/api/purchase-transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId: business.id,
          supplierId: createSupplierId || null,
          paymentType: createPaymentType,
          paidAmount: createIsCredit ? 0 : (createPaidAmount || createTotal),
          discount: createDiscount,
          tax: createTax,
          subtotal: createSubtotal,
          total: createTotal,
          note: createNote || null,
          dueDate: createDueDate || null,
          isCredit: createIsCredit || undefined,
          items,
        }),
      })

      if (!res.ok) throw new Error('Gagal membuat pembelian')
      toast.success('Pembelian berhasil dibuat')
      closeCreate()
      fetchPurchases()
    } catch (err) {
      console.error(err)
      toast.error('Gagal membuat pembelian')
    } finally {
      setCreateLoading(false)
    }
  }, [
    business?.id,
    lineItems,
    createSupplierId,
    createPaymentType,
    createPaidAmount,
    createDiscount,
    createTax,
    createSubtotal,
    createTotal,
    createNote,
    createDueDate,
    createIsCredit,
    closeCreate,
    fetchPurchases,
  ])

  // ── Detail Content (shared between Dialog & Drawer) ───────────────────────
  const detailContent = useMemo(() => {
    if (!detailPurchase) return null
    const p = detailPurchase
    return (
      <div className="space-y-4">
        {/* Header info */}
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <span className="text-muted-foreground">No. Invoice</span>
            <p className="font-semibold">{p.invoiceNo}</p>
          </div>
          <div>
            <span className="text-muted-foreground">Tanggal</span>
            <p className="font-semibold">{formatDate(p.date)}</p>
          </div>
          <div>
            <span className="text-muted-foreground">Supplier</span>
            <p className="font-semibold">{p.supplier?.name ?? '-'}</p>
          </div>
          <div>
            <span className="text-muted-foreground">Status</span>
            <div className="mt-0.5">{getStatusBadge(p.status)}</div>
          </div>
          {p.paymentMethodName && (
            <div className="col-span-2">
              <span className="text-muted-foreground">Metode Pembayaran</span>
              <p className="font-semibold">{p.paymentMethodName}</p>
            </div>
          )}
          {p.dueDate && (
            <div>
              <span className="text-muted-foreground">Jatuh Tempo</span>
              <p className="font-semibold">{formatDateOnly(p.dueDate)}</p>
            </div>
          )}
          {p.note && (
            <div className="col-span-2">
              <span className="text-muted-foreground">Catatan</span>
              <p className="mt-0.5">{p.note}</p>
            </div>
          )}
        </div>

        <Separator />

        {/* Items Table */}
        <div>
          <h4 className="mb-2 text-sm font-semibold">Daftar Produk</h4>
          <div className="max-h-64 overflow-y-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-8 text-center">No</TableHead>
                  <TableHead>Produk</TableHead>
                  <TableHead className="text-center">Qty</TableHead>
                  <TableHead className="text-right">Harga</TableHead>
                  <TableHead className="text-right">Subtotal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {p.items.map((item: PurchaseTransactionItem, idx: number) => (
                  <TableRow key={item.id}>
                    <TableCell className="text-center">{idx + 1}</TableCell>
                    <TableCell className="font-medium">{item.productName}</TableCell>
                    <TableCell className="text-center">
                      {item.quantity} {item.unit}
                    </TableCell>
                    <TableCell className="text-right">{formatRp(item.buyPrice)}</TableCell>
                    <TableCell className="text-right font-medium">
                      {formatRp(item.subtotal)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>

        <Separator />

        {/* Totals */}
        <div className="space-y-1 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Subtotal</span>
            <span>{formatRp(p.subtotal)}</span>
          </div>
          {p.discount > 0 && (
            <div className="flex justify-between text-red-600">
              <span>Diskon</span>
              <span>-{formatRp(p.discount)}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-muted-foreground">PPN 11%</span>
            <span>{formatRp(p.tax)}</span>
          </div>
          <Separator />
          <div className="flex justify-between text-base font-bold">
            <span>Total</span>
            <span>{formatRp(p.total)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Dibayar</span>
            <span>{formatRp(p.paidAmount)}</span>
          </div>
        </div>
      </div>
    )
  }, [detailPurchase])

  // ── Create Form Content (shared) ──────────────────────────────────────────
  const createFormContent = useMemo(() => (
    <div className="space-y-4">
      {/* Supplier select */}
      <div className="space-y-1.5">
        <Label>Supplier</Label>
        <Select value={createSupplierId} onValueChange={setCreateSupplierId}>
          <SelectTrigger>
            <SelectValue placeholder="Pilih supplier (opsional)" />
          </SelectTrigger>
          <SelectContent>
            {createSuppliers.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Separator />

      {/* Product Search */}
      <div className="space-y-1.5">
        <Label>Cari & Tambah Produk</Label>
        <div className="relative">
          <Search className="text-muted-foreground absolute top-2.5 left-2.5 size-4" />
          <Input
            placeholder="Cari nama produk..."
            className="pl-9"
            value={productSearch}
            onChange={(e) => handleProductSearchInput(e.target.value)}
            onFocus={() => {
              if (productSearch.trim()) setProductSearchOpen(true)
            }}
          />
          {productSearchOpen && (productResults.length > 0 || productSearchLoading) && (
            <div className="border bg-popover absolute top-full z-50 mt-1 w-full rounded-md shadow-md">
              <ScrollArea className="max-h-48">
                {productSearchLoading ? (
                  <div className="flex items-center justify-center gap-2 p-3 text-sm text-muted-foreground">
                    <Loader2 className="size-4 animate-spin" />
                    Mencari...
                  </div>
                ) : productResults.length > 0 ? (
                  productResults.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className="hover:bg-accent flex w-full items-center justify-between px-3 py-2 text-sm text-left transition-colors"
                      onClick={() => addLineItem(p)}
                    >
                      <span className="font-medium">{p.name}</span>
                      <span className="text-muted-foreground text-xs">
                        Stok: {p.stock} {p.unit} | {formatRp(p.buyPrice)}
                      </span>
                    </button>
                  ))
                ) : (
                  <div className="p-3 text-sm text-muted-foreground">
                    Produk tidak ditemukan
                  </div>
                )}
              </ScrollArea>
            </div>
          )}
        </div>
      </div>

      {/* Line Items */}
      {lineItems.length > 0 && (
        <div className="space-y-2">
          <Label>Daftar Produk</Label>
          <div className="max-h-56 overflow-y-auto rounded-md border">
            <div className="divide-y">
              {lineItems.map((li) => (
                <div key={li.tempId} className="p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{li.productName}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7 text-red-500 hover:text-red-700 hover:bg-red-50"
                      onClick={() => removeLineItem(li.tempId)}
                    >
                      <X className="size-4" />
                    </Button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <Label className="text-xs text-muted-foreground">Qty</Label>
                      <Input
                        type="number"
                        min={1}
                        value={li.quantity}
                        onChange={(e) => updateLineItemQty(li.tempId, parseInt(e.target.value) || 1)}
                        className="h-8 text-sm"
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Harga Beli</Label>
                      <Input
                        type="number"
                        min={0}
                        value={li.buyPrice}
                        onChange={(e) => updateLineItemPrice(li.tempId, parseInt(e.target.value) || 0)}
                        className="h-8 text-sm"
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Subtotal</Label>
                      <div className="flex h-8 items-center rounded-md border bg-muted/50 px-2 text-sm font-medium">
                        {formatRp(li.subtotal)}
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">Satuan: {li.unit}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <Separator />

      {/* Totals */}
      <div className="space-y-1 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Subtotal</span>
          <span>{formatRp(createSubtotal)}</span>
        </div>
        <div className="grid grid-cols-2 gap-2 items-center">
          <span className="text-muted-foreground">Diskon</span>
          <Input
            type="number"
            min={0}
            value={createDiscount}
            onChange={(e) => setCreateDiscount(parseInt(e.target.value) || 0)}
            className="h-8 text-sm"
          />
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">PPN 11%</span>
          <span>{formatRp(createTax)}</span>
        </div>
        <Separator />
        <div className="flex justify-between text-base font-bold">
          <span>Total</span>
          <span>{formatRp(createTotal)}</span>
        </div>
      </div>

      <Separator />

      {/* Hutang Checkbox */}
      <div className="flex items-center gap-2 py-1">
        <Checkbox
          id="is-credit-po"
          checked={createIsCredit}
          onCheckedChange={(checked) => {
            setCreateIsCredit(checked === true)
            if (checked) {
              setCreatePaymentType('tunai')
              setCreatePaidAmount(0)
            }
          }}
          className="data-[state=checked]:bg-amber-500 data-[state=checked]:border-amber-500"
        />
        <Label htmlFor="is-credit-po" className="text-sm font-medium text-amber-700 cursor-pointer select-none flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-full bg-amber-400" />
          Hutang (Payable)
        </Label>
        {createIsCredit && (
          <Badge className="bg-amber-100 text-amber-800 border-0 text-[10px]">BELUM BAYAR</Badge>
        )}
      </div>

      {/* Payment */}
      <div className="space-y-2">
        <Label>Metode Pembayaran</Label>
        <Select value={createPaymentType} onValueChange={setCreatePaymentType} disabled={createIsCredit}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="tunai">Tunai</SelectItem>
            <SelectItem value="transfer">Transfer</SelectItem>
            <SelectItem value="e-wallet">E-Wallet</SelectItem>
            <SelectItem value="qris">QRIS</SelectItem>
          </SelectContent>
        </Select>

        {!createIsCredit && (
          <div className="space-y-1.5">
            <Label>Jumlah Dibayar</Label>
            <Input
              type="number"
              min={0}
              value={createPaidAmount}
              onChange={(e) => setCreatePaidAmount(parseInt(e.target.value) || 0)}
              placeholder="0"
            />
          </div>
        )}
      </div>

      {/* Due Date */}
      <div className="space-y-1.5">
        <Label>Jatuh Tempo <span className="text-muted-foreground">(opsional)</span></Label>
        <Input
          type="date"
          value={createDueDate}
          onChange={(e) => setCreateDueDate(e.target.value)}
        />
      </div>

      {/* Note */}
      <div className="space-y-1.5">
        <Label>Catatan <span className="text-muted-foreground">(opsional)</span></Label>
        <Textarea
          value={createNote}
          onChange={(e) => setCreateNote(e.target.value)}
          placeholder="Catatan tambahan..."
          rows={2}
        />
      </div>
    </div>
  ), [
    createSupplierId, createSuppliers, productSearch, productSearchOpen,
    productResults, productSearchLoading, lineItems, createSubtotal,
    createDiscount, createTax, createTotal, createPaymentType,
    createPaidAmount, createDueDate, createNote,
    handleProductSearchInput, addLineItem, removeLineItem,
    updateLineItemQty, updateLineItemPrice,
  ])

  // ── Supplier Form Content (shared) ───────────────────────────────────────
  const supplierFormContent = useMemo(() => (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label>Nama Supplier <span className="text-red-500">*</span></Label>
        <Input
          placeholder="Nama supplier"
          value={supplierForm.name}
          onChange={(e) => setSupplierForm({ ...supplierForm, name: e.target.value })}
        />
      </div>
      <div className="space-y-1.5">
        <Label>Telepon</Label>
        <Input
          placeholder="Nomor telepon"
          value={supplierForm.phone}
          onChange={(e) => setSupplierForm({ ...supplierForm, phone: e.target.value })}
        />
      </div>
      <div className="space-y-1.5">
        <Label>Email</Label>
        <Input
          type="email"
          placeholder="Email supplier"
          value={supplierForm.email}
          onChange={(e) => setSupplierForm({ ...supplierForm, email: e.target.value })}
        />
      </div>
      <div className="space-y-1.5">
        <Label>Alamat</Label>
        <Textarea
          placeholder="Alamat supplier"
          value={supplierForm.address}
          onChange={(e) => setSupplierForm({ ...supplierForm, address: e.target.value })}
          rows={2}
        />
      </div>
      <div className="space-y-1.5">
        <Label>Catatan</Label>
        <Textarea
          placeholder="Catatan tambahan"
          value={supplierForm.note}
          onChange={(e) => setSupplierForm({ ...supplierForm, note: e.target.value })}
          rows={2}
        />
      </div>
    </div>
  ), [supplierForm])

  // ── Pagination Component ──────────────────────────────────────────────────
  const paginationEl = useMemo(
    () => (
      <div className="flex items-center justify-between">
        <p className="text-muted-foreground text-sm">
          Menampilkan {(purchasePage - 1) * ITEMS_PER_PAGE + 1}
          {' - '}
          {Math.min(purchasePage * ITEMS_PER_PAGE, filteredPurchases.length)} dari{' '}
          {filteredPurchases.length} data
        </p>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon"
            className="size-8"
            disabled={purchasePage <= 1}
            onClick={() => setPurchasePage(1)}
          >
            <ChevronsLeft className="size-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="size-8"
            disabled={purchasePage <= 1}
            onClick={() => setPurchasePage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <span className="text-sm font-medium tabular-nums px-2">
            {purchasePage} / {purchaseTotalPages}
          </span>
          <Button
            variant="outline"
            size="icon"
            className="size-8"
            disabled={purchasePage >= purchaseTotalPages}
            onClick={() => setPurchasePage((p) => Math.min(purchaseTotalPages, p + 1))}
          >
            <ChevronRight className="size-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="size-8"
            disabled={purchasePage >= purchaseTotalPages}
            onClick={() => setPurchasePage(purchaseTotalPages)}
          >
            <ChevronsRight className="size-4" />
          </Button>
        </div>
      </div>
    ),
    [purchasePage, purchaseTotalPages, filteredPurchases.length]
  )

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      {/* ── Summary Stats ──────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Pembelian Bulan Ini</CardTitle>
            <div className="bg-blue-100 rounded-lg p-2 dark:bg-blue-900/30">
              <ShoppingBag className="size-5 text-blue-600 dark:text-blue-400" />
            </div>
          </CardHeader>
          <CardContent>
            {purchasesLoading ? (
              <Skeleton className="h-7 w-36" />
            ) : (
              <p className="text-2xl font-bold">{formatRp(stats.monthTotal)}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pembelian Hari Ini</CardTitle>
            <div className="bg-emerald-100 rounded-lg p-2 dark:bg-emerald-900/30">
              <Truck className="size-5 text-emerald-600 dark:text-emerald-400" />
            </div>
          </CardHeader>
          <CardContent>
            {purchasesLoading ? (
              <Skeleton className="h-7 w-36" />
            ) : (
              <div className="space-y-0.5">
                <p className="text-2xl font-bold">{formatRp(stats.todayTotal)}</p>
                <p className="text-muted-foreground text-xs">{stats.todayCount} transaksi</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Supplier Aktif</CardTitle>
            <div className="bg-purple-100 rounded-lg p-2 dark:bg-purple-900/30">
              <Users className="size-5 text-purple-600 dark:text-purple-400" />
            </div>
          </CardHeader>
          <CardContent>
            {suppliersLoading ? (
              <Skeleton className="h-7 w-16" />
            ) : (
              <p className="text-2xl font-bold">{stats.activeSuppliers}</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Tabs ────────────────────────────────────────────────────────────── */}
      <Tabs defaultValue="riwayat" className="w-full">
        <TabsList>
          <TabsTrigger value="riwayat">
            <Receipt className="mr-1.5 size-4" />
            Riwayat Pembelian
          </TabsTrigger>
          <TabsTrigger value="supplier">
            <Users className="mr-1.5 size-4" />
            Data Supplier
          </TabsTrigger>
        </TabsList>

        {/* ═══════════════════════════════════════════════════════════════════════ */}
        {/* TAB 1: Riwayat Pembelian                                             */}
        {/* ═══════════════════════════════════════════════════════════════════════ */}
        <TabsContent value="riwayat" className="space-y-4">
          {/* Filters */}
          <Card>
            <CardContent className="p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:flex-wrap">
                <div className="flex-1 min-w-[200px]">
                  <Label className="text-xs text-muted-foreground mb-1 block">Cari</Label>
                  <div className="relative">
                    <Search className="text-muted-foreground absolute top-2.5 left-2.5 size-4" />
                    <Input
                      placeholder="Invoice / nama supplier..."
                      className="pl-9"
                      value={purchaseSearch}
                      onChange={(e) => setPurchaseSearch(e.target.value)}
                    />
                  </div>
                </div>
                <div className="w-full sm:w-auto">
                  <Label className="text-xs text-muted-foreground mb-1 block">Dari Tanggal</Label>
                  <Input
                    type="date"
                    value={purchaseDateFrom}
                    onChange={(e) => setPurchaseDateFrom(e.target.value)}
                  />
                </div>
                <div className="w-full sm:w-auto">
                  <Label className="text-xs text-muted-foreground mb-1 block">Sampai Tanggal</Label>
                  <Input
                    type="date"
                    value={purchaseDateTo}
                    onChange={(e) => setPurchaseDateTo(e.target.value)}
                  />
                </div>
                <div className="w-full sm:w-[160px]">
                  <Label className="text-xs text-muted-foreground mb-1 block">Status</Label>
                  <Select value={purchaseStatusFilter} onValueChange={setPurchaseStatusFilter}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="semua">Semua</SelectItem>
                      <SelectItem value="diterima">Diterima</SelectItem>
                      <SelectItem value="menunggu">Menunggu</SelectItem>
                      <SelectItem value="dibatalkan">Dibatalkan</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="sm:ml-auto">
                  <Button className="bg-emerald-600 hover:bg-emerald-700 text-white w-full sm:w-auto" onClick={openCreate}>
                    <Plus className="mr-1.5 size-4" />
                    Buat Pembelian
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Table */}
          <Card>
            <CardContent className="p-0">
              {purchasesLoading ? (
                <div className="space-y-3 p-6">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : filteredPurchases.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <PackageSearch className="text-muted-foreground mb-3 size-12" />
                  <p className="font-medium">Belum ada data pembelian</p>
                  <p className="text-muted-foreground text-sm">
                    {purchaseSearch || purchaseDateFrom || purchaseDateTo || purchaseStatusFilter !== 'semua'
                      ? 'Coba ubah filter pencarian Anda'
                      : 'Klik "Buat Pembelian" untuk memulai'}
                  </p>
                </div>
              ) : (
                <>
                  {/* Desktop Table */}
                  {!isMobile && (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-12 text-center">No</TableHead>
                          <TableHead>Invoice No</TableHead>
                          <TableHead>Tanggal</TableHead>
                          <TableHead>Supplier</TableHead>
                          <TableHead className="text-right">Total</TableHead>
                          <TableHead className="text-center">Status</TableHead>
                          <TableHead className="w-24 text-center">Aksi</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {paginatedPurchases.map((p, idx) => (
                          <TableRow key={p.id}>
                            <TableCell className="text-center">
                              {(purchasePage - 1) * ITEMS_PER_PAGE + idx + 1}
                            </TableCell>
                            <TableCell className="font-medium">{p.invoiceNo}</TableCell>
                            <TableCell className="text-sm">{formatDate(p.date)}</TableCell>
                            <TableCell>{p.supplier?.name ?? '-'}</TableCell>
                            <TableCell className="text-right font-medium">{formatRp(p.total)}</TableCell>
                            <TableCell className="text-center">
                              {p.isCredit && (
                                <Badge className="bg-amber-100 text-amber-700 border-0 text-[10px] mr-1">Hutang</Badge>
                              )}
                              {getStatusBadge(p.status)}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center justify-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="size-8"
                                  title="Lihat Detail"
                                  onClick={() => openDetail(p)}
                                >
                                  <Eye className="size-4" />
                                </Button>
                                {(p.status === 'diterima' || p.status === 'received') && (
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="size-8 text-red-500 hover:text-red-700 hover:bg-red-50"
                                    title="Batalkan"
                                    onClick={() => openCancel(p)}
                                  >
                                    <XCircle className="size-4" />
                                  </Button>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}

                  {/* Mobile Cards */}
                  {isMobile && (
                    <div className="divide-y p-4 space-y-3">
                      {paginatedPurchases.map((p, idx) => (
                        <div key={p.id} className="space-y-2 rounded-lg border p-3">
                          <div className="flex items-start justify-between">
                            <div>
                              <div className="flex items-center gap-1.5">
                                <p className="font-medium text-sm">{p.invoiceNo}</p>
                                {p.isCredit && (
                                  <Badge className="bg-amber-100 text-amber-700 border-0 text-[10px]">Hutang</Badge>
                                )}
                              </div>
                              <p className="text-muted-foreground text-xs">{formatDate(p.date)}</p>
                            </div>
                            {getStatusBadge(p.status)}
                          </div>
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">{p.supplier?.name ?? '-'}</span>
                            <span className="font-semibold">{formatRp(p.total)}</span>
                          </div>
                          <div className="flex justify-end gap-1 pt-1">
                            <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => openDetail(p)}>
                              <Eye className="mr-1 size-3" /> Detail
                            </Button>
                            {(p.status === 'diterima' || p.status === 'received') && (
                              <Button variant="outline" size="sm" className="h-7 text-xs text-red-600 border-red-200 hover:bg-red-50" onClick={() => openCancel(p)}>
                                <XCircle className="mr-1 size-3" /> Batalkan
                              </Button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Pagination */}
                  <div className="p-4 border-t">
                    {paginationEl}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ═══════════════════════════════════════════════════════════════════════ */}
        {/* TAB 2: Data Supplier                                                 */}
        {/* ═══════════════════════════════════════════════════════════════════════ */}
        <TabsContent value="supplier" className="space-y-4">
          <div className="flex items-center justify-end">
            <Button className="bg-emerald-600 hover:bg-emerald-700 text-white" onClick={() => openSupplierForm()}>
              <Plus className="mr-1.5 size-4" />
              Tambah Supplier
            </Button>
          </div>

          <Card>
            <CardContent className="p-0">
              {suppliersLoading ? (
                <div className="space-y-3 p-6">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : suppliers.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <UserCheck className="text-muted-foreground mb-3 size-12" />
                  <p className="font-medium">Belum ada data supplier</p>
                  <p className="text-muted-foreground text-sm">
                    Klik &quot;Tambah Supplier&quot; untuk menambah supplier baru
                  </p>
                </div>
              ) : (
                <>
                  {/* Desktop Table */}
                  {!isMobile && (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-12 text-center">No</TableHead>
                          <TableHead>Nama</TableHead>
                          <TableHead>Telepon</TableHead>
                          <TableHead>Email</TableHead>
                          <TableHead className="text-center">Total Transaksi</TableHead>
                          <TableHead className="text-center">Status</TableHead>
                          <TableHead className="w-24 text-center">Aksi</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {suppliers.map((s, idx) => (
                          <TableRow key={s.id} className={!s.isActive ? 'opacity-50' : ''}>
                            <TableCell className="text-center">{idx + 1}</TableCell>
                            <TableCell className="font-medium">{s.name}</TableCell>
                            <TableCell>{s.phone ?? '-'}</TableCell>
                            <TableCell>{s.email ?? '-'}</TableCell>
                            <TableCell className="text-center">
                              {s._count?.purchaseTransactions ?? 0}
                            </TableCell>
                            <TableCell className="text-center">
                              {s.isActive ? (
                                <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-0 dark:bg-emerald-900/30 dark:text-emerald-400">
                                  Aktif
                                </Badge>
                              ) : (
                                <Badge className="bg-gray-100 text-gray-600 hover:bg-gray-100 border-0 dark:bg-gray-800/30 dark:text-gray-400">
                                  Tidak Aktif
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center justify-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="size-8"
                                  title="Edit"
                                  onClick={() => openSupplierForm(s)}
                                >
                                  <Pencil className="size-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className={`size-8 ${s.isActive ? 'text-amber-500 hover:text-amber-700 hover:bg-amber-50' : 'text-emerald-500 hover:text-emerald-700 hover:bg-emerald-50'}`}
                                  title={s.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                                  onClick={() => handleToggleSupplier(s)}
                                >
                                  {s.isActive ? <Ban className="size-4" /> : <UserCheck className="size-4" />}
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}

                  {/* Mobile Cards */}
                  {isMobile && (
                    <div className="divide-y p-4 space-y-3">
                      {suppliers.map((s, idx) => (
                        <div key={s.id} className={`space-y-2 rounded-lg border p-3 ${!s.isActive ? 'opacity-50' : ''}`}>
                          <div className="flex items-start justify-between">
                            <div>
                              <p className="font-medium text-sm">
                                {idx + 1}. {s.name}
                              </p>
                              {s.phone && <p className="text-muted-foreground text-xs">{s.phone}</p>}
                              {s.email && <p className="text-muted-foreground text-xs">{s.email}</p>}
                            </div>
                            {s.isActive ? (
                              <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-0 dark:bg-emerald-900/30 dark:text-emerald-400 text-xs">
                                Aktif
                              </Badge>
                            ) : (
                              <Badge className="bg-gray-100 text-gray-600 hover:bg-gray-100 border-0 dark:bg-gray-800/30 dark:text-gray-400 text-xs">
                                Tidak Aktif
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>Transaksi: {s._count?.purchaseTransactions ?? 0}</span>
                            <div className="flex gap-1">
                              <Button variant="outline" size="sm" className="h-6 text-xs px-2" onClick={() => openSupplierForm(s)}>
                                <Pencil className="mr-1 size-3" /> Edit
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                className={`h-6 text-xs px-2 ${s.isActive ? 'text-amber-600 border-amber-200 hover:bg-amber-50' : 'text-emerald-600 border-emerald-200 hover:bg-emerald-50'}`}
                                onClick={() => handleToggleSupplier(s)}
                              >
                                {s.isActive ? 'Nonaktif' : 'Aktifkan'}
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* DETAIL DIALOG (Desktop)                                                */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {!isMobile && (
        <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
          <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Detail Pembelian</DialogTitle>
              <DialogDescription>Detail transaksi pembelian</DialogDescription>
            </DialogHeader>
            {detailContent}
            <DialogFooter>
              <Button variant="outline" onClick={closeDetail}>
                Tutup
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* DETAIL DRAWER (Mobile) */}
      {isMobile && (
        <Drawer open={detailOpen} onOpenChange={setDetailOpen}>
          <DrawerContent className="max-h-[90vh]">
            <DrawerHeader>
              <DrawerTitle>Detail Pembelian</DrawerTitle>
              <DrawerDescription>Detail transaksi pembelian</DrawerDescription>
            </DrawerHeader>
            <ScrollArea className="flex-1 overflow-y-auto px-4 pb-2">
              {detailContent}
            </ScrollArea>
            <DrawerFooter>
              <Button variant="outline" onClick={closeDetail} className="w-full">
                Tutup
              </Button>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* CANCEL ALERT DIALOG                                                    */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      <AlertDialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Batalkan Pembelian?</AlertDialogTitle>
            <AlertDialogDescription>
              Anda yakin ingin membatalkan pembelian{' '}
              <span className="font-semibold">{cancelPurchase?.invoiceNo}</span>? 
              Tindakan ini tidak dapat diubah dan stok yang ditambahkan akan dikembalikan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={cancelling} onClick={closeCancel}>
              Batal
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCancel}
              disabled={cancelling}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {cancelling && <Loader2 className="mr-2 size-4 animate-spin" />}
              Ya, Batalkan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* SUPPLIER FORM DIALOG (Desktop)                                         */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {!isMobile && (
        <Dialog open={supplierFormOpen} onOpenChange={setSupplierFormOpen}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>
                {editingSupplier ? 'Edit Supplier' : 'Tambah Supplier'}
              </DialogTitle>
              <DialogDescription>
                {editingSupplier
                  ? 'Perbarui informasi supplier'
                  : 'Masukkan informasi supplier baru'}
              </DialogDescription>
            </DialogHeader>
            {supplierFormContent}
            <DialogFooter>
              <Button variant="outline" onClick={closeSupplierForm} disabled={supplierSaving}>
                Batal
              </Button>
              <Button
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
                onClick={handleSupplierSubmit}
                disabled={supplierSaving}
              >
                {supplierSaving && <Loader2 className="mr-2 size-4 animate-spin" />}
                {editingSupplier ? 'Simpan Perubahan' : 'Tambah Supplier'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* SUPPLIER FORM DRAWER (Mobile) */}
      {isMobile && (
        <Drawer open={supplierFormOpen} onOpenChange={setSupplierFormOpen}>
          <DrawerContent className="max-h-[90vh]">
            <DrawerHeader>
              <DrawerTitle>
                {editingSupplier ? 'Edit Supplier' : 'Tambah Supplier'}
              </DrawerTitle>
              <DrawerDescription>
                {editingSupplier
                  ? 'Perbarui informasi supplier'
                  : 'Masukkan informasi supplier baru'}
              </DrawerDescription>
            </DrawerHeader>
            <ScrollArea className="flex-1 overflow-y-auto px-4 pb-2">
              {supplierFormContent}
            </ScrollArea>
            <DrawerFooter>
              <div className="flex gap-2 w-full">
                <Button variant="outline" className="flex-1" onClick={closeSupplierForm} disabled={supplierSaving}>
                  Batal
                </Button>
                <Button
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                  onClick={handleSupplierSubmit}
                  disabled={supplierSaving}
                >
                  {supplierSaving && <Loader2 className="mr-2 size-4 animate-spin" />}
                  {editingSupplier ? 'Simpan' : 'Tambah'}
                </Button>
              </div>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* CREATE PURCHASE DIALOG (Desktop)                                       */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {!isMobile && (
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogContent className="sm:max-w-3xl max-h-[90vh]">
            <DialogHeader>
              <DialogTitle>Buat Pembelian Baru</DialogTitle>
              <DialogDescription>
                Tambahkan produk dan informasi pembelian
              </DialogDescription>
            </DialogHeader>
            <ScrollArea className="max-h-[65vh] pr-3">
              {createFormContent}
            </ScrollArea>
            <DialogFooter>
              <Button variant="outline" onClick={closeCreate} disabled={createLoading}>
                Batal
              </Button>
              <Button
                className={createIsCredit ? 'bg-amber-500 hover:bg-amber-600 text-white' : 'bg-emerald-600 hover:bg-emerald-700 text-white'}
                onClick={handleCreateSubmit}
                disabled={createLoading || lineItems.length === 0}
              >
                {createLoading && <Loader2 className="mr-2 size-4 animate-spin" />}
                {createIsCredit && (
                  <span className="bg-amber-700/30 text-amber-100 px-2 py-0.5 rounded text-xs font-medium mr-1">HUTANG</span>
                )}
                Buat Pembelian
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* CREATE PURCHASE DRAWER (Mobile) */}
      {isMobile && (
        <Drawer open={createOpen} onOpenChange={setCreateOpen}>
          <DrawerContent className="max-h-[95vh]">
            <DrawerHeader>
              <DrawerTitle>Buat Pembelian Baru</DrawerTitle>
              <DrawerDescription>
                Tambahkan produk dan informasi pembelian
              </DrawerDescription>
            </DrawerHeader>
            <ScrollArea className="flex-1 overflow-y-auto px-4 pb-2">
              {createFormContent}
            </ScrollArea>
            <DrawerFooter>
              <div className="flex gap-2 w-full">
                <Button variant="outline" className="flex-1" onClick={closeCreate} disabled={createLoading}>
                  Batal
                </Button>
                <Button
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                  onClick={handleCreateSubmit}
                  disabled={createLoading || lineItems.length === 0}
                >
                  {createLoading && <Loader2 className="mr-2 size-4 animate-spin" />}
                  Simpan
                </Button>
              </div>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      )}
    </div>
  )
}
