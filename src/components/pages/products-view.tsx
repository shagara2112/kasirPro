'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  Package,
  FolderPlus,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronsLeft,
  ChevronsRight,
  ChevronLeft,
  ChevronRight,
  Loader2,
} from 'lucide-react'

import { useAppStore } from '@/store/app-store'
import type { Product, Category } from '@/lib/types'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Checkbox } from '@/components/ui/checkbox'
import { Separator } from '@/components/ui/separator'
import { Card, CardContent } from '@/components/ui/card'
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

// ── Helpers ──────────────────────────────────────────────────────────────────

const ITEMS_PER_PAGE = 10

const formatCurrency = (amount: number): string =>
  `Rp ${new Intl.NumberFormat('id-ID').format(amount)}`

type SortField = 'name' | 'sku' | 'category' | 'buyPrice' | 'sellPrice' | 'stock' | 'isActive'
type SortDir = 'asc' | 'desc'

interface SortState {
  field: SortField
  dir: SortDir
}

const PRESET_COLORS = [
  '#10b981', '#059669', '#14b8a6', '#06b6d4',
  '#f59e0b', '#f97316', '#ef4444', '#ec4899',
  '#8b5cf6', '#6366f1', '#3b82f6', '#64748b',
]

interface ProductFormData {
  name: string
  sku: string
  barcode: string
  categoryId: string
  description: string
  buyPrice: string
  sellPrice: string
  stock: string
  minStock: string
  unit: string
  expiryDate: string
  isTrackStock: boolean
  isActive: boolean
}

interface CategoryFormData {
  name: string
  description: string
  color: string
}

const emptyProductForm: ProductFormData = {
  name: '',
  sku: '',
  barcode: '',
  categoryId: '',
  description: '',
  buyPrice: '',
  sellPrice: '',
  stock: '',
  minStock: '5',
  unit: 'pcs',
  expiryDate: '',
  isTrackStock: true,
  isActive: true,
}

const emptyCategoryForm: CategoryFormData = {
  name: '',
  description: '',
  color: '#10b981',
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

// ── Mobile Product Card ──────────────────────────────────────────────────────

function ProductCardMobile({
  product,
  onEdit,
  onDelete,
}: {
  product: Product
  onEdit: (p: Product) => void
  onDelete: (p: Product) => void
}) {
  const isLowStock = product.stock <= product.minStock

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h3 className="truncate text-sm font-semibold">{product.name}</h3>
              {product.isActive ? (
                <Badge className="shrink-0 bg-emerald-100 text-emerald-700 hover:bg-emerald-100">
                  Aktif
                </Badge>
              ) : (
                <Badge variant="secondary" className="shrink-0 text-muted-foreground">
                  Nonaktif
                </Badge>
              )}
            </div>
            {product.sku && (
              <p className="mt-0.5 text-xs text-muted-foreground">{product.sku}</p>
            )}
          </div>
          <div className="flex shrink-0 gap-1">
            <Button variant="ghost" size="icon" className="size-8" onClick={() => onEdit(product)}>
              <Pencil className="size-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="size-8 text-destructive" onClick={() => onDelete(product)}>
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
          <div>
            <span className="text-muted-foreground">Kategori</span>
            <p className="font-medium">{product.category?.name ?? '—'}</p>
          </div>
          <div>
            <span className="text-muted-foreground">Stok</span>
            <p className={isLowStock ? 'font-semibold text-red-600' : 'font-medium'}>
              {product.stock} {product.unit}
              {isLowStock && (
                <Badge variant="destructive" className="ml-1 text-[10px] px-1 py-0">
                  Stok Rendah
                </Badge>
              )}
            </p>
          </div>
          <div>
            <span className="text-muted-foreground">Harga Beli</span>
            <p className="font-medium">{formatCurrency(product.buyPrice)}</p>
          </div>
          <div>
            <span className="text-muted-foreground">Harga Jual</span>
            <p className="font-medium">{formatCurrency(product.sellPrice)}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ── Main Component ───────────────────────────────────────────────────────────

export function ProductsView() {
  const { products, setProducts, categories, setCategories, business } = useAppStore()

  // ── Local State ──────────────────────────────────────────────────────────
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [sort, setSort] = useState<SortState>({ field: 'name', dir: 'asc' })
  const [page, setPage] = useState(1)

  // Product dialog
  const [productDialogOpen, setProductDialogOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [productForm, setProductForm] = useState<ProductFormData>(emptyProductForm)
  const [savingProduct, setSavingProduct] = useState(false)

  // Category dialog
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [categoryForm, setCategoryForm] = useState<CategoryFormData>(emptyCategoryForm)
  const [savingCategory, setSavingCategory] = useState(false)

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Selected rows
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  // ── Data Fetching ────────────────────────────────────────────────────────

  const fetchProducts = useCallback(async () => {
    if (!business?.id) return
    try {
      const res = await fetch(`/api/products?businessId=${business.id}`)
      if (!res.ok) throw new Error('Gagal memuat produk')
      const data: Product[] = await res.json()
      setProducts(data)
    } catch {
      toast.error('Gagal memuat produk')
    } finally {
      setLoading(false)
    }
  }, [business?.id, setProducts])

  const fetchCategories = useCallback(async () => {
    if (!business?.id) return
    try {
      const res = await fetch(`/api/categories?businessId=${business.id}`)
      if (!res.ok) throw new Error('Gagal memuat kategori')
      const data: Category[] = await res.json()
      setCategories(data)
    } catch {
      toast.error('Gagal memuat kategori')
    }
  }, [business?.id, setCategories])

  useEffect(() => {
    fetchProducts()
    fetchCategories()
  }, [fetchProducts, fetchCategories])

  // ── Filtered / Sorted / Paginated ────────────────────────────────────────

  const filtered = useMemo(() => {
    let result = [...products]

    // search
    if (search.trim()) {
      const q = search.toLowerCase()
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.sku && p.sku.toLowerCase().includes(q)) ||
          (p.barcode && p.barcode.toLowerCase().includes(q))
      )
    }

    // category filter
    if (selectedCategory !== 'all') {
      result = result.filter((p) => p.categoryId === selectedCategory)
    }

    // sort
    result.sort((a, b) => {
      const dir = sort.dir === 'asc' ? 1 : -1
      switch (sort.field) {
        case 'name':
          return dir * a.name.localeCompare(b.name)
        case 'sku':
          return dir * (a.sku || '').localeCompare(b.sku || '')
        case 'category':
          return dir * (a.category?.name || '').localeCompare(b.category?.name || '')
        case 'buyPrice':
          return dir * (a.buyPrice - b.buyPrice)
        case 'sellPrice':
          return dir * (a.sellPrice - b.sellPrice)
        case 'stock':
          return dir * (a.stock - b.stock)
        case 'isActive':
          return dir * (Number(a.isActive) - Number(b.isActive))
        default:
          return 0
      }
    })

    return result
  }, [products, search, selectedCategory, sort])

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE))
  const currentPage = Math.min(page, totalPages)
  const paginated = filtered.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  )

  // Reset page when filter changes
  useEffect(() => {
    setPage(1)
    setSelectedIds(new Set())
  }, [search, selectedCategory])

  // ── Sort handler ─────────────────────────────────────────────────────────

  const handleSort = (field: SortField) => {
    setSort((prev) => ({
      field,
      dir: prev.field === field && prev.dir === 'asc' ? 'desc' : 'asc',
    }))
  }

  // ── Select all / individual ──────────────────────────────────────────────

  const allOnPageSelected =
    paginated.length > 0 && paginated.every((p) => selectedIds.has(p.id))

  const toggleAll = () => {
    if (allOnPageSelected) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(paginated.map((p) => p.id)))
    }
  }

  const toggleOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  // ── Product CRUD ─────────────────────────────────────────────────────────

  const openAddProduct = () => {
    setEditingProduct(null)
    setProductForm(emptyProductForm)
    setProductDialogOpen(true)
  }

  const openEditProduct = (product: Product) => {
    setEditingProduct(product)
    setProductForm({
      name: product.name,
      sku: product.sku || '',
      barcode: product.barcode || '',
      categoryId: product.categoryId || '',
      description: product.description || '',
      buyPrice: String(product.buyPrice),
      sellPrice: String(product.sellPrice),
      stock: String(product.stock),
      minStock: String(product.minStock),
      unit: product.unit,
      expiryDate: product.expiryDate ? new Date(product.expiryDate).toISOString().slice(0, 10) : '',
      isTrackStock: product.isTrackStock,
      isActive: product.isActive,
    })
    setProductDialogOpen(true)
  }

  const saveProduct = async () => {
    if (!productForm.name.trim()) {
      toast.error('Nama produk wajib diisi')
      return
    }
    if (!business?.id) return

    setSavingProduct(true)
    try {
      const payload: Record<string, unknown> = {
        businessId: business.id,
        name: productForm.name.trim(),
        sku: productForm.sku.trim() || undefined,
        barcode: productForm.barcode.trim() || undefined,
        categoryId: productForm.categoryId && productForm.categoryId !== '__none__' ? productForm.categoryId : undefined,
        description: productForm.description.trim() || undefined,
        buyPrice: Number(productForm.buyPrice) || 0,
        sellPrice: Number(productForm.sellPrice) || 0,
        stock: Number(productForm.stock) || 0,
        minStock: Number(productForm.minStock) || 5,
        unit: productForm.unit.trim() || 'pcs',
        expiryDate: productForm.expiryDate || null,
        isTrackStock: productForm.isTrackStock,
        isActive: productForm.isActive,
      }

      let res: Response
      if (editingProduct) {
        payload.id = editingProduct.id
        res = await fetch('/api/products', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
      } else {
        res = await fetch('/api/products', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
      }

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'Gagal menyimpan produk')
      }

      toast.success(editingProduct ? 'Produk berhasil diperbarui' : 'Produk berhasil ditambahkan')
      setProductDialogOpen(false)
      fetchProducts()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menyimpan produk')
    } finally {
      setSavingProduct(false)
    }
  }

  const confirmDeleteProduct = () => {
    if (!deleteTarget || !business?.id) return
    setDeleting(true)
    fetch(`/api/products?id=${deleteTarget.id}&businessId=${business.id}`, { method: 'DELETE' })
      .then((res) => {
        if (!res.ok) throw new Error('Gagal menghapus produk')
        toast.success('Produk dinonaktifkan')
        setDeleteTarget(null)
        fetchProducts()
      })
      .catch((err) => toast.error(err.message || 'Gagal menghapus produk'))
      .finally(() => setDeleting(false))
  }

  // ── Category CRUD ────────────────────────────────────────────────────────

  const openAddCategory = () => {
    setEditingCategory(null)
    setCategoryForm(emptyCategoryForm)
    setCategoryDialogOpen(true)
  }

  const openEditCategory = (cat: Category) => {
    setEditingCategory(cat)
    setCategoryForm({
      name: cat.name,
      description: cat.description || '',
      color: cat.color,
    })
    setCategoryDialogOpen(true)
  }

  const saveCategory = async () => {
    if (!categoryForm.name.trim()) {
      toast.error('Nama kategori wajib diisi')
      return
    }
    if (!business?.id) return

    setSavingCategory(true)
    try {
      let res: Response
      if (editingCategory) {
        res = await fetch('/api/categories', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: editingCategory.id, ...categoryForm }),
        })
      } else {
        res = await fetch('/api/categories', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ businessId: business.id, ...categoryForm }),
        })
      }

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'Gagal menyimpan kategori')
      }

      toast.success(editingCategory ? 'Kategori berhasil diperbarui' : 'Kategori berhasil ditambahkan')
      setCategoryDialogOpen(false)
      fetchCategories()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menyimpan kategori')
    } finally {
      setSavingCategory(false)
    }
  }

  const deleteCategory = async (id: string) => {
    if (!business?.id) return
    try {
      const res = await fetch(`/api/categories?id=${id}&businessId=${business.id}`, {
        method: 'DELETE',
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'Gagal menghapus kategori')
      }
      toast.success('Kategori berhasil dihapus')
      if (selectedCategory === id) setSelectedCategory('all')
      fetchCategories()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menghapus kategori')
    }
  }

  // ── Render: Loading ──────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <Skeleton className="h-8 w-52" />
            <Skeleton className="h-4 w-64" />
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <Skeleton className="h-9 w-36" />
          <Skeleton className="h-9 w-40" />
          <Skeleton className="ml-auto h-9 w-60" />
        </div>
        <Skeleton className="h-[400px] w-full" />
      </div>
    )
  }

  // ── Render: Empty State ──────────────────────────────────────────────────

  // Product dialog is rendered as a variable so it works in BOTH the empty
  // state and the main list render (otherwise new businesses with 0 products
  // could not open the "Tambah Produk" dialog).
  const productDialog = (
    <Dialog open={productDialogOpen} onOpenChange={setProductDialogOpen}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{editingProduct ? 'Edit Produk' : 'Tambah Produk'}</DialogTitle>
          <DialogDescription>
            {editingProduct
              ? 'Perbarui informasi produk Anda.'
              : 'Isi detail produk baru untuk ditambahkan ke katalog.'}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          {/* Row: Name & SKU */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="prod-name">
                Nama Produk <span className="text-red-500">*</span>
              </Label>
              <Input
                id="prod-name"
                placeholder="Contoh: Kopi Susu Gula Aren"
                value={productForm.name}
                onChange={(e) => setProductForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="prod-sku">SKU</Label>
              <Input
                id="prod-sku"
                placeholder="Otomatis: PRD-XXXX"
                value={productForm.sku}
                onChange={(e) => setProductForm((f) => ({ ...f, sku: e.target.value }))}
              />
            </div>
          </div>

          {/* Row: Barcode & Category */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="prod-barcode">Barcode</Label>
              <Input
                id="prod-barcode"
                placeholder="Scan atau ketik barcode"
                value={productForm.barcode}
                onChange={(e) => setProductForm((f) => ({ ...f, barcode: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="prod-category">Kategori</Label>
              <Select
                value={productForm.categoryId || undefined}
                onValueChange={(v) => setProductForm((f) => ({ ...f, categoryId: v === '__none__' ? '' : v }))}
              >
                <SelectTrigger id="prod-category" className="w-full">
                  <SelectValue placeholder="Pilih kategori" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Tanpa Kategori</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="prod-desc">Deskripsi</Label>
            <Textarea
              id="prod-desc"
              placeholder="Deskripsi singkat produk (opsional)"
              rows={3}
              value={productForm.description}
              onChange={(e) => setProductForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>

          <Separator />

          {/* Prices */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="prod-buy-price">Harga Beli</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                  Rp
                </span>
                <Input
                  id="prod-buy-price"
                  type="number"
                  min="0"
                  className="pl-10"
                  placeholder="0"
                  value={productForm.buyPrice}
                  onChange={(e) => setProductForm((f) => ({ ...f, buyPrice: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="prod-sell-price">Harga Jual</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                  Rp
                </span>
                <Input
                  id="prod-sell-price"
                  type="number"
                  min="0"
                  className="pl-10"
                  placeholder="0"
                  value={productForm.sellPrice}
                  onChange={(e) => setProductForm((f) => ({ ...f, sellPrice: e.target.value }))}
                />
              </div>
            </div>
          </div>

          {/* Stock row */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="prod-stock">Stok Saat Ini</Label>
              <Input
                id="prod-stock"
                type="number"
                min="0"
                placeholder="0"
                value={productForm.stock}
                onChange={(e) => setProductForm((f) => ({ ...f, stock: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="prod-min-stock">Stok Minimum</Label>
              <Input
                id="prod-min-stock"
                type="number"
                min="0"
                placeholder="5"
                value={productForm.minStock}
                onChange={(e) => setProductForm((f) => ({ ...f, minStock: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="prod-unit">Satuan</Label>
              <Input
                id="prod-unit"
                placeholder="pcs"
                value={productForm.unit}
                onChange={(e) => setProductForm((f) => ({ ...f, unit: e.target.value }))}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="prod-expiry">Tanggal Kadaluarsa <span className="text-xs text-muted-foreground">(opsional, untuk F&B)</span></Label>
            <Input
              id="prod-expiry"
              type="date"
              value={productForm.expiryDate}
              onChange={(e) => setProductForm((f) => ({ ...f, expiryDate: e.target.value }))}
            />
          </div>

          <Separator />

          {/* Switches */}
          <div className="flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-3">
              <Switch
                id="prod-track"
                checked={productForm.isTrackStock}
                onCheckedChange={(v) => setProductForm((f) => ({ ...f, isTrackStock: v }))}
              />
              <Label htmlFor="prod-track" className="cursor-pointer">
                Lacak Stok
              </Label>
            </div>
            <div className="flex items-center gap-3">
              <Switch
                id="prod-active"
                checked={productForm.isActive}
                onCheckedChange={(v) => setProductForm((f) => ({ ...f, isActive: v }))}
              />
              <Label htmlFor="prod-active" className="cursor-pointer">
                Aktif
              </Label>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setProductDialogOpen(false)}
            disabled={savingProduct}
          >
            Batal
          </Button>
          <Button
            className="bg-emerald-600 text-white hover:bg-emerald-700"
            onClick={saveProduct}
            disabled={savingProduct}
          >
            {savingProduct && <Loader2 className="size-4 animate-spin" />}
            {savingProduct
              ? 'Menyimpan...'
              : editingProduct
                ? 'Simpan Perubahan'
                : 'Tambah Produk'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )

  const hasProductsAfterFilter = filtered.length > 0

  if (!hasProductsAfterFilter && !loading) {
    return (
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Manajemen Produk</h1>
          <p className="text-muted-foreground">Kelola semua produk usaha Anda</p>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <Button className="bg-emerald-600 text-white hover:bg-emerald-700" onClick={openAddProduct}>
            <Plus className="size-4" />
            Tambah Produk
          </Button>
          <Button variant="outline" onClick={openAddCategory}>
            <FolderPlus className="size-4" />
            Tambah Kategori
          </Button>
        </div>

        {/* Empty */}
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-20">
          <div className="flex size-16 items-center justify-center rounded-full bg-muted">
            <Package className="size-8 text-muted-foreground" />
          </div>
          <h3 className="mt-4 text-lg font-semibold">
            {search || selectedCategory !== 'all' ? 'Tidak ada produk ditemukan' : 'Belum ada produk'}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {search || selectedCategory !== 'all'
              ? 'Coba ubah filter pencarian Anda'
              : 'Tambah produk pertama Anda'}
          </p>
          {!search && selectedCategory === 'all' && (
            <Button
              className="mt-4 bg-emerald-600 text-white hover:bg-emerald-700"
              onClick={openAddProduct}
            >
              <Plus className="size-4" />
              Tambah Produk
            </Button>
          )}
        </div>

        {/* Category Dialog */}
        <CategoryDialog
          open={categoryDialogOpen}
          onOpenChange={setCategoryDialogOpen}
          form={categoryForm}
          setForm={setCategoryForm}
          editingCategory={editingCategory}
          saving={savingCategory}
          onSave={saveCategory}
          onDelete={deleteCategory}
        />

        {/* Product Dialog (also rendered here so it works with 0 products) */}
        {productDialog}
      </div>
    )
  }

  // ── Render: Main ─────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Manajemen Produk</h1>
        <p className="text-muted-foreground">Kelola semua produk usaha Anda</p>
      </div>

      {/* ── Actions Row ────────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-3">
        <Button className="bg-emerald-600 text-white hover:bg-emerald-700" onClick={openAddProduct}>
          <Plus className="size-4" />
          Tambah Produk
        </Button>
        <Button variant="outline" onClick={openAddCategory}>
          <FolderPlus className="size-4" />
          Tambah Kategori
        </Button>

        <div className="relative ml-auto w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Cari produk..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <SelectTrigger className="w-full sm:w-48">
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
      </div>

      {/* ── Desktop Table ─────────────────────────────────────────────────── */}
      <div className="hidden md:block">
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead className="w-10 pl-4">
                  <Checkbox
                    checked={allOnPageSelected}
                    onCheckedChange={toggleAll}
                  />
                </TableHead>
                <TableHead
                  className="cursor-pointer select-none"
                  onClick={() => handleSort('name')}
                >
                  Nama Produk <SortIcon field="name" sort={sort} />
                </TableHead>
                <TableHead
                  className="cursor-pointer select-none"
                  onClick={() => handleSort('sku')}
                >
                  SKU <SortIcon field="sku" sort={sort} />
                </TableHead>
                <TableHead
                  className="cursor-pointer select-none"
                  onClick={() => handleSort('category')}
                >
                  Kategori <SortIcon field="category" sort={sort} />
                </TableHead>
                <TableHead
                  className="cursor-pointer select-none text-right"
                  onClick={() => handleSort('buyPrice')}
                >
                  Harga Beli <SortIcon field="buyPrice" sort={sort} />
                </TableHead>
                <TableHead
                  className="cursor-pointer select-none text-right"
                  onClick={() => handleSort('sellPrice')}
                >
                  Harga Jual <SortIcon field="sellPrice" sort={sort} />
                </TableHead>
                <TableHead
                  className="cursor-pointer select-none text-right"
                  onClick={() => handleSort('stock')}
                >
                  Stok <SortIcon field="stock" sort={sort} />
                </TableHead>
                <TableHead
                  className="cursor-pointer select-none"
                  onClick={() => handleSort('isActive')}
                >
                  Status <SortIcon field="isActive" sort={sort} />
                </TableHead>
                <TableHead className="w-24 text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginated.map((product) => {
                const isLowStock = product.stock <= product.minStock
                return (
                  <TableRow key={product.id} data-state={selectedIds.has(product.id) ? 'selected' : undefined}>
                    <TableCell className="pl-4">
                      <Checkbox
                        checked={selectedIds.has(product.id)}
                        onCheckedChange={() => toggleOne(product.id)}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {product.category?.color && (
                          <span
                            className="inline-block size-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: product.category.color }}
                          />
                        )}
                        <span className="font-medium">{product.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{product.sku || '—'}</TableCell>
                    <TableCell>
                      {product.category?.name ? (
                        <Badge variant="secondary" className="text-xs">
                          {product.category.name}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm">
                      {formatCurrency(product.buyPrice)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm font-semibold">
                      {formatCurrency(product.sellPrice)}
                    </TableCell>
                    <TableCell className="text-right">
                      <span className={isLowStock ? 'font-semibold text-red-600' : ''}>
                        {product.stock} {product.unit}
                      </span>
                      {isLowStock && (
                        <Badge variant="destructive" className="ml-1 text-[10px] px-1 py-0">
                          Stok Rendah
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {product.isActive ? (
                        <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">
                          Aktif
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="text-muted-foreground">
                          Nonaktif
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          onClick={() => openEditProduct(product)}
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8 text-destructive hover:text-destructive"
                          onClick={() => setDeleteTarget(product)}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* ── Mobile Cards ──────────────────────────────────────────────────── */}
      <div className="space-y-3 md:hidden">
        {paginated.map((product) => (
          <ProductCardMobile
            key={product.id}
            product={product}
            onEdit={openEditProduct}
            onDelete={setDeleteTarget}
          />
        ))}
      </div>

      {/* ── Pagination ────────────────────────────────────────────────────── */}
      {totalPages > 1 && (
        <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
          <p className="text-sm text-muted-foreground">
            Menampilkan {(currentPage - 1) * ITEMS_PER_PAGE + 1}–
            {Math.min(currentPage * ITEMS_PER_PAGE, filtered.length)} dari {filtered.length} produk
            {selectedIds.size > 0 && (
              <span className="ml-2 font-medium text-foreground">
                ({selectedIds.size} dipilih)
              </span>
            )}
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

      {/* ── Product Dialog ────────────────────────────────────────────────── */}
      {productDialog}

      {/* ── Delete Confirmation ───────────────────────────────────────────── */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Produk?</AlertDialogTitle>
            <AlertDialogDescription>
              <span className="font-medium text-foreground">{deleteTarget?.name}</span> akan
              dinonaktifkan dan tidak ditampilkan di kasir.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteProduct}
              disabled={deleting}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {deleting && <Loader2 className="size-4 animate-spin" />}
              {deleting ? 'Menghapus...' : 'Hapus'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Category Dialog ───────────────────────────────────────────────── */}
      <CategoryDialog
        open={categoryDialogOpen}
        onOpenChange={setCategoryDialogOpen}
        form={categoryForm}
        setForm={setCategoryForm}
        editingCategory={editingCategory}
        saving={savingCategory}
        onSave={saveCategory}
        onDelete={deleteCategory}
      />
    </div>
  )
}

// ── Category Dialog Component ────────────────────────────────────────────────

function CategoryDialog({
  open,
  onOpenChange,
  form,
  setForm,
  editingCategory,
  saving,
  onSave,
  onDelete,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  form: CategoryFormData
  setForm: React.Dispatch<React.SetStateAction<CategoryFormData>>
  editingCategory: Category | null
  saving: boolean
  onSave: () => void
  onDelete: (id: string) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{editingCategory ? 'Edit Kategori' : 'Tambah Kategori'}</DialogTitle>
          <DialogDescription>
            {editingCategory
              ? 'Perbarui informasi kategori.'
              : 'Buat kategori baru untuk mengelompokkan produk.'}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="cat-name">
              Nama Kategori <span className="text-red-500">*</span>
            </Label>
            <Input
              id="cat-name"
              placeholder="Contoh: Minuman, Makanan, Snack"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="cat-desc">Deskripsi</Label>
            <Textarea
              id="cat-desc"
              placeholder="Deskripsi kategori (opsional)"
              rows={2}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>

          <div className="space-y-2">
            <Label>Warna</Label>
            <div className="flex flex-wrap gap-2">
              {PRESET_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  className="size-8 rounded-full border-2 transition-all hover:scale-110 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                  style={{
                    backgroundColor: color,
                    borderColor: form.color === color ? 'var(--foreground)' : 'transparent',
                  }}
                  onClick={() => setForm((f) => ({ ...f, color }))}
                  aria-label={`Warna ${color}`}
                />
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          {editingCategory && (
            <Button
              variant="destructive"
              className="mr-auto"
              onClick={() => onDelete(editingCategory.id)}
            >
              <Trash2 className="size-4" />
              Hapus
            </Button>
          )}
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Batal
          </Button>
          <Button
            className="bg-emerald-600 text-white hover:bg-emerald-700"
            onClick={onSave}
            disabled={saving}
          >
            {saving && <Loader2 className="size-4 animate-spin" />}
            {saving ? 'Menyimpan...' : editingCategory ? 'Simpan' : 'Tambah Kategori'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Pagination helper ────────────────────────────────────────────────────────

function generatePageNumbers(current: number, total: number): (number | '...')[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }

  const pages: (number | '...')[] = [1]

  if (current > 3) {
    pages.push('...')
  }

  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)

  for (let i = start; i <= end; i++) {
    pages.push(i)
  }

  if (current < total - 2) {
    pages.push('...')
  }

  pages.push(total)
  return pages
}