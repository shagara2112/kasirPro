'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { format } from 'date-fns'
import { id as idLocale } from 'date-fns/locale'
import { toast } from 'sonner'
import {
  Search,
  Plus,
  Package,
  AlertTriangle,
  PackageX,
  PackageCheck,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Loader2,
  X,
  SlidersHorizontal,
  ArrowDown,
  ArrowUp,
  RefreshCw,
  RotateCcw,
  ArrowLeftRight,
  CalendarClock,
} from 'lucide-react'

import { useAppStore } from '@/store/app-store'
import type { Product, Category } from '@/lib/types'
import { useIsMobile } from '@/hooks/use-mobile'

import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Separator } from '@/components/ui/separator'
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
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

function formatDate(dateStr: string): string {
  return format(new Date(dateStr), 'd MMM yyyy, HH:mm', { locale: idLocale })
}

type AdjustmentType = 'in' | 'out' | 'adjustment'
type SortField = 'name' | 'sku' | 'category' | 'stock' | 'updatedAt'
type SortDir = 'asc' | 'desc'

interface AdjustmentItem {
  productId: string
  productName: string
  quantity: number
  note: string
}

// ── Skeleton Components ────────────────────────────────────────────────────────

function StatsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {Array.from({ length: 2 }).map((_, i) => (
        <Card key={i}>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3 w-32" />
                <Skeleton className="h-5 w-20" />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

function TableSkeleton() {
  return (
    <Card>
      <CardContent className="p-0">
        <div className="space-y-0">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 border-b px-4 py-3">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-4 flex-1" />
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-20" />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

// ── Stock Status Badge ─────────────────────────────────────────────────────────

function StockStatusBadge({ stock, minStock }: { stock: number; minStock: number }) {
  if (stock <= 0) {
    return (
      <Badge className="bg-red-100 text-red-700 hover:bg-red-100 border-0 dark:bg-red-900/30 dark:text-red-400">
        <PackageX className="mr-1 h-3 w-3" />
        Habis
      </Badge>
    )
  }
  if (stock <= minStock) {
    return (
      <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-0 dark:bg-amber-900/30 dark:text-amber-400">
        <AlertTriangle className="mr-1 h-3 w-3" />
        Rendah
      </Badge>
    )
  }
  return (
    <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-0 dark:bg-emerald-900/30 dark:text-emerald-400">
      <PackageCheck className="mr-1 h-3 w-3" />
      Cukup
    </Badge>
  )
}

// ── Stock Adjustment Dialog ───────────────────────────────────────────────────

function StockAdjustmentDialog({
  open,
  onOpenChange,
  products,
  categories,
  onSubmit,
  submitting,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  products: Product[]
  categories: Category[]
  onSubmit: (data: { type: AdjustmentType; note: string; items: AdjustmentItem[] }) => void
  submitting: boolean
}) {
  const [prevOpen, setPrevOpen] = useState(false)
  const [type, setType] = useState<AdjustmentType>('in')
  const [note, setNote] = useState('')
  const [adjItems, setAdjItems] = useState<AdjustmentItem[]>([
    { productId: '', productName: '', quantity: 0, note: '' },
  ])

  // Reset form when dialog opens (transition from closed to open)
  if (open && !prevOpen) {
    setPrevOpen(true)
    setType('in')
    setNote('')
    setAdjItems([{ productId: '', productName: '', quantity: 0, note: '' }])
  }
  if (!open && prevOpen) {
    setPrevOpen(false)
  }

  function handleProductSelect(index: number, productId: string) {
    const product = products.find((p) => p.id === productId)
    setAdjItems((prev) =>
      prev.map((item, i) =>
        i === index
          ? { ...item, productId, productName: product?.name ?? '' }
          : item
      )
    )
  }

  function handleQuantityChange(index: number, value: string) {
    const qty = parseInt(value) || 0
    setAdjItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, quantity: Math.max(0, qty) } : item))
    )
  }

  function handleItemNoteChange(index: number, itemNote: string) {
    setAdjItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, note: itemNote } : item))
    )
  }

  function addItem() {
    setAdjItems((prev) => [...prev, { productId: '', productName: '', quantity: 0, note: '' }])
  }

  function removeItem(index: number) {
    if (adjItems.length <= 1) return
    setAdjItems((prev) => prev.filter((_, i) => i !== index))
  }

  function handleSubmit() {
    const validItems = adjItems.filter(
      (item) => item.productId && item.quantity > 0
    )
    if (validItems.length === 0) {
      toast.error('Tambahkan minimal satu produk dengan jumlah > 0')
      return
    }
    onSubmit({ type, note, items: validItems })
  }

  // Filter products that track stock
  const trackableProducts = products.filter((p) => p.isTrackStock)

  // Filter categories that are used by products
  const usedCategories = useMemo(() => {
    const catIds = new Set(products.map((p) => p.categoryId).filter(Boolean))
    return categories.filter((c) => catIds.has(c.id))
  }, [products, categories])

  const typeLabels: Record<AdjustmentType, { label: string; description: string; icon: React.ReactNode }> = {
    in: {
      label: 'Stok Masuk',
      description: 'Tambahkan stok baru ke inventaris',
      icon: <ArrowDown className="h-4 w-4 text-emerald-600" />,
    },
    out: {
      label: 'Stok Keluar',
      description: 'Kurangi stok dari inventaris',
      icon: <ArrowUp className="h-4 w-4 text-red-600" />,
    },
    adjustment: {
      label: 'Penyesuaian',
      description: 'Atur jumlah stok secara langsung',
      icon: <RefreshCw className="h-4 w-4 text-amber-600" />,
    },
  }

  const isFormValid = adjItems.some((item) => item.productId && item.quantity > 0)

  const dialogContent = (
    <div className="space-y-5">
      {/* Type Selection */}
      <div>
        <Label className="mb-2 block text-sm font-medium">Jenis Penyesuaian</Label>
        <RadioGroup
          value={type}
          onValueChange={(v) => setType(v as AdjustmentType)}
          className="grid grid-cols-1 gap-3 sm:grid-cols-3"
        >
          {(Object.keys(typeLabels) as AdjustmentType[]).map((key) => (
            <Label
              key={key}
              htmlFor={`type-${key}`}
              className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${
                type === key
                  ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/30'
                  : 'hover:bg-muted/50'
              }`}
            >
              <RadioGroupItem value={key} id={`type-${key}`} className="mt-0.5" />
              <div className="flex-1">
                <div className="flex items-center gap-1.5">
                  {typeLabels[key].icon}
                  <span className="text-sm font-medium">{typeLabels[key].label}</span>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">{typeLabels[key].description}</p>
              </div>
            </Label>
          ))}
        </RadioGroup>
      </div>

      {/* Note */}
      <div>
        <Label htmlFor="adj-note" className="mb-2 block text-sm font-medium">
          Catatan (Opsional)
        </Label>
        <Textarea
          id="adj-note"
          placeholder="Misalnya: Restock dari supplier, stok opname..."
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
        />
      </div>

      <Separator />

      {/* Items */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <Label className="text-sm font-medium">Item Penyesuaian</Label>
          <Button variant="outline" size="sm" className="h-7 gap-1 text-xs" onClick={addItem}>
            <Plus className="h-3.5 w-3.5" />
            Tambah Item
          </Button>
        </div>

        <div className="space-y-3 max-h-64 overflow-y-auto">
          {adjItems.map((item, index) => (
            <div key={index} className="rounded-lg border p-3 space-y-2">
              <div className="flex items-start gap-2">
                <div className="flex-1 space-y-2">
                  {/* Product Select */}
                  <Select
                    value={item.productId || '__none__'}
                    onValueChange={(v) => handleProductSelect(index, v)}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Pilih produk..." />
                    </SelectTrigger>
                    <SelectContent>
                      {trackableProducts.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          <span className="flex items-center gap-2">
                            <span>{p.name}</span>
                            {p.sku && (
                              <span className="text-xs text-muted-foreground">({p.sku})</span>
                            )}
                            <span className="text-xs text-muted-foreground">
                              Stok: {p.stock}
                            </span>
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {/* Quantity + Remove */}
                  <div className="flex items-center gap-2">
                    <div className="flex-1">
                      <Input
                        type="number"
                        min={0}
                        placeholder={
                          type === 'adjustment' ? 'Jumlah stok baru' : 'Jumlah'
                        }
                        value={item.quantity || ''}
                        onChange={(e) => handleQuantityChange(index, e.target.value)}
                      />
                    </div>
                    {adjItems.length > 1 && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 shrink-0 text-muted-foreground hover:text-red-500"
                        onClick={() => removeItem(index)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>

                  {/* Item Note */}
                  <Input
                    placeholder="Catatan item (opsional)"
                    value={item.note}
                    onChange={(e) => handleItemNoteChange(index, e.target.value)}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <SlidersHorizontal className="h-5 w-5 text-emerald-600" />
            Penyesuaian Stok
          </DialogTitle>
          <DialogDescription>
            Tambah, kurangi, atau sesuaikan jumlah stok produk
          </DialogDescription>
        </DialogHeader>

        {dialogContent}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
            Batal
          </Button>
          <Button onClick={handleSubmit} disabled={submitting || !isFormValid} className="gap-2">
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RotateCcw className="h-4 w-4" />
            )}
            Simpan Penyesuaian
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Main Inventory View ────────────────────────────────────────────────────────

export function InventoryView() {
  const { business, products, setProducts } = useAppStore()
  const isMobile = useIsMobile()

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Low stock products from inventory API
  const [lowStockProducts, setLowStockProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])

  // Filters
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')

  // Sorting
  const [sortField, setSortField] = useState<SortField>('stock')
  const [sortDir, setSortDir] = useState<SortDir>('asc')

  // Pagination
  const [currentPage, setCurrentPage] = useState(1)

  // Adjustment Dialog
  const [adjDialogOpen, setAdjDialogOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Transfer Dialog
  const [transferDialogOpen, setTransferDialogOpen] = useState(false)
  const [transferItems, setTransferItems] = useState<Array<{ productId: string; productName: string; quantity: number; stock: number; unit: string }>>([])
  const [transferNote, setTransferNote] = useState('')
  const [submittingTransfer, setSubmittingTransfer] = useState(false)

  // ── Fetch data ──
  const fetchData = useCallback(async () => {
    if (!business?.id) return
    setLoading(true)
    setError(null)
    try {
      const [productsRes, inventoryRes, categoriesRes] = await Promise.all([
        fetch(`/api/products?businessId=${business.id}`),
        fetch(`/api/inventory?lowStock=true&businessId=${business.id}`),
        fetch(`/api/categories?businessId=${business.id}`),
      ])

      if (!productsRes.ok || !inventoryRes.ok) {
        throw new Error('Gagal memuat data inventaris')
      }

      const productsData = await productsRes.json()
      const lowStockData = await inventoryRes.json()
      const categoriesData = categoriesRes.ok ? await categoriesRes.json() : []

      setProducts(productsData)
      setLowStockProducts(lowStockData)
      setCategories(categoriesData)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan')
    } finally {
      setLoading(false)
    }
  }, [business?.id, setProducts])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // ── Alert counts ──
  const alertCounts = useMemo(() => {
    const outOfStock = lowStockProducts.filter((p) => p.stock <= 0).length
    const lowStock = lowStockProducts.filter((p) => p.stock > 0 && p.stock <= p.minStock).length
    // Expiring soon: within 30 days
    const now = Date.now()
    const in30Days = now + 30 * 24 * 60 * 60 * 1000
    const expiringSoon = products.filter(
      (p) => p.expiryDate && new Date(p.expiryDate).getTime() <= in30Days && p.stock > 0
    )
    return { outOfStock, lowStock, expiringSoon }
  }, [lowStockProducts, products])

  // ── Filtered & sorted products (only trackable stock) ──
  const trackableProducts = useMemo(() => {
    return products.filter((p) => p.isTrackStock)
  }, [products])

  const filtered = useMemo(() => {
    let result = [...trackableProducts]

    // Search
    if (search.trim()) {
      const q = search.toLowerCase().trim()
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku?.toLowerCase().includes(q) ||
          p.barcode?.toLowerCase().includes(q)
      )
    }

    // Category filter
    if (categoryFilter !== 'all') {
      result = result.filter((p) => p.categoryId === categoryFilter)
    }

    // Sort
    result.sort((a, b) => {
      let cmp = 0
      switch (sortField) {
        case 'name':
          cmp = a.name.localeCompare(b.name)
          break
        case 'sku':
          cmp = (a.sku ?? '').localeCompare(b.sku ?? '')
          break
        case 'category':
          cmp = (a.category?.name ?? '').localeCompare(b.category?.name ?? '')
          break
        case 'stock':
          cmp = a.stock - b.stock
          break
        case 'updatedAt':
          cmp = new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime()
          break
      }
      return sortDir === 'asc' ? cmp : -cmp
    })

    return result
  }, [trackableProducts, search, categoryFilter, sortField, sortDir])

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [search, categoryFilter, sortField, sortDir])

  // ── Pagination ──
  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE))
  const paginatedData = filtered.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  )

  // ── Sorting handler ──
  function handleSort(field: SortField) {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortDir('asc')
    }
  }

  function SortIcon({ field }: { field: SortField }) {
    if (sortField !== field) {
      return <ArrowUpDown className="ml-1 h-3.5 w-3.5 text-muted-foreground/50" />
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="ml-1 h-3.5 w-3.5 text-emerald-600" />
    ) : (
      <ArrowDown className="ml-1 h-3.5 w-3.5 text-emerald-600" />
    )
  }

  // ── Submit stock adjustment ──
  async function handleSubmitAdjustment(data: {
    type: AdjustmentType
    note: string
    items: AdjustmentItem[]
  }) {
    setSubmitting(true)
    try {
      const res = await fetch(
        `/api/inventory?businessId=${business!.id}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        }
      )
      if (!res.ok) {
        const json = await res.json().catch(() => ({}))
        throw new Error(json.error ?? 'Gagal menyimpan penyesuaian stok')
      }
      toast.success('Penyesuaian stok berhasil disimpan')
      setAdjDialogOpen(false)
      // Refresh products
      fetchData()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Terjadi kesalahan')
    } finally {
      setSubmitting(false)
    }
  }

  // ── Pagination Controls ──
  function PaginationControls() {
    if (totalPages <= 1) return null
    return (
      <div className="flex items-center justify-between pt-4">
        <p className="text-sm text-muted-foreground">
          Menampilkan {(currentPage - 1) * ITEMS_PER_PAGE + 1}–
          {Math.min(currentPage * ITEMS_PER_PAGE, filtered.length)} dari {filtered.length} produk
        </p>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            disabled={currentPage <= 1}
            onClick={() => setCurrentPage(1)}
          >
            <ChevronsLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            disabled={currentPage <= 1}
            onClick={() => setCurrentPage((p) => p - 1)}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="flex items-center gap-1 px-2">
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              let page: number
              if (totalPages <= 5) {
                page = i + 1
              } else if (currentPage <= 3) {
                page = i + 1
              } else if (currentPage >= totalPages - 2) {
                page = totalPages - 4 + i
              } else {
                page = currentPage - 2 + i
              }
              return (
                <Button
                  key={page}
                  variant={page === currentPage ? 'default' : 'outline'}
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => setCurrentPage(page)}
                >
                  {page}
                </Button>
              )
            })}
          </div>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            disabled={currentPage >= totalPages}
            onClick={() => setCurrentPage((p) => p + 1)}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            disabled={currentPage >= totalPages}
            onClick={() => setCurrentPage(totalPages)}
          >
            <ChevronsRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    )
  }

  // ── Loading State ──
  if (loading) {
    return (
      <div className="space-y-6">
        <div className="space-y-1">
          <Skeleton className="h-8 w-52" />
          <Skeleton className="h-4 w-72" />
        </div>
        <StatsSkeleton />
        <TableSkeleton />
      </div>
    )
  }

  // ── Error State ──
  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Manajemen Inventaris</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Pantau stok dan pergerakan barang
          </p>
        </div>
        <Card className="border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/30">
          <CardContent className="flex flex-col items-center justify-center gap-3 p-8">
            <AlertTriangle className="h-10 w-10 text-red-500" />
            <p className="text-sm font-medium text-red-700 dark:text-red-400">{error}</p>
            <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
              Coba Lagi
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ── Render ──
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Manajemen Inventaris</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Pantau stok dan pergerakan barang
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="gap-2" onClick={() => setTransferDialogOpen(true)}>
            <ArrowLeftRight className="h-4 w-4" />
            Transfer Stok
          </Button>
          <Button className="gap-2" onClick={() => setAdjDialogOpen(true)}>
            <SlidersHorizontal className="h-4 w-4" />
            Penyesuaian Stok
          </Button>
        </div>
      </div>

      {/* Alert Cards */}
      {(alertCounts.outOfStock > 0 || alertCounts.lowStock > 0 || alertCounts.expiringSoon.length > 0) && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {alertCounts.outOfStock > 0 && (
            <Card className="border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-950/30">
              <CardContent className="flex items-center gap-3 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/50">
                  <PackageX className="h-5 w-5 text-red-600 dark:text-red-400" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-red-800 dark:text-red-300">
                    {alertCounts.outOfStock} produk stok habis
                  </p>
                  <p className="text-xs text-red-700/80 dark:text-red-400/70">
                    Segera lakukan restok untuk produk ini
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
          {alertCounts.lowStock > 0 && (
            <Card className="border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30">
              <CardContent className="flex items-center gap-3 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/50">
                  <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                    {alertCounts.lowStock} produk stok rendah
                  </p>
                  <p className="text-xs text-amber-700/80 dark:text-amber-400/70">
                    Stok mendekati batas minimum
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
          {alertCounts.expiringSoon.length > 0 && (
            <Card className="border-purple-300 bg-purple-50 dark:border-purple-800 dark:bg-purple-950/30">
              <CardContent className="flex items-center gap-3 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-purple-100 dark:bg-purple-900/50">
                  <CalendarClock className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-purple-800 dark:text-purple-300">
                    {alertCounts.expiringSoon.length} produk akan kadaluarsa
                  </p>
                  <p className="text-xs text-purple-700/80 dark:text-purple-400/70 truncate">
                    {alertCounts.expiringSoon.slice(0, 2).map((p) => p.name).join(', ')}
                    {alertCounts.expiringSoon.length > 2 ? '...' : ''}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Cari nama produk, SKU, atau barcode..."
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            {/* Category Filter */}
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-auto sm:w-48">
                <Package className="mr-2 h-4 w-4 text-muted-foreground" />
                <SelectValue placeholder="Semua Kategori" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Kategori</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Refresh */}
            <Button variant="outline" size="icon" onClick={fetchData} className="shrink-0" title="Refresh">
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Stock Table / Cards */}
      {isMobile ? (
        /* ── Mobile Card Layout ── */
        <div className="space-y-3">
          {paginatedData.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center gap-3 p-8">
                <Package className="h-10 w-10 text-muted-foreground/30" />
                <p className="text-sm text-muted-foreground">
                  {search || categoryFilter !== 'all'
                    ? 'Tidak ada produk yang cocok dengan filter'
                    : 'Belum ada produk yang dilacak stoknya'}
                </p>
              </CardContent>
            </Card>
          ) : (
            paginatedData.map((product) => (
              <Card
                key={product.id}
                className="transition-shadow hover:shadow-md"
              >
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-sm">{product.name}</p>
                      {product.sku && (
                        <p className="mt-0.5 text-xs text-muted-foreground font-mono">
                          {product.sku}
                        </p>
                      )}
                    </div>
                    {StockStatusBadge({ stock: product.stock, minStock: product.minStock })}
                  </div>
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div>
                      <p className="text-xs text-muted-foreground">Kategori</p>
                      <p className="text-sm font-medium">{product.category?.name ?? '-'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Stok Saat Ini</p>
                      <p className={`text-sm font-bold ${
                        product.stock <= 0 ? 'text-red-600' :
                        product.stock <= product.minStock ? 'text-amber-600' :
                        'text-emerald-600'
                      }`}>
                        {product.stock} {product.unit}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Stok Minimum</p>
                      <p className="text-sm font-medium">{product.minStock} {product.unit}</p>
                    </div>
                  </div>
                  <div className="text-xs text-muted-foreground border-t pt-2">
                    Terakhir diperbarui: {formatDate(product.updatedAt)}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
          <PaginationControls />
        </div>
      ) : (
        /* ── Desktop Table Layout ── */
        <Card>
          <CardContent className="p-0">
            {paginatedData.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 p-12">
                <Package className="h-10 w-10 text-muted-foreground/30" />
                <p className="text-sm text-muted-foreground">
                  {search || categoryFilter !== 'all'
                    ? 'Tidak ada produk yang cocok dengan filter'
                    : 'Belum ada produk yang dilacak stoknya'}
                </p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead
                          className="cursor-pointer select-none pl-4"
                          onClick={() => handleSort('name')}
                        >
                          <div className="flex items-center">
                            Nama Produk
                            <SortIcon field="name" />
                          </div>
                        </TableHead>
                        <TableHead
                          className="cursor-pointer select-none"
                          onClick={() => handleSort('sku')}
                        >
                          <div className="flex items-center">
                            SKU
                            <SortIcon field="sku" />
                          </div>
                        </TableHead>
                        <TableHead
                          className="cursor-pointer select-none"
                          onClick={() => handleSort('category')}
                        >
                          <div className="flex items-center">
                            Kategori
                            <SortIcon field="category" />
                          </div>
                        </TableHead>
                        <TableHead
                          className="cursor-pointer select-none text-right"
                          onClick={() => handleSort('stock')}
                        >
                          <div className="flex items-center justify-end">
                            Stok Saat Ini
                            <SortIcon field="stock" />
                          </div>
                        </TableHead>
                        <TableHead className="text-right">Stok Minimum</TableHead>
                        <TableHead className="text-center">Status</TableHead>
                        <TableHead
                          className="cursor-pointer select-none pr-4"
                          onClick={() => handleSort('updatedAt')}
                        >
                          <div className="flex items-center">
                            Terakhir Diperbarui
                            <SortIcon field="updatedAt" />
                          </div>
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedData.map((product) => (
                        <TableRow
                          key={product.id}
                          className="transition-colors hover:bg-muted/50"
                        >
                          <TableCell className="pl-4">
                            <div className="flex items-center gap-2">
                              {product.image ? (
                                <div className="h-8 w-8 shrink-0 overflow-hidden rounded-md bg-muted">
                                  <img
                                    src={product.image}
                                    alt={product.name}
                                    className="h-full w-full object-cover"
                                  />
                                </div>
                              ) : (
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted">
                                  <Package className="h-4 w-4 text-muted-foreground" />
                                </div>
                              )}
                              <span className="font-medium text-sm">{product.name}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-sm font-mono text-muted-foreground">
                            {product.sku ?? '-'}
                          </TableCell>
                          <TableCell className="text-sm">
                            {product.category?.name ?? '-'}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex flex-col items-end">
                              <span className={`font-semibold text-sm ${
                                product.stock <= 0 ? 'text-red-600' :
                                product.stock <= product.minStock ? 'text-amber-600' :
                                'text-emerald-600'
                              }`}>
                                {product.stock}
                              </span>
                              <span className="text-xs text-muted-foreground">{product.unit}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-right text-sm text-muted-foreground">
                            {product.minStock} {product.unit}
                          </TableCell>
                          <TableCell className="text-center">
                            {StockStatusBadge({ stock: product.stock, minStock: product.minStock })}
                          </TableCell>
                          <TableCell className="pr-4 text-sm text-muted-foreground">
                            {formatDate(product.updatedAt)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                <div className="border-t px-4">
                  <PaginationControls />
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* Stock Adjustment Dialog */}
      <StockAdjustmentDialog
        open={adjDialogOpen}
        onOpenChange={setAdjDialogOpen}
        products={products}
        categories={categories}
        onSubmit={handleSubmitAdjustment}
        submitting={submitting}
      />

      {/* Transfer Dialog */}
      <Dialog open={transferDialogOpen} onOpenChange={setTransferDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ArrowLeftRight className="h-5 w-5 text-emerald-600" />
              Transfer Stok
            </DialogTitle>
            <DialogDescription>
              Kurangi stok produk (mis. untuk pindah ke outlet lain atau rusak). Riwayat tersimpan.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {products.filter((p) => p.isTrackStock && p.stock > 0).length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">Tidak ada produk dengan stok</p>
              ) : (
                products.filter((p) => p.isTrackStock && p.stock > 0).map((p) => {
                  const existing = transferItems.find((i) => i.productId === p.id)
                  return (
                    <div key={p.id} className="flex items-center gap-2 rounded-lg border p-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate">{p.name}</p>
                        <p className="text-xs text-muted-foreground">Stok: {p.stock} {p.unit}</p>
                      </div>
                      <Input
                        type="number"
                        min={0}
                        max={p.stock}
                        placeholder="0"
                        className="h-8 w-20 text-center"
                        value={existing?.quantity ?? ''}
                        onChange={(e) => {
                          const qty = Math.min(p.stock, Math.max(0, Number(e.target.value) || 0))
                          setTransferItems((prev) => {
                            const filtered = prev.filter((i) => i.productId !== p.id)
                            if (qty <= 0) return filtered
                            return [...filtered, {
                              productId: p.id,
                              productName: p.name,
                              quantity: qty,
                              stock: p.stock,
                              unit: p.unit,
                            }]
                          })
                        }}
                      />
                    </div>
                  )
                })
              )}
            </div>
            <div className="space-y-2">
              <Label>Catatan (opsional)</Label>
              <Input value={transferNote} onChange={(e) => setTransferNote(e.target.value)} placeholder="Mis. pindah ke outlet B" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setTransferDialogOpen(false); setTransferItems([]); setTransferNote('') }} disabled={submittingTransfer}>Batal</Button>
            <Button
              disabled={submittingTransfer || transferItems.length === 0}
              onClick={async () => {
                if (!business?.id || transferItems.length === 0) return
                setSubmittingTransfer(true)
                try {
                  const res = await fetch('/api/stock-transfers', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      businessId: business.id,
                      note: transferNote,
                      items: transferItems.map((i) => ({ productId: i.productId, quantity: i.quantity })),
                    }),
                  })
                  if (!res.ok) {
                    const json = await res.json().catch(() => ({}))
                    throw new Error(json.error ?? 'Gagal transfer')
                  }
                  toast.success(`${transferItems.length} produk berhasil ditransfer`)
                  setTransferDialogOpen(false)
                  setTransferItems([])
                  setTransferNote('')
                  await fetchData()
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : 'Terjadi kesalahan')
                } finally {
                  setSubmittingTransfer(false)
                }
              }}
              className="gap-2"
            >
              {submittingTransfer && <Loader2 className="h-4 w-4 animate-spin" />}
              Proses Transfer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
