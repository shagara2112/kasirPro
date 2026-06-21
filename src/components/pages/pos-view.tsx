'use client'

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import {
  Search,
  Plus,
  Minus,
  Trash2,
  ShoppingCart,
  X,
  Printer,
  Check,
  Users,
  Package,
  ArrowLeft,
  AlertTriangle,
  Tag,
  Percent,
  Ticket,
  Utensils,
  ShoppingBag,
  Bike,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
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
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerFooter,
} from '@/components/ui/drawer'
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from '@/components/ui/popover'
import {
  Command,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
} from '@/components/ui/command'
import { useAppStore, type DiscountType } from '@/store/app-store'
import { toast } from 'sonner'
import type { Product, Customer, PaymentMethod, Transaction, Voucher } from '@/lib/types'
import { buildReceiptHTML } from '@/lib/receipt'
import { printHTML } from '@/lib/export'

// ─── Helpers ───────────────────────────────────────────────────────────────

function formatRp(amount: number): string {
  return 'Rp ' + new Intl.NumberFormat('id-ID').format(amount)
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr)
  const pad = (n: number) => n.toString().padStart(2, '0')
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

// ─── Product Card ──────────────────────────────────────────────────────────

function ProductCard({
  product,
  cartQty,
  onAdd,
  isAnimating,
}: {
  product: Product
  cartQty: number
  onAdd: () => void
  isAnimating: boolean
}) {
  const isLowStock = product.isTrackStock && product.stock <= product.minStock && product.stock > 0
  const isOutOfStock = product.isTrackStock && product.stock <= 0

  return (
    <button
      onClick={onAdd}
      disabled={isOutOfStock}
      className={`group relative flex flex-col rounded-xl border bg-white p-3 text-left transition-all duration-200
        hover:shadow-md hover:border-emerald-200
        ${isOutOfStock ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer active:scale-[0.97]'}
        ${isAnimating ? 'scale-[1.03] ring-2 ring-emerald-400' : ''}
      `}
      aria-label={`Tambah ${product.name} ke keranjang`}
    >
      {/* Quantity Badge */}
      {cartQty > 0 && (
        <span className="absolute -top-2 -right-2 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-[11px] font-bold text-white shadow-sm">
          {cartQty}
        </span>
      )}

      {/* Product image or placeholder */}
      <div className="mb-2 flex h-16 items-center justify-center rounded-lg bg-slate-50 overflow-hidden">
        {product.image ? (
          <img
            src={product.image}
            alt={product.name}
            className="h-full w-full object-cover rounded-lg"
          />
        ) : (
          <Package className="h-8 w-8 text-slate-300" />
        )}
      </div>

      {/* Name */}
      <p className="text-sm font-medium text-gray-900 leading-tight line-clamp-2 min-h-[2.5rem]">
        {product.name}
      </p>

      {/* Price */}
      <p className="mt-1 text-sm font-bold text-emerald-700">
        {formatRp(product.sellPrice)}
      </p>

      {/* Stock */}
      <div className="mt-auto pt-1.5">
        <p className={`text-[11px] font-medium ${
          isOutOfStock
            ? 'text-red-500'
            : isLowStock
              ? 'text-amber-600'
              : 'text-slate-400'
        }`}>
          Stok: {Math.floor(product.stock)} {product.unit}
          {isLowStock && (
            <AlertTriangle className="inline ml-0.5 h-3 w-3" />
          )}
        </p>
      </div>
    </button>
  )
}

// ─── Cart Item Row ──────────────────────────────────────────────────────────

function CartItemRow({
  item,
  onDecrease,
  onIncrease,
  onRemove,
}: {
  item: { product: Product; quantity: number }
  onDecrease: () => void
  onIncrease: () => void
  onRemove: () => void
}) {
  return (
    <div className="flex items-start gap-2 py-2.5 group">
      {/* Product info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 truncate">
          {item.product.name}
        </p>
        <p className="text-xs text-slate-500 mt-0.5">
          {formatRp(item.product.sellPrice)} × {item.quantity} {item.product.unit}
        </p>
      </div>

      {/* Subtotal */}
      <p className="text-sm font-semibold text-gray-900 shrink-0">
        {formatRp(item.product.sellPrice * item.quantity)}
      </p>

      {/* Quantity controls + remove */}
      <div className="flex items-center gap-1 shrink-0 ml-2">
        <Button
          variant="outline"
          size="icon"
          className="h-7 w-7 text-slate-500"
          onClick={onDecrease}
          aria-label="Kurangi jumlah"
        >
          <Minus className="h-3 w-3" />
        </Button>
        <span className="w-8 text-center text-sm font-semibold text-gray-900">
          {item.quantity}
        </span>
        <Button
          variant="outline"
          size="icon"
          className="h-7 w-7 text-slate-500"
          onClick={onIncrease}
          aria-label="Tambah jumlah"
        >
          <Plus className="h-3 w-3" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
          onClick={onRemove}
          aria-label="Hapus dari keranjang"
        >
          <Trash2 className="h-3 w-3" />
        </Button>
      </div>
    </div>
  )
}

// ─── F&B Order Controls (Dine-in / Takeaway / Delivery + Table) ─────────────

function FnBOrderControls({
  orderType,
  onOrderTypeChange,
  tables,
  selectedTableId,
  onTableChange,
}: {
  orderType: 'sale' | 'dine_in' | 'takeaway' | 'delivery'
  onOrderTypeChange: (t: 'sale' | 'dine_in' | 'takeaway' | 'delivery') => void
  tables: { id: string; name: string; capacity: number; status: string }[]
  selectedTableId: string
  onTableChange: (id: string) => void
}) {
  const availableTables = tables.filter((t) => t.status === 'available')
  const selectedTable = tables.find((t) => t.id === selectedTableId)

  const orderTypes: { value: 'sale' | 'dine_in' | 'takeaway' | 'delivery'; label: string; icon: React.ReactNode }[] = [
    { value: 'sale', label: 'Reguler', icon: <ShoppingCart className="h-3.5 w-3.5" /> },
    { value: 'dine_in', label: 'Dine-in', icon: <Utensils className="h-3.5 w-3.5" /> },
    { value: 'takeaway', label: 'Bawa Pulang', icon: <ShoppingBag className="h-3.5 w-3.5" /> },
    { value: 'delivery', label: 'Delivery', icon: <Bike className="h-3.5 w-3.5" /> },
  ]

  return (
    <div className="space-y-2 rounded-lg bg-slate-50 p-2.5 border border-slate-200">
      <div className="flex flex-wrap gap-1.5">
        {orderTypes.map((ot) => (
          <Button
            key={ot.value}
            type="button"
            variant={orderType === ot.value ? 'default' : 'outline'}
            size="sm"
            className={`h-8 text-xs gap-1 ${orderType === ot.value ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : ''}`}
            onClick={() => onOrderTypeChange(ot.value)}
          >
            {ot.icon}
            {ot.label}
          </Button>
        ))}
      </div>
      {orderType === 'dine_in' && (
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500">Pilih Meja</p>
          <select
            value={selectedTableId}
            onChange={(e) => onTableChange(e.target.value)}
            className="w-full h-9 rounded-md border border-slate-300 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="">— Pilih Meja —</option>
            {availableTables.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.capacity} org)
              </option>
            ))}
            {selectedTable && !availableTables.find((t) => t.id === selectedTable.id) && (
              <option value={selectedTable.id}>{selectedTable.name} (terisi)</option>
            )}
          </select>
          {availableTables.length === 0 && !selectedTable && (
            <p className="text-xs text-amber-600">Semua meja sedang terisi</p>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Receipt Modal ─────────────────────────────────────────────────────────

function ReceiptModal({
  transaction,
  business,
  onClose,
}: {
  transaction: Transaction
  business: {
    name: string
    address?: string | null
    phone?: string | null
    taxId?: string | null
    footerText?: string | null
    logo?: string | null
    receiptShowLogo?: boolean
    receiptShowAddress?: boolean
    receiptShowNpwp?: boolean
    receiptPaperSize?: string
  }
  onClose: () => void
}) {
  const { user } = useAppStore()
  const discountLabel = useMemo(() => {
    if (transaction.discount <= 0) return null
    if (transaction.discountType === 'percentage') {
      return `Diskon ${transaction.discountValue}%`
    }
    if (transaction.discountType === 'voucher' && transaction.voucher) {
      return `Voucher: ${transaction.voucher.code}`
    }
    return 'Diskon'
  }, [transaction])

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md p-0 gap-0 overflow-hidden">
        <DialogTitle className="sr-only">Struk Transaksi {transaction.invoiceNo}</DialogTitle>
        <DialogDescription className="sr-only">Detail struk pembayaran untuk transaksi {transaction.invoiceNo}</DialogDescription>
        <div className="bg-white border-b border-dashed border-slate-300 p-6 text-center">
          <h2 className="text-lg font-bold text-gray-900">{business.name}</h2>
          {business.address && (
            <p className="text-xs text-slate-500 mt-0.5">{business.address}</p>
          )}
          {business.phone && (
            <p className="text-xs text-slate-500">{business.phone}</p>
          )}
          <Separator className="my-3 border-dashed" />
          <p className="text-xs text-slate-500">
            {formatDate(transaction.date)}
          </p>
          <p className="text-xs font-mono font-bold text-gray-900 mt-0.5">
            {transaction.invoiceNo}
          </p>
        </div>

        <div className="px-6 py-4">
          <div className="space-y-2">
            {transaction.items.map((item) => (
              <div key={item.id} className="flex justify-between text-xs">
                <div className="flex-1">
                  <p className="text-gray-900 font-medium">{item.productName}</p>
                  <p className="text-slate-400">
                    {item.quantity} {item.unit} × {formatRp(item.productPrice)}
                  </p>
                </div>
                <p className="text-gray-900 font-medium ml-4">
                  {formatRp(item.subtotal)}
                </p>
              </div>
            ))}
          </div>

          <Separator className="my-3 border-dashed" />

          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-500">
              <span>Subtotal</span>
              <span>{formatRp(transaction.subtotal)}</span>
            </div>
            {transaction.discount > 0 && discountLabel && (
              <div className="flex justify-between text-red-500">
                <span>{discountLabel}</span>
                <span>- {formatRp(transaction.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-500">
              <span>Pajak {transaction.taxRate}%</span>
              <span>{formatRp(transaction.tax)}</span>
            </div>
            <Separator className="border-dashed !my-2" />
            <div className="flex justify-between text-sm font-bold text-gray-900">
              <span>TOTAL</span>
              <span>{formatRp(transaction.total)}</span>
            </div>
            <Separator className="border-dashed !my-2" />
            <div className="flex justify-between text-slate-500">
              <span>{transaction.paymentMethodName || transaction.paymentType}</span>
              <span>{formatRp(transaction.paidAmount)}</span>
            </div>
            {transaction.changeAmount > 0 && (
              <div className="flex justify-between text-emerald-600 font-medium">
                <span>Kembalian</span>
                <span>{formatRp(transaction.changeAmount)}</span>
              </div>
            )}
            {transaction.isCredit && (
              <div className="flex justify-between text-amber-600 font-medium">
                <span>Status</span>
                <span>PIUTANG</span>
              </div>
            )}
          </div>

          <Separator className="my-3 border-dashed" />

          <p className="text-center text-[10px] text-slate-400 leading-relaxed">
            Terima kasih atas kunjungan Anda!
            <br />
            Barang yang sudah dibeli tidak dapat dikembalikan
          </p>
        </div>

        <div className="px-6 pb-6 flex gap-3">
          <Button
            variant="outline"
            className="flex-1"
            onClick={() => {
              const html = buildReceiptHTML({
                business: business as never,
                transaction,
                settings: {
                  showLogo: business.receiptShowLogo,
                  showAddress: business.receiptShowAddress,
                  showNpwp: business.receiptShowNpwp,
                  paperSize: business.receiptPaperSize,
                },
                cashierName: user?.name,
              })
              printHTML(transaction.invoiceNo, html)
            }}
          >
            <Printer className="mr-2 h-4 w-4" />
            Cetak Struk
          </Button>
          <Button
            className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white"
            onClick={onClose}
          >
            <Check className="mr-2 h-4 w-4" />
            Selesai
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ─── Customer Selector ─────────────────────────────────────────────────────

function CustomerSelector({
  customers,
  selected,
  onSelect,
  onClear,
}: {
  customers: Customer[]
  selected: Customer | null
  onSelect: (c: Customer) => void
  onClear: () => void
}) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    if (!search) return customers
    const q = search.toLowerCase()
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.phone && c.phone.includes(q)) ||
        (c.email && c.email.toLowerCase().includes(q))
    )
  }, [customers, search])

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className="w-full justify-between text-left h-9 text-sm"
        >
          {selected ? (
            <div className="flex items-center gap-2 min-w-0">
              <Users className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              <span className="truncate">{selected.name}</span>
              <Badge variant="secondary" className="text-[10px] px-1.5 shrink-0">
                {selected.points} poin
              </Badge>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-slate-500">
              <Users className="h-3.5 w-3.5 shrink-0" />
              <span>Pilih Pelanggan</span>
            </div>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Cari pelanggan..."
            value={search}
            onValueChange={setSearch}
          />
          <CommandList>
            <CommandEmpty>Belum ada pelanggan</CommandEmpty>
            <CommandGroup>
              {selected && (
                <CommandItem
                  key="clear"
                  onSelect={onClear}
                  className="text-red-600"
                >
                  <X className="mr-2 h-4 w-4" />
                  Hapus Pelanggan
                </CommandItem>
              )}
              {filtered.map((c) => (
                <CommandItem
                  key={c.id}
                  value={c.id}
                  onSelect={() => {
                    onSelect(c)
                    setOpen(false)
                    setSearch('')
                  }}
                >
                  <Users className="mr-2 h-4 w-4 text-slate-400" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm">{c.name}</p>
                    {c.phone && (
                      <p className="text-xs text-slate-400">{c.phone}</p>
                    )}
                  </div>
                  <Badge variant="secondary" className="text-[10px] px-1.5 ml-2">
                    {c.points} poin
                  </Badge>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

// ─── Quick Amount Suggestions ───────────────────────────────────────────────

function QuickAmountButtons({
  amounts,
  onSelect,
}: {
  amounts: number[]
  onSelect: (amount: number) => void
}) {
  return (
    <div className="grid grid-cols-3 gap-1.5">
      {amounts.map((amt) => (
        <Button
          key={amt}
          variant="outline"
          size="sm"
          className="h-8 text-xs font-medium"
          onClick={() => onSelect(amt)}
        >
          {formatRp(amt)}
        </Button>
      ))}
    </div>
  )
}

// ─── Discount Panel ────────────────────────────────────────────────────────

function DiscountPanel({
  discountType,
  discountValue,
  voucherCode,
  appliedVoucher,
  subtotal,
  onDiscountTypeChange,
  onDiscountValueChange,
  onVoucherCodeChange,
  onApplyVoucher,
  onClearDiscount,
  isValidatingVoucher,
}: {
  discountType: DiscountType
  discountValue: number
  voucherCode: string
  appliedVoucher: Voucher | null
  subtotal: number
  onDiscountTypeChange: (type: DiscountType) => void
  onDiscountValueChange: (value: number) => void
  onVoucherCodeChange: (code: string) => void
  onApplyVoucher: () => void
  onClearDiscount: () => void
  isValidatingVoucher: boolean
}) {
  const discountTypeOptions: { value: DiscountType; label: string; icon: React.ReactNode }[] = [
    { value: 'flat', label: 'Rupiah', icon: <Tag className="h-3.5 w-3.5" /> },
    { value: 'percentage', label: 'Persen', icon: <Percent className="h-3.5 w-3.5" /> },
    { value: 'voucher', label: 'Voucher', icon: <Ticket className="h-3.5 w-3.5" /> },
  ]

  // Calculate discount amount for display
  const discountAmount = useMemo(() => {
    if (discountType === 'flat') return Math.min(discountValue, subtotal)
    if (discountType === 'percentage') return Math.min(Math.round(subtotal * (discountValue / 100)), subtotal)
    if (discountType === 'voucher' && appliedVoucher) {
      if (appliedVoucher.type === 'percentage') {
        const amt = Math.round(subtotal * (appliedVoucher.value / 100))
        if (appliedVoucher.maxDiscount && amt > appliedVoucher.maxDiscount) return Math.round(appliedVoucher.maxDiscount)
        return amt
      }
      return Math.min(appliedVoucher.value, subtotal)
    }
    return 0
  }, [discountType, discountValue, appliedVoucher, subtotal])

  const hasDiscount = discountAmount > 0

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-slate-500">Diskon</p>
        {hasDiscount && (
          <button
            onClick={onClearDiscount}
            className="text-[10px] text-red-500 hover:text-red-700 font-medium flex items-center gap-0.5"
          >
            <X className="h-3 w-3" />
            Hapus
          </button>
        )}
      </div>

      {/* Discount type selector */}
      <div className="flex gap-1">
        {discountTypeOptions.map((opt) => (
          <button
            key={opt.value}
            onClick={() => onDiscountTypeChange(opt.value)}
            className={`flex-1 flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors ${
              discountType === opt.value
                ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                : 'border-slate-200 text-slate-500 hover:bg-slate-50'
            }`}
          >
            {opt.icon}
            {opt.label}
          </button>
        ))}
      </div>

      {/* Discount value input */}
      {discountType === 'flat' && (
        <div className="relative">
          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400">
            Rp
          </span>
          <Input
            type="text"
            inputMode="numeric"
            placeholder="0"
            value={discountValue > 0 ? discountValue.toString() : ''}
            onChange={(e) => onDiscountValueChange(parseFloat(e.target.value.replace(/\D/g, '')) || 0)}
            className="h-8 pl-8 text-xs text-right"
          />
        </div>
      )}

      {discountType === 'percentage' && (
        <div className="relative">
          <Input
            type="text"
            inputMode="numeric"
            placeholder="0"
            value={discountValue > 0 ? discountValue.toString() : ''}
            onChange={(e) => {
              const val = parseFloat(e.target.value.replace(/\D/g, '')) || 0
              onDiscountValueChange(Math.min(val, 100))
            }}
            className="h-8 pr-8 text-xs text-right"
          />
          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400">
            %
          </span>
        </div>
      )}

      {discountType === 'voucher' && (
        <div>
          {appliedVoucher ? (
            <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-emerald-800 truncate">{appliedVoucher.code}</p>
                <p className="text-[10px] text-emerald-600 truncate">{appliedVoucher.name}</p>
              </div>
              <Badge className="bg-emerald-600 text-white text-[10px] px-1.5 shrink-0 ml-2">
                -{formatRp(discountAmount)}
              </Badge>
            </div>
          ) : (
            <div className="flex gap-1.5">
              <div className="relative flex-1">
                <Ticket className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <Input
                  type="text"
                  placeholder="Masukkan kode voucher"
                  value={voucherCode}
                  onChange={(e) => onVoucherCodeChange(e.target.value.toUpperCase())}
                  className="h-8 pl-8 text-xs uppercase"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') onApplyVoucher()
                  }}
                />
              </div>
              <Button
                variant="default"
                size="sm"
                className="h-8 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs"
                onClick={onApplyVoucher}
                disabled={!voucherCode.trim() || isValidatingVoucher}
              >
                {isValidatingVoucher ? (
                  <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  'Pakai'
                )}
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Show calculated discount */}
      {hasDiscount && (
        <div className="flex justify-between text-xs text-red-600 font-medium">
          <span>
            {discountType === 'voucher' && appliedVoucher
              ? `${appliedVoucher.name}`
              : discountType === 'percentage'
                ? `Diskon ${discountValue}%`
                : 'Diskon'}
          </span>
          <span>- {formatRp(discountAmount)}</span>
        </div>
      )}
    </div>
  )
}

// ─── Main POS View ──────────────────────────────────────────────────────────

export function POSView() {
  const {
    cart,
    products,
    categories,
    customers,
    paymentMethods,
    business,
    selectedCustomer,
    selectedPaymentMethod,
    posDiscountType,
    posDiscountValue,
    posVoucherCode,
    posAppliedVoucher,
    posTaxRate,
    addToCart,
    removeFromCart,
    updateCartQuantity,
    clearCart,
    getCartSubtotal,
    getCartDiscountAmount,
    getCartTax,
    getCartTotal,
    setSelectedCustomer,
    setSelectedPaymentMethod,
    setPosDiscountType,
    setPosDiscountValue,
    setPosVoucherCode,
    setPosAppliedVoucher,
    setPosTaxRate,
    setProducts,
    setCategories,
    setCustomers,
    setPaymentMethods,
    setLastTransaction,
    navigate,
  } = useAppStore()

  // Local UI state
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [paidAmount, setPaidAmount] = useState('')
  const [receiptOpen, setReceiptOpen] = useState(false)
  const [lastTransaction, setLastTx] = useState<Transaction | null>(null)
  const [mobileCartOpen, setMobileCartOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [animatingProductId, setAnimatingProductId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isCredit, setIsCredit] = useState(false)
  // F&B state
  const [orderType, setOrderType] = useState<'sale' | 'dine_in' | 'takeaway' | 'delivery'>('sale')
  const [selectedTableId, setSelectedTableId] = useState<string>('')
  const [tables, setTables] = useState<{ id: string; name: string; capacity: number; status: string }[]>([])
  const isFnb = business?.businessType === 'fnb'
  const [isValidatingVoucher, setIsValidatingVoucher] = useState(false)

  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Debounce search
  useEffect(() => {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current)
    searchTimerRef.current = setTimeout(() => {
      setDebouncedSearch(searchQuery)
    }, 300)
    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current)
    }
  }, [searchQuery])

  // Fetch data on mount (including business settings for tax rate)
  useEffect(() => {
    async function fetchData() {
      if (!business?.id) return
      setIsLoading(true)
      try {
        const [productsRes, categoriesRes, customersRes, paymentsRes, settingsRes] = await Promise.all([
          fetch(`/api/products?businessId=${business.id}&isActive=true`),
          fetch(`/api/categories?businessId=${business.id}`),
          fetch(`/api/customers?businessId=${business.id}`),
          fetch(`/api/payment-methods?businessId=${business.id}`),
          fetch(`/api/settings?businessId=${business.id}`),
        ])

        const [productsData, categoriesData, customersData, paymentsData, settingsData] = await Promise.all([
          productsRes.json(),
          categoriesRes.json(),
          customersRes.json(),
          paymentsRes.json(),
          settingsRes.ok ? settingsRes.json() : null,
        ])

        setProducts(productsData)
        setCategories(categoriesData)
        setCustomers(customersData)
        setPaymentMethods(paymentsData)

        // Load tax rate from business settings
        if (settingsData?.taxRate !== undefined) {
          setPosTaxRate(settingsData.taxRate)
        }

        // F&B: load tables
        if (settingsData?.businessType === 'fnb') {
          try {
            const tablesRes = await fetch(`/api/tables?businessId=${business.id}`)
            if (tablesRes.ok) {
              const tablesJson = await tablesRes.json()
              setTables(tablesJson.data ?? [])
            }
          } catch {
            /* non-critical */
          }
        }
      } catch (err) {
        console.error('Failed to fetch POS data:', err)
        toast.error('Gagal memuat data produk')
      } finally {
        setIsLoading(false)
      }
    }
    fetchData()
  }, [business?.id, setProducts, setCategories, setCustomers, setPaymentMethods, setPosTaxRate])

  // Filtered products
  const filteredProducts = useMemo(() => {
    let result = products

    if (selectedCategory) {
      result = result.filter((p) => p.categoryId === selectedCategory)
    }

    if (debouncedSearch) {
      const q = debouncedSearch.toLowerCase()
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.sku && p.sku.toLowerCase().includes(q)) ||
          (p.barcode && p.barcode.toLowerCase().includes(q))
      )
    }

    return result
  }, [products, selectedCategory, debouncedSearch])

  // Cart item count
  const cartItemCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  )

  // Cart quantity map
  const cartQtyMap = useMemo(() => {
    const map: Record<string, number> = {}
    for (const item of cart) {
      map[item.product.id] = item.quantity
    }
    return map
  }, [cart])

  // Computations
  const subtotal = getCartSubtotal()
  const discountAmount = getCartDiscountAmount()
  const tax = getCartTax()
  const total = getCartTotal()
  const paidNum = parseFloat(paidAmount) || 0
  const change = Math.max(0, paidNum - total)

  // Quick amount suggestions
  const quickAmounts = useMemo(() => {
    if (total <= 0) return []
    const exact = total
    const roundedUp = Math.ceil(total / 10000) * 10000
    const roundedUp50 = Math.ceil(total / 50000) * 50000
    const roundedUp100 = Math.ceil(total / 100000) * 100000
    const amounts = [exact]
    if (roundedUp !== exact) amounts.push(roundedUp)
    if (roundedUp50 !== roundedUp) amounts.push(roundedUp50)
    if (roundedUp100 !== roundedUp50 && roundedUp100 > total) amounts.push(roundedUp100)
    return amounts.slice(0, 4)
  }, [total])

  // Active payment methods
  const activePaymentMethods = useMemo(
    () => paymentMethods.filter((pm) => pm.isActive),
    [paymentMethods]
  )

  // Auto-select first payment method
  useEffect(() => {
    if (!selectedPaymentMethod && activePaymentMethods.length > 0) {
      setSelectedPaymentMethod(activePaymentMethods[0])
    }
  }, [activePaymentMethods, selectedPaymentMethod, setSelectedPaymentMethod])

  // Handle product add
  const handleAddProduct = useCallback(
    (product: Product) => {
      if (product.isTrackStock) {
        const inCart = cartQtyMap[product.id] || 0
        if (inCart + 1 > product.stock) {
          toast.error(`Stok ${product.name} tidak mencukupi`)
          return
        }
      }
      addToCart(product)
      setAnimatingProductId(product.id)
      setTimeout(() => setAnimatingProductId(null), 300)
    },
    [addToCart, cartQtyMap]
  )

  // Handle voucher validation
  const handleApplyVoucher = useCallback(async () => {
    if (!business?.id || !posVoucherCode.trim()) return
    setIsValidatingVoucher(true)
    try {
      const res = await fetch('/api/vouchers/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId: business.id,
          code: posVoucherCode.trim(),
          subtotal,
        }),
      })
      const data = await res.json()
      if (data.valid) {
        setPosAppliedVoucher(data.voucher)
        toast.success(data.message)
      } else {
        toast.error(data.message || 'Voucher tidak valid')
      }
    } catch {
      toast.error('Gagal memvalidasi voucher')
    } finally {
      setIsValidatingVoucher(false)
    }
  }, [business?.id, posVoucherCode, subtotal, setPosAppliedVoucher])

  // Handle pay
  const handlePay = useCallback(async () => {
    if (cart.length === 0 || !business?.id) return

    if (isCredit && !selectedCustomer) {
      toast.error('Pilih customer terlebih dahulu untuk transaksi piutang')
      return
    }

    const isCash = selectedPaymentMethod?.type === 'cash'
    if (!isCredit && isCash && paidNum < total) {
      toast.error('Jumlah bayar kurang dari total')
      return
    }

    setIsSubmitting(true)
    try {
      const payload: Record<string, unknown> = {
        businessId: business.id,
        items: cart.map((item) => ({
          productId: item.product.id,
          quantity: item.quantity,
        })),
        customerId: selectedCustomer?.id || null,
        paymentType: selectedPaymentMethod?.type || 'cash',
        paymentMethodName: selectedPaymentMethod?.name || null,
        discountType: posDiscountType,
        discountValue: posDiscountType === 'voucher' ? 0 : posDiscountValue,
        discount: discountAmount,
        voucherId: posDiscountType === 'voucher' ? posAppliedVoucher?.id || null : null,
        taxRate: posTaxRate,
        paidAmount: isCredit ? 0 : (isCash ? paidNum : total),
        isCredit,
        orderType: isFnb ? orderType : 'sale',
        tableId: isFnb && orderType === 'dine_in' ? selectedTableId || null : null,
      }

      const res = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'Gagal membuat transaksi')
      }

      const transaction: Transaction = await res.json()
      setLastTransaction(transaction)
      setLastTx(transaction)
      setReceiptOpen(true)
      clearCart()
      setPaidAmount('')
      setIsCredit(false)
      // Reset F&B selection
      if (isFnb) {
        setOrderType('sale')
        if (selectedTableId) {
          // Free up the table
          fetch('/api/tables', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: selectedTableId, status: 'available' }),
          }).catch(() => undefined)
          setSelectedTableId('')
          setTables((prev) => prev.map((t) => (t.id === selectedTableId ? { ...t, status: 'available' } : t)))
        }
      }
      toast.success('Transaksi berhasil!')

      // Refresh products to update stock
      const productsRes = await fetch(`/api/products?businessId=${business.id}&isActive=true`)
      if (productsRes.ok) {
        const productsData = await productsRes.json()
        setProducts(productsData)
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memproses pembayaran')
    } finally {
      setIsSubmitting(false)
    }
  }, [
    cart,
    business?.id,
    selectedCustomer,
    selectedPaymentMethod,
    posDiscountType,
    posDiscountValue,
    posAppliedVoucher,
    posTaxRate,
    discountAmount,
    paidNum,
    total,
    isCredit,
    clearCart,
    setProducts,
    setLastTransaction,
  ])

  // Close receipt and navigate
  const handleReceiptClose = useCallback(() => {
    setReceiptOpen(false)
    setLastTx(null)
  }, [])

  // ─── Shared summary section ──────────────────────────────────────────────
  const summarySection = (
    <div className="space-y-3">
      {/* Discount Panel */}
      {cart.length > 0 && (
        <DiscountPanel
          discountType={posDiscountType}
          discountValue={posDiscountValue}
          voucherCode={posVoucherCode}
          appliedVoucher={posAppliedVoucher}
          subtotal={subtotal}
          onDiscountTypeChange={setPosDiscountType}
          onDiscountValueChange={setPosDiscountValue}
          onVoucherCodeChange={setPosVoucherCode}
          onApplyVoucher={handleApplyVoucher}
          onClearDiscount={() => {
            setPosDiscountType('flat')
            setPosDiscountValue(0)
            setPosVoucherCode('')
            setPosAppliedVoucher(null)
          }}
          isValidatingVoucher={isValidatingVoucher}
        />
      )}

      {/* Summary lines */}
      <div className="space-y-1.5">
        <div className="flex justify-between text-sm">
          <span className="text-slate-500">Subtotal</span>
          <span className="font-medium text-gray-900">{formatRp(subtotal)}</span>
        </div>

        {discountAmount > 0 && (
          <div className="flex justify-between text-sm text-red-600">
            <span>
              {posDiscountType === 'voucher' && posAppliedVoucher
                ? `Voucher ${posAppliedVoucher.code}`
                : posDiscountType === 'percentage'
                  ? `Diskon ${posDiscountValue}%`
                  : 'Diskon'}
            </span>
            <span className="font-medium">- {formatRp(discountAmount)}</span>
          </div>
        )}

        <div className="flex justify-between text-sm">
          <span className="text-slate-500">Pajak {posTaxRate}%</span>
          <span className="font-medium text-gray-900">{formatRp(tax)}</span>
        </div>

        <Separator />

        <div className="flex justify-between items-baseline">
          <span className="text-base font-semibold text-gray-900">Total</span>
          <span className="text-xl font-bold text-emerald-700">
            {formatRp(total)}
          </span>
        </div>
      </div>
    </div>
  )

  // ─── Render ────────────────────────────────────────────────────────────

  return (
    <div className="flex h-full bg-white">
      {/* ═══ LEFT PANEL: Product Selection ═══ */}
      <section className="flex flex-1 flex-col min-w-0 lg:w-[65%]">
        {/* Top Bar */}
        <div className="border-b bg-white px-3 py-3 md:px-5 md:py-4">
          <div className="flex items-center gap-3">
            {/* Back button */}
            <Button
              variant="ghost"
              size="icon"
              className="shrink-0"
              onClick={() => navigate('dashboard')}
              aria-label="Kembali"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>

            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                placeholder="Cari produk, SKU, atau barcode..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-10 bg-slate-50 border-slate-200 focus:bg-white"
              />
            </div>

            {/* Mobile cart toggle */}
            <Button
              variant="outline"
              className="relative lg:hidden shrink-0"
              onClick={() => setMobileCartOpen(true)}
            >
              <ShoppingCart className="h-4 w-4" />
              {cartItemCount > 0 && (
                <Badge className="absolute -top-1.5 -right-1.5 h-5 w-5 flex items-center justify-center p-0 text-[10px] bg-emerald-600 text-white">
                  {cartItemCount}
                </Badge>
              )}
            </Button>
          </div>

          {/* Category filter */}
          <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            <button
              onClick={() => setSelectedCategory(null)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                selectedCategory === null
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Semua
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() =>
                  setSelectedCategory(selectedCategory === cat.id ? null : cat.id)
                }
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  selectedCategory === cat.id
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Product Grid */}
        <div className="flex-1 overflow-y-auto p-3 md:p-4">
          {isLoading ? (
            <div className="flex items-center justify-center h-full">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-20">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
                <Package className="h-8 w-8 text-slate-400" />
              </div>
              <p className="mt-4 text-base font-medium text-slate-600">
                Belum ada produk
              </p>
              <p className="mt-1 text-sm text-slate-400">
                {searchQuery
                  ? 'Tidak ada produk yang cocok dengan pencarian'
                  : 'Tambahkan produk di halaman Produk'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  cartQty={cartQtyMap[product.id] || 0}
                  onAdd={() => handleAddProduct(product)}
                  isAnimating={animatingProductId === product.id}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ═══ RIGHT PANEL: Cart & Payment (desktop) ═══ */}
      <aside className="hidden lg:flex w-[35%] flex-col border-l bg-slate-50">
        {/* Cart Header */}
        <div className="flex items-center justify-between border-b bg-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100">
              <ShoppingCart className="h-4 w-4 text-emerald-700" />
            </div>
            <h2 className="text-base font-semibold text-gray-900">Keranjang</h2>
            {cartItemCount > 0 && (
              <Badge className="bg-emerald-600 text-white text-[11px] px-1.5">
                {cartItemCount} item
              </Badge>
            )}
          </div>
          {cart.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="text-xs text-slate-400 hover:text-red-500"
              onClick={clearCart}
            >
              <Trash2 className="mr-1 h-3.5 w-3.5" />
              Hapus Semua
            </Button>
          )}
        </div>

        {/* Cart Items */}
        <ScrollArea className="flex-1 px-5 max-h-[55vh]">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <ShoppingCart className="h-10 w-10 text-slate-300" />
              <p className="mt-3 text-sm text-slate-500">Keranjang kosong</p>
              <p className="mt-1 text-xs text-slate-400">
                Klik produk untuk menambahkan
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {cart.map((item) => (
                <CartItemRow
                  key={item.product.id}
                  item={item}
                  onDecrease={() =>
                    updateCartQuantity(item.product.id, item.quantity - 1)
                  }
                  onIncrease={() => handleAddProduct(item.product)}
                  onRemove={() => removeFromCart(item.product.id)}
                />
              ))}
            </div>
          )}
        </ScrollArea>

        {/* Cart Summary & Payment */}
        <div className="border-t bg-white px-5 py-4 space-y-3">
          {/* Customer Selector */}
          <CustomerSelector
            customers={customers}
            selected={selectedCustomer}
            onSelect={setSelectedCustomer}
            onClear={() => setSelectedCustomer(null)}
          />

          {/* F&B: Order Type & Table */}
          {isFnb && (
            <FnBOrderControls
              orderType={orderType}
              onOrderTypeChange={setOrderType}
              tables={tables}
              selectedTableId={selectedTableId}
              onTableChange={(id) => {
                setSelectedTableId(id)
                if (id) {
                  fetch('/api/tables', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ id, status: 'occupied' }),
                  }).catch(() => undefined)
                }
              }}
            />
          )}

          {/* Payment Method */}
          {activePaymentMethods.length > 0 && (
            <div>
              <p className="text-xs font-medium text-slate-500 mb-2">
                Metode Pembayaran
              </p>
              <div className="flex flex-wrap gap-1.5">
                {activePaymentMethods.map((pm) => (
                  <Button
                    key={pm.id}
                    variant={
                      selectedPaymentMethod?.id === pm.id ? 'default' : 'outline'
                    }
                    size="sm"
                    className={`text-xs h-8 ${
                      selectedPaymentMethod?.id === pm.id
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : ''
                    }`}
                    onClick={() => setSelectedPaymentMethod(pm)}
                  >
                    {pm.type === 'cash' && '💰 '}
                    {pm.type === 'digital' && '📱 '}
                    {pm.type === 'edc' && '💳 '}
                    {pm.name}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {/* Piutang Checkbox */}
          <div className="flex items-center gap-2 py-1">
            <Checkbox
              id="is-credit-desktop"
              checked={isCredit}
              onCheckedChange={(checked) => {
                setIsCredit(checked === true)
                if (checked) {
                  setSelectedPaymentMethod(activePaymentMethods.find(pm => pm.type === 'cash') || activePaymentMethods[0] || null)
                }
              }}
              className="data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600"
            />
            <Label htmlFor="is-credit-desktop" className="text-sm font-medium text-amber-700 cursor-pointer select-none flex items-center gap-1.5">
              <span className="inline-block h-2 w-2 rounded-full bg-amber-400" />
              Piutang (Receivables)
            </Label>
          </div>

          {summarySection}

          {/* Cash payment fields */}
          {selectedPaymentMethod?.type === 'cash' && cart.length > 0 && !isCredit && (
            <div className="space-y-2.5">
              <div>
                <p className="text-xs font-medium text-slate-500 mb-1.5">
                  Jumlah Bayar
                </p>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">
                    Rp
                  </span>
                  <Input
                    type="text"
                    inputMode="numeric"
                    placeholder="0"
                    value={paidAmount}
                    onChange={(e) =>
                      setPaidAmount(e.target.value.replace(/\D/g, ''))
                    }
                    className="pl-9 h-11 text-base font-semibold text-right"
                  />
                </div>
              </div>

              {/* Quick amounts */}
              {quickAmounts.length > 0 && (
                <QuickAmountButtons
                  amounts={quickAmounts}
                  onSelect={(amt) => setPaidAmount(amt.toString())}
                />
              )}

              {/* Change */}
              {paidNum > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Kembalian</span>
                  <span
                    className={`font-semibold ${
                      change > 0 ? 'text-emerald-600' : 'text-red-500'
                    }`}
                  >
                    {formatRp(change)}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Pay button */}
          <Button
            className="w-full h-12 text-base font-bold bg-emerald-600 hover:bg-emerald-700 text-white disabled:bg-slate-200 disabled:text-slate-400"
            disabled={cart.length === 0 || isSubmitting}
            onClick={handlePay}
          >
            {isSubmitting ? (
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              <>
                {cart.length === 0 ? (
                  'Keranjang Kosong'
                ) : (
                  <>
                    {isCredit && (
                      <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded text-xs font-medium mr-1">PIUTANG</span>
                    )}
                    <Check className="mr-2 h-5 w-5" />
                    BAYAR {formatRp(total)}
                  </>
                )}
              </>
            )}
          </Button>
        </div>
      </aside>

      {/* ═══ MOBILE CART DRAWER ═══ */}
      <Drawer open={mobileCartOpen} onOpenChange={setMobileCartOpen}>
        <DrawerContent className="max-h-[90vh]">
          <DrawerHeader className="border-b px-4 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <DrawerTitle className="text-base">
                  Keranjang
                  {cartItemCount > 0 && (
                    <Badge className="ml-2 bg-emerald-600 text-white text-[11px] px-1.5">
                      {cartItemCount} item
                    </Badge>
                  )}
                </DrawerTitle>
              </div>
              {cart.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs text-slate-400 hover:text-red-500"
                  onClick={clearCart}
                >
                  <Trash2 className="mr-1 h-3.5 w-3.5" />
                  Hapus Semua
                </Button>
              )}
            </div>
            <DrawerDescription className="sr-only">
              Daftar produk dalam keranjang belanja
            </DrawerDescription>
          </DrawerHeader>

          {/* Mobile cart content */}
          <div className="flex flex-col overflow-hidden px-4 pb-4 pt-2">
            <ScrollArea className="flex-1 max-h-[25vh]">
              {cart.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <ShoppingCart className="h-10 w-10 text-slate-300" />
                  <p className="mt-3 text-sm text-slate-500">Keranjang kosong</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {cart.map((item) => (
                    <CartItemRow
                      key={item.product.id}
                      item={item}
                      onDecrease={() =>
                        updateCartQuantity(item.product.id, item.quantity - 1)
                      }
                      onIncrease={() => handleAddProduct(item.product)}
                      onRemove={() => removeFromCart(item.product.id)}
                    />
                  ))}
                </div>
              )}
            </ScrollArea>

            {/* Mobile summary & payment */}
            <div className="mt-3 space-y-3">
              <CustomerSelector
                customers={customers}
                selected={selectedCustomer}
                onSelect={setSelectedCustomer}
                onClear={() => setSelectedCustomer(null)}
              />

              {/* F&B: Order Type & Table */}
              {isFnb && (
                <FnBOrderControls
                  orderType={orderType}
                  onOrderTypeChange={setOrderType}
                  tables={tables}
                  selectedTableId={selectedTableId}
                  onTableChange={(id) => {
                    setSelectedTableId(id)
                    if (id) {
                      fetch('/api/tables', {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ id, status: 'occupied' }),
                      }).catch(() => undefined)
                    }
                  }}
                />
              )}

              {/* Payment Method */}
              {activePaymentMethods.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-slate-500 mb-2">
                    Metode Pembayaran
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {activePaymentMethods.map((pm) => (
                      <Button
                        key={pm.id}
                        variant={
                          selectedPaymentMethod?.id === pm.id
                            ? 'default'
                            : 'outline'
                        }
                        size="sm"
                        className={`text-xs h-8 ${
                          selectedPaymentMethod?.id === pm.id
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                            : ''
                        }`}
                        onClick={() => setSelectedPaymentMethod(pm)}
                      >
                        {pm.name}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {/* Piutang Checkbox (Mobile) */}
              <div className="flex items-center gap-2 py-1">
                <Checkbox
                  id="is-credit-mobile"
                  checked={isCredit}
                  onCheckedChange={(checked) => {
                    setIsCredit(checked === true)
                    if (checked) {
                      setSelectedPaymentMethod(activePaymentMethods.find(pm => pm.type === 'cash') || activePaymentMethods[0] || null)
                    }
                  }}
                  className="data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600"
                />
                <Label htmlFor="is-credit-mobile" className="text-sm font-medium text-amber-700 cursor-pointer select-none flex items-center gap-1.5">
                  <span className="inline-block h-2 w-2 rounded-full bg-amber-400" />
                  Piutang (Receivables)
                </Label>
              </div>

              {summarySection}

              {selectedPaymentMethod?.type === 'cash' && cart.length > 0 && !isCredit && (
                <div className="space-y-2">
                  <div>
                    <p className="text-xs font-medium text-slate-500 mb-1">
                      Jumlah Bayar
                    </p>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">
                        Rp
                      </span>
                      <Input
                        type="text"
                        inputMode="numeric"
                        placeholder="0"
                        value={paidAmount}
                        onChange={(e) =>
                          setPaidAmount(e.target.value.replace(/\D/g, ''))
                        }
                        className="pl-9 h-10 text-base font-semibold text-right"
                      />
                    </div>
                  </div>
                  {quickAmounts.length > 0 && (
                    <QuickAmountButtons
                      amounts={quickAmounts}
                      onSelect={(amt) => setPaidAmount(amt.toString())}
                    />
                  )}
                  {paidNum > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500">Kembalian</span>
                      <span
                        className={`font-semibold ${
                          change > 0 ? 'text-emerald-600' : 'text-red-500'
                        }`}
                      >
                        {formatRp(change)}
                      </span>
                    </div>
                  )}
                </div>
              )}

              <DrawerFooter className="p-0">
                <Button
                  className="w-full h-12 text-base font-bold bg-emerald-600 hover:bg-emerald-700 text-white disabled:bg-slate-200 disabled:text-slate-400"
                  disabled={cart.length === 0 || isSubmitting}
                  onClick={() => {
                    setMobileCartOpen(false)
                    handlePay()
                  }}
                >
                  {isSubmitting ? (
                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  ) : cart.length === 0 ? (
                    'Keranjang Kosong'
                  ) : (
                    <>
                      {isCredit && (
                        <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded text-xs font-medium mr-1">PIUTANG</span>
                      )}
                      <Check className="mr-2 h-5 w-5" />
                      BAYAR {formatRp(total)}
                    </>
                  )}
                </Button>
              </DrawerFooter>
            </div>
          </div>
        </DrawerContent>
      </Drawer>

      {/* ═══ RECEIPT MODAL ═══ */}
      {lastTransaction && business && (
        <ReceiptModal
          transaction={lastTransaction}
          business={{
            name: business.name,
            address: business.address,
            phone: business.phone,
            taxId: business.taxId,
            footerText: business.footerText,
            logo: business.logo,
            receiptShowLogo: business.receiptShowLogo,
            receiptShowAddress: business.receiptShowAddress,
            receiptShowNpwp: business.receiptShowNpwp,
            receiptPaperSize: business.receiptPaperSize,
          }}
          onClose={handleReceiptClose}
        />
      )}
    </div>
  )
}