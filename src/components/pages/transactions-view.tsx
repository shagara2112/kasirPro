'use client'

import { useEffect, useMemo, useState } from 'react'
import { format } from 'date-fns'
import { id as idLocale } from 'date-fns/locale'
import { toast } from 'sonner'
import {
  Search,
  CalendarDays,
  ShoppingCart,
  TrendingUp,
  Receipt,
  Eye,
  Ban,
  Loader2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Filter,
  X,
  AlertTriangle,
  Clock,
  CheckCircle2,
  XCircle,
  Pencil,
  RotateCcw,
  Undo2,
  Printer,
} from 'lucide-react'

import { useAppStore } from '@/store/app-store'
import type { Transaction, TransactionReturn } from '@/lib/types'
import { useIsMobile } from '@/hooks/use-mobile'
import { buildReceiptHTML } from '@/lib/receipt'
import { printHTML } from '@/lib/export'

import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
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
} from '@/components/ui/drawer'

// ── Helpers ──────────────────────────────────────────────────────────────────

const ITEMS_PER_PAGE = 10

const formatCurrency = (amount: number): string =>
  `Rp ${new Intl.NumberFormat('id-ID').format(amount)}`

function formatDate(dateStr: string): string {
  return format(new Date(dateStr), 'd MMM yyyy, HH:mm', { locale: idLocale })
}

function formatDateShort(dateStr: string): string {
  return format(new Date(dateStr), 'dd/MM/yyyy', { locale: idLocale })
}

function getPaymentLabel(type: string): string {
  const labels: Record<string, string> = {
    cash: 'Tunai',
    card: 'Kartu',
    qris: 'QRIS',
    transfer: 'Transfer',
    ewallet: 'E-Wallet',
    credit: 'Piutang',
  }
  return labels[type.toLowerCase()] ?? type
}

function getStatusBadge(status: string) {
  switch (status) {
    case 'completed':
      return (
        <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-0 dark:bg-emerald-900/30 dark:text-emerald-400">
          <CheckCircle2 className="mr-1 h-3 w-3" />
          Selesai
        </Badge>
      )
    case 'void':
      return (
        <Badge className="bg-red-100 text-red-700 hover:bg-red-100 border-0 dark:bg-red-900/30 dark:text-red-400">
          <XCircle className="mr-1 h-3 w-3" />
          Batal
        </Badge>
      )
    case 'pending':
      return (
        <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-0 dark:bg-amber-900/30 dark:text-amber-400">
          <Clock className="mr-1 h-3 w-3" />
          Pending
        </Badge>
      )
    default:
      return <Badge variant="secondary">{status}</Badge>
  }
}

type StatusFilter = 'all' | 'completed' | 'void' | 'pending'

const PAYMENT_OPTIONS = [
  { value: 'cash', label: 'Tunai' },
  { value: 'card', label: 'Kartu' },
  { value: 'qris', label: 'QRIS' },
  { value: 'transfer', label: 'Transfer' },
  { value: 'ewallet', label: 'E-Wallet' },
  { value: 'credit', label: 'Piutang' },
]

function isFullyRefunded(t: Transaction): boolean {
  return t.refundAmount > 0 && t.refundAmount >= t.total
}

function getRefundBadge(t: Transaction) {
  if (!t.refundAmount || t.refundAmount <= 0) return null
  const full = isFullyRefunded(t)
  return (
    <Badge
      className={
        full
          ? 'bg-blue-100 text-blue-700 hover:bg-blue-100 border-0 dark:bg-blue-900/30 dark:text-blue-400'
          : 'bg-cyan-100 text-cyan-700 hover:bg-cyan-100 border-0 dark:bg-cyan-900/30 dark:text-cyan-400'
      }
    >
      <Undo2 className="mr-1 h-3 w-3" />
      {full ? 'Diretur' : 'Diretur Sebagian'}
    </Badge>
  )
}

// ── Skeleton Components ────────────────────────────────────────────────────────

function StatsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {Array.from({ length: 3 }).map((_, i) => (
        <Card key={i}>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-6 w-32" />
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

// ── Transaction Detail Dialog (Receipt Style) ─────────────────────────────────

function TransactionDetailDialog({
  transaction,
  open,
  onOpenChange,
  onVoid,
  onEdit,
  onReturn,
  onPrint,
  voiding,
}: {
  transaction: Transaction | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onVoid: (id: string) => void
  onEdit: (tx: Transaction) => void
  onReturn: (tx: Transaction) => void
  onPrint: (tx: Transaction) => void
  voiding: boolean
}) {
  if (!transaction) return null

  const isVoid = transaction.status === 'void'
  const fullyRefunded = isFullyRefunded(transaction)
  const canModify = !isVoid
  const returns: TransactionReturn[] = transaction.returns ?? []

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Receipt className="h-5 w-5 text-emerald-600" />
            Detail Transaksi
          </DialogTitle>
          <DialogDescription>
            {transaction.invoiceNo}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Receipt Header */}
          <div className="rounded-lg border bg-muted/30 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">No. Invoice</span>
              <span className="text-sm font-mono font-semibold">{transaction.invoiceNo}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">Tanggal</span>
              <span className="text-sm">{formatDate(transaction.date)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">Pelanggan</span>
              <span className="text-sm">{transaction.customer?.name ?? 'Umum'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">Metode Bayar</span>
              <span className="text-sm">{getPaymentLabel(transaction.paymentType)}</span>
            </div>
            {transaction.outlet && (
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-muted-foreground">Outlet</span>
                <span className="text-sm">{transaction.outlet.name}</span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">Status</span>
              <div className="flex items-center gap-1">
                {getStatusBadge(transaction.status)}
                {getRefundBadge(transaction)}
              </div>
            </div>
          </div>

          {/* Items */}
          <div>
            <h4 className="mb-2 text-sm font-semibold">Item Pembelian</h4>
            <div className="rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Produk</TableHead>
                    <TableHead className="text-center">Qty</TableHead>
                    <TableHead className="text-right">Harga</TableHead>
                    <TableHead className="text-right">Subtotal</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transaction.items.map((item) => {
                    const retQty = (item.returnItems ?? []).reduce((s, r) => s + r.quantity, 0)
                    return (
                      <TableRow key={item.id}>
                        <TableCell className="font-medium text-sm">
                          {item.productName}
                          {retQty > 0 && (
                            <span className="ml-1 text-xs text-cyan-600">
                              (diretur {retQty})
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-center text-sm">
                          {item.quantity} {item.unit}
                        </TableCell>
                        <TableCell className="text-right text-sm">
                          {formatCurrency(item.productPrice)}
                        </TableCell>
                        <TableCell className="text-right text-sm font-medium">
                          {formatCurrency(item.subtotal)}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          </div>

          {/* Summary */}
          <div className="rounded-lg border bg-muted/30 p-4 space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{formatCurrency(transaction.subtotal)}</span>
            </div>
            {transaction.discount > 0 && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Diskon</span>
                <span className="text-red-600">-{formatCurrency(transaction.discount)}</span>
              </div>
            )}
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Pajak ({transaction.taxRate || 11}%)</span>
              <span>{formatCurrency(transaction.tax)}</span>
            </div>
            <Separator />
            <div className="flex items-center justify-between text-sm font-bold">
              <span>Total</span>
              <span>{formatCurrency(transaction.total)}</span>
            </div>
            {transaction.refundAmount > 0 && (
              <>
                <div className="flex items-center justify-between text-sm text-cyan-700 dark:text-cyan-400">
                  <span>Refund (Retur)</span>
                  <span>-{formatCurrency(transaction.refundAmount)}</span>
                </div>
                <Separator />
                <div className="flex items-center justify-between text-sm font-bold">
                  <span>Total Bersih</span>
                  <span>{formatCurrency(Math.max(0, transaction.total - transaction.refundAmount))}</span>
                </div>
              </>
            )}
            <Separator />
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Dibayar</span>
              <span>{formatCurrency(transaction.paidAmount)}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Kembalian</span>
              <span>{formatCurrency(transaction.changeAmount)}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Keuntungan</span>
              <span className="font-medium text-emerald-600">{formatCurrency(transaction.profit)}</span>
            </div>
          </div>

          {transaction.note && (
            <div className="rounded-lg border p-3">
              <p className="text-xs font-medium text-muted-foreground mb-1">Catatan</p>
              <p className="text-sm whitespace-pre-wrap">{transaction.note}</p>
            </div>
          )}

          {/* Refund history */}
          {returns.length > 0 && (
            <div className="rounded-lg border p-3 space-y-2">
              <p className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                <Undo2 className="h-3.5 w-3.5" />
                Riwayat Retur ({returns.length})
              </p>
              {returns.map((r) => (
                <div key={r.id} className="flex items-start justify-between gap-2 text-xs border-t pt-2">
                  <div className="min-w-0">
                    <p className="font-mono font-medium">{r.returnNo}</p>
                    <p className="text-muted-foreground">{formatDate(r.date)}</p>
                    {r.refundReason && (
                      <p className="text-muted-foreground italic">"{r.refundReason}"</p>
                    )}
                  </div>
                  <span className="font-semibold text-cyan-700 dark:text-cyan-400 shrink-0">
                    -{formatCurrency(r.refundAmount)}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Action buttons */}
          {canModify && (
            <div className="space-y-2">
              <div className="grid grid-cols-3 gap-2">
                <Button
                  variant="outline"
                  className="gap-2"
                  onClick={() => onEdit(transaction)}
                >
                  <Pencil className="h-4 w-4" />
                  Edit
                </Button>
                <Button
                  variant="outline"
                  className="gap-2"
                  onClick={() => onReturn(transaction)}
                  disabled={fullyRefunded}
                >
                  <RotateCcw className="h-4 w-4" />
                  Retur
                </Button>
                <Button
                  variant="outline"
                  className="gap-2"
                  onClick={() => onPrint(transaction)}
                >
                  <Printer className="h-4 w-4" />
                  Cetak
                </Button>
              </div>
              <Button
                variant="destructive"
                className="w-full gap-2"
                onClick={() => onVoid(transaction.id)}
                disabled={voiding}
              >
                {voiding ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Ban className="h-4 w-4" />
                )}
                Batalkan Transaksi
              </Button>
            </div>
          )}
          {!canModify && (
            <Button
              variant="outline"
              className="w-full gap-2"
              onClick={() => onPrint(transaction)}
            >
              <Printer className="h-4 w-4" />
              Cetak Struk
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ── Mobile Transaction Detail Drawer ──────────────────────────────────────────

function TransactionDetailDrawer({
  transaction,
  open,
  onOpenChange,
  onVoid,
  onEdit,
  onReturn,
  onPrint,
  voiding,
}: {
  transaction: Transaction | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onVoid: (id: string) => void
  onEdit: (tx: Transaction) => void
  onReturn: (tx: Transaction) => void
  onPrint: (tx: Transaction) => void
  voiding: boolean
}) {
  if (!transaction) return null

  const isVoid = transaction.status === 'void'
  const fullyRefunded = isFullyRefunded(transaction)
  const canModify = !isVoid
  const returns: TransactionReturn[] = transaction.returns ?? []

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <div className="mx-auto w-full max-w-lg">
          <DrawerHeader className="text-left">
            <DrawerTitle className="flex items-center gap-2">
              <Receipt className="h-5 w-5 text-emerald-600" />
              Detail Transaksi
            </DrawerTitle>
            <DrawerDescription>{transaction.invoiceNo}</DrawerDescription>
          </DrawerHeader>

          <div className="space-y-4 px-4 pb-8">
            {/* Receipt Header */}
            <div className="rounded-lg border bg-muted/30 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-muted-foreground">No. Invoice</span>
                <span className="text-sm font-mono font-semibold">{transaction.invoiceNo}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-muted-foreground">Tanggal</span>
                <span className="text-sm">{formatDate(transaction.date)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-muted-foreground">Pelanggan</span>
                <span className="text-sm">{transaction.customer?.name ?? 'Umum'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-muted-foreground">Metode Bayar</span>
                <span className="text-sm">{getPaymentLabel(transaction.paymentType)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-muted-foreground">Status</span>
                <div className="flex items-center gap-1">
                  {getStatusBadge(transaction.status)}
                  {getRefundBadge(transaction)}
                </div>
              </div>
            </div>

            {/* Items */}
            <div>
              <h4 className="mb-2 text-sm font-semibold">Item Pembelian</h4>
              <div className="space-y-2">
                {transaction.items.map((item) => {
                  const retQty = (item.returnItems ?? []).reduce((s, r) => s + r.quantity, 0)
                  return (
                    <div key={item.id} className="rounded-lg border p-3 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">{item.productName}</span>
                        <span className="text-sm font-medium">{formatCurrency(item.subtotal)}</span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>{formatCurrency(item.productPrice)} / {item.unit}</span>
                        <span>
                          × {item.quantity}
                          {retQty > 0 && (
                            <span className="ml-1 text-cyan-600">(retur {retQty})</span>
                          )}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Summary */}
            <div className="rounded-lg border bg-muted/30 p-4 space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatCurrency(transaction.subtotal)}</span>
              </div>
              {transaction.discount > 0 && (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Diskon</span>
                  <span className="text-red-600">-{formatCurrency(transaction.discount)}</span>
                </div>
              )}
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Pajak ({transaction.taxRate || 11}%)</span>
                <span>{formatCurrency(transaction.tax)}</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between text-sm font-bold">
                <span>Total</span>
                <span>{formatCurrency(transaction.total)}</span>
              </div>
              {transaction.refundAmount > 0 && (
                <>
                  <div className="flex items-center justify-between text-sm text-cyan-700 dark:text-cyan-400">
                    <span>Refund (Retur)</span>
                    <span>-{formatCurrency(transaction.refundAmount)}</span>
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between text-sm font-bold">
                    <span>Total Bersih</span>
                    <span>{formatCurrency(Math.max(0, transaction.total - transaction.refundAmount))}</span>
                  </div>
                </>
              )}
              <Separator />
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Dibayar</span>
                <span>{formatCurrency(transaction.paidAmount)}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Kembalian</span>
                <span>{formatCurrency(transaction.changeAmount)}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Keuntungan</span>
                <span className="font-medium text-emerald-600">{formatCurrency(transaction.profit)}</span>
              </div>
            </div>

            {transaction.note && (
              <div className="rounded-lg border p-3">
                <p className="text-xs font-medium text-muted-foreground mb-1">Catatan</p>
                <p className="text-sm whitespace-pre-wrap">{transaction.note}</p>
              </div>
            )}

            {/* Refund history */}
            {returns.length > 0 && (
              <div className="rounded-lg border p-3 space-y-2">
                <p className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                  <Undo2 className="h-3.5 w-3.5" />
                  Riwayat Retur ({returns.length})
                </p>
                {returns.map((r) => (
                  <div key={r.id} className="flex items-start justify-between gap-2 text-xs border-t pt-2">
                    <div className="min-w-0">
                      <p className="font-mono font-medium">{r.returnNo}</p>
                      <p className="text-muted-foreground">{formatDate(r.date)}</p>
                      {r.refundReason && (
                        <p className="text-muted-foreground italic">"{r.refundReason}"</p>
                      )}
                    </div>
                    <span className="font-semibold text-cyan-700 dark:text-cyan-400 shrink-0">
                      -{formatCurrency(r.refundAmount)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {canModify && (
              <div className="space-y-2">
                <div className="grid grid-cols-3 gap-2">
                  <Button variant="outline" className="gap-2" onClick={() => onEdit(transaction)}>
                    <Pencil className="h-4 w-4" />
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    className="gap-2"
                    onClick={() => onReturn(transaction)}
                    disabled={fullyRefunded}
                  >
                    <RotateCcw className="h-4 w-4" />
                    Retur
                  </Button>
                  <Button variant="outline" className="gap-2" onClick={() => onPrint(transaction)}>
                    <Printer className="h-4 w-4" />
                    Cetak
                  </Button>
                </div>
                <Button
                  variant="destructive"
                  className="w-full gap-2"
                  onClick={() => onVoid(transaction.id)}
                  disabled={voiding}
                >
                  {voiding ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Ban className="h-4 w-4" />
                  )}
                  Batalkan Transaksi
                </Button>
              </div>
            )}
            {!canModify && (
              <Button variant="outline" className="w-full gap-2" onClick={() => onPrint(transaction)}>
                <Printer className="h-4 w-4" />
                Cetak Struk
              </Button>
            )}
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  )
}

// ── Edit Transaction Dialog ───────────────────────────────────────────────────

function EditTransactionDialog({
  transaction,
  open,
  onOpenChange,
  note,
  setNote,
  paymentType,
  setPaymentType,
  paymentMethodName,
  setPaymentMethodName,
  onConfirm,
  saving,
}: {
  transaction: Transaction | null
  open: boolean
  onOpenChange: (open: boolean) => void
  note: string
  setNote: (v: string) => void
  paymentType: string
  setPaymentType: (v: string) => void
  paymentMethodName: string
  setPaymentMethodName: (v: string) => void
  onConfirm: () => void
  saving: boolean
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Pencil className="h-5 w-5 text-emerald-600" />
            Edit Transaksi
          </DialogTitle>
          <DialogDescription>
            {transaction?.invoiceNo}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Metode Pembayaran</label>
            <Select value={paymentType} onValueChange={setPaymentType}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAYMENT_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">
              Nama Metode Bayar <span className="text-muted-foreground">(opsional)</span>
            </label>
            <Input
              placeholder="Mis. GoPay, BCA Debit, dll."
              value={paymentMethodName}
              onChange={(e) => setPaymentMethodName(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Catatan</label>
            <Textarea
              placeholder="Tambahkan catatan untuk transaksi ini..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
              Batal
            </Button>
            <Button onClick={onConfirm} disabled={saving} className="gap-2">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ── Return Transaction Dialog ─────────────────────────────────────────────────

function ReturnTransactionDialog({
  transaction,
  open,
  onOpenChange,
  qtys,
  setQty,
  reason,
  setReason,
  totalRefund,
  selectedCount,
  onConfirm,
  submitting,
}: {
  transaction: Transaction | null
  open: boolean
  onOpenChange: (open: boolean) => void
  qtys: Record<string, number>
  setQty: (id: string, qty: number) => void
  reason: string
  setReason: (v: string) => void
  totalRefund: number
  selectedCount: number
  onConfirm: () => void
  submitting: boolean
}) {
  if (!transaction) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <RotateCcw className="h-5 w-5 text-cyan-600" />
            Retur / Refund
          </DialogTitle>
          <DialogDescription>
            Pilih item yang diretur. Stok akan dikembalikan dan uang direfund proporsional.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Already refunded notice */}
          {transaction.refundAmount > 0 && (
            <div className="rounded-lg border border-cyan-200 bg-cyan-50 p-3 text-xs text-cyan-800 dark:border-cyan-900 dark:bg-cyan-950/30 dark:text-cyan-300">
              Sudah direfund sebelumnya: <strong>{formatCurrency(transaction.refundAmount)}</strong>
              {' · '}Sisa yang bisa direfund: <strong>{formatCurrency(Math.max(0, transaction.total - transaction.refundAmount))}</strong>
            </div>
          )}

          {/* Items with quantity selectors */}
          <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
            {transaction.items.map((item) => {
              const already = (item.returnItems ?? []).reduce((s, r) => s + r.quantity, 0)
              const remaining = Math.max(0, item.quantity - already)
              const unitPrice = item.quantity > 0 ? item.subtotal / item.quantity : 0
              const qty = qtys[item.id] || 0
              const disabled = remaining <= 0
              return (
                <div
                  key={item.id}
                  className={`rounded-lg border p-3 ${disabled ? 'opacity-50' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{item.productName}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatCurrency(item.productPrice)} / {item.unit}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs text-muted-foreground">Dibeli</p>
                      <p className="text-sm font-medium">
                        {item.quantity} {item.unit}
                      </p>
                    </div>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-xs text-muted-foreground">
                      Sisa bisa diretur:{' '}
                      <strong className={remaining > 0 ? 'text-cyan-700 dark:text-cyan-400' : ''}>
                        {remaining} {item.unit}
                      </strong>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-7 w-7"
                        disabled={disabled || qty <= 0}
                        onClick={() => setQty(item.id, Math.max(0, qty - 1))}
                      >
                        –
                      </Button>
                      <Input
                        type="number"
                        min={0}
                        max={remaining}
                        value={qty}
                        onChange={(e) => {
                          const v = parseInt(e.target.value || '0', 10)
                          if (Number.isFinite(v)) {
                            setQty(item.id, Math.max(0, Math.min(remaining, v)))
                          }
                        }}
                        disabled={disabled}
                        className="h-7 w-14 text-center"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-7 w-7"
                        disabled={disabled || qty >= remaining}
                        onClick={() => setQty(item.id, Math.min(remaining, qty + 1))}
                      >
                        +
                      </Button>
                    </div>
                  </div>
                  {qty > 0 && (
                    <p className="mt-1.5 text-right text-xs font-medium text-cyan-700 dark:text-cyan-400">
                      Refund: {formatCurrency(Math.round(unitPrice * qty))}
                    </p>
                  )}
                </div>
              )
            })}
          </div>

          {/* Reason */}
          <div className="space-y-2">
            <label className="text-sm font-medium">
              Alasan Retur <span className="text-muted-foreground">(opsional)</span>
            </label>
            <Textarea
              placeholder="Mis. barang rusak, salah beli, dll."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={2}
            />
          </div>

          {/* Total refund */}
          <div className="rounded-lg border bg-muted/30 p-3 flex items-center justify-between">
            <span className="text-sm font-medium">Total Refund</span>
            <span className="text-lg font-bold text-cyan-700 dark:text-cyan-400">
              {formatCurrency(Math.round(totalRefund))}
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
              Batal
            </Button>
            <Button
              onClick={onConfirm}
              disabled={submitting || selectedCount === 0}
              className="gap-2"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? 'Memproses...' : 'Proses Retur'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ── Main Transactions View ───────────────────────────────────────────────────

export function TransactionsView() {
  const { business, transactions, setTransactions } = useAppStore()
  const isMobile = useIsMobile()

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Filters
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  // Pagination
  const [currentPage, setCurrentPage] = useState(1)

  // Detail dialog
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)

  // Void confirmation
  const [voidConfirmOpen, setVoidConfirmOpen] = useState(false)
  const [voidTargetId, setVoidTargetId] = useState<string | null>(null)
  const [voiding, setVoiding] = useState(false)

  // Edit dialog
  const [editOpen, setEditOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<Transaction | null>(null)
  const [editNote, setEditNote] = useState('')
  const [editPaymentType, setEditPaymentType] = useState('')
  const [editPaymentMethodName, setEditPaymentMethodName] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)

  // Return dialog
  const [returnOpen, setReturnOpen] = useState(false)
  const [returnTarget, setReturnTarget] = useState<Transaction | null>(null)
  const [returnQtys, setReturnQtys] = useState<Record<string, number>>({})
  const [returnReason, setReturnReason] = useState('')
  const [submittingReturn, setSubmittingReturn] = useState(false)

  // ── Fetch transactions ──
  useEffect(() => {
    async function fetchTransactions() {
      if (!business?.id) return
      setLoading(true)
      setError(null)
      try {
        const res = await fetch(
          `/api/transactions?businessId=${business.id}&limit=100`
        )
        if (!res.ok) throw new Error('Gagal memuat data transaksi')
        const json = await res.json()
        setTransactions(json.data ?? json)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Terjadi kesalahan')
      } finally {
        setLoading(false)
      }
    }
    fetchTransactions()
  }, [business?.id, setTransactions])

  // ── Filtered & sorted transactions ──
  const filtered = useMemo(() => {
    let result = [...transactions]

    // Search by invoice number
    if (search.trim()) {
      const q = search.toLowerCase().trim()
      result = result.filter(
        (t) =>
          t.invoiceNo.toLowerCase().includes(q) ||
          t.customer?.name?.toLowerCase().includes(q)
      )
    }

    // Status filter
    if (statusFilter !== 'all') {
      result = result.filter((t) => t.status === statusFilter)
    }

    // Date range
    if (dateFrom) {
      result = result.filter((t) => new Date(t.date) >= new Date(dateFrom))
    }
    if (dateTo) {
      const to = new Date(dateTo)
      to.setHours(23, 59, 59, 999)
      result = result.filter((t) => new Date(t.date) <= to)
    }

    // Sort by date descending
    result.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

    return result
  }, [transactions, search, statusFilter, dateFrom, dateTo])

  // ── Stats ──
  const stats = useMemo(() => {
    const completed = transactions.filter((t) => t.status === 'completed')
    const totalRevenue = completed.reduce((sum, t) => sum + t.total, 0)
    const avgTransaction = completed.length > 0 ? totalRevenue / completed.length : 0
    return {
      totalCount: transactions.length,
      totalRevenue,
      avgTransaction,
    }
  }, [transactions])

  // ── Pagination ──
  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE))
  const paginatedData = filtered.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  )

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [search, statusFilter, dateFrom, dateTo])

  // ── Handlers ──
  function handleViewDetail(tx: Transaction) {
    setSelectedTransaction(tx)
    setDetailOpen(true)
  }

  function handleVoidClick(id: string) {
    setVoidTargetId(id)
    setVoidConfirmOpen(true)
    setDetailOpen(false)
  }

  // ── Print handler ──
  function handlePrint(tx: Transaction) {
    if (!business) return
    const html = buildReceiptHTML({
      business: {
        name: business.name,
        address: business.address,
        phone: business.phone,
        taxId: business.taxId,
        footerText: business.footerText,
        logo: business.logo,
        taxRate: business.taxRate,
      },
      transaction: tx,
      settings: {
        showLogo: business.receiptShowLogo,
        showAddress: business.receiptShowAddress,
        showNpwp: business.receiptShowNpwp,
        paperSize: business.receiptPaperSize,
        copies: business.receiptCopies,
      },
    })
    printHTML(tx.invoiceNo, html)
  }

  async function handleConfirmVoid() {
    if (!voidTargetId) return
    setVoiding(true)
    try {
      const res = await fetch(`/api/transactions/${voidTargetId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'void', businessId: business?.id }),
      })
      if (!res.ok) {
        const json = await res.json().catch(() => ({}))
        throw new Error(json.error ?? 'Gagal membatalkan transaksi')
      }
      const updatedTx = await res.json()
      // Update local state with fresh data from server (includes returns)
      const updated = transactions.map((t) =>
        t.id === voidTargetId ? { ...t, ...updatedTx } : t
      )
      setTransactions(updated)
      setSelectedTransaction((prev) =>
        prev && prev.id === voidTargetId ? { ...prev, ...updatedTx } : prev
      )
      toast.success('Transaksi berhasil dibatalkan')
      setVoidConfirmOpen(false)
      setVoidTargetId(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Terjadi kesalahan')
    } finally {
      setVoiding(false)
    }
  }

  // ── Edit handler ──
  function handleEditClick(tx: Transaction) {
    setEditTarget(tx)
    setEditNote(tx.note ?? '')
    setEditPaymentType(tx.paymentType ?? 'cash')
    setEditPaymentMethodName(tx.paymentMethodName ?? '')
    setEditOpen(true)
    setDetailOpen(false)
  }

  async function handleConfirmEdit() {
    if (!editTarget) return
    setSavingEdit(true)
    try {
      const res = await fetch(`/api/transactions/${editTarget.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'edit',
          businessId: business?.id,
          note: editNote,
          paymentType: editPaymentType,
          paymentMethodName: editPaymentMethodName,
        }),
      })
      if (!res.ok) {
        const json = await res.json().catch(() => ({}))
        throw new Error(json.error ?? 'Gagal menyimpan perubahan')
      }
      const updatedTx = await res.json()
      const updated = transactions.map((t) =>
        t.id === editTarget.id ? { ...t, ...updatedTx } : t
      )
      setTransactions(updated)
      setSelectedTransaction((prev) =>
        prev && prev.id === editTarget.id ? { ...prev, ...updatedTx } : prev
      )
      toast.success('Transaksi berhasil diperbarui')
      setEditOpen(false)
      setEditTarget(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Terjadi kesalahan')
    } finally {
      setSavingEdit(false)
    }
  }

  // ── Return handler ──
  function handleReturnClick(tx: Transaction) {
    setReturnTarget(tx)
    setReturnReason('')
    // Pre-fill return quantities to 0
    const init: Record<string, number> = {}
    for (const item of tx.items) {
      init[item.id] = 0
    }
    setReturnQtys(init)
    setReturnOpen(true)
    setDetailOpen(false)
  }

  // Compute remaining returnable quantity per item, including prior returns
  function getReturnableQty(itemId: string): number {
    if (!returnTarget) return 0
    const item = returnTarget.items.find((i) => i.id === itemId)
    if (!item) return 0
    const already = (item.returnItems ?? []).reduce((s, r) => s + r.quantity, 0)
    return Math.max(0, item.quantity - already)
  }

  // Compute total refund amount in the return dialog
  const returnTotalRefund = useMemo(() => {
    if (!returnTarget) return 0
    let total = 0
    for (const item of returnTarget.items) {
      const qty = returnQtys[item.id] || 0
      if (qty > 0) {
        const unitPrice = item.quantity > 0 ? item.subtotal / item.quantity : 0
        total += unitPrice * qty
      }
    }
    const netRemaining = Math.max(0, returnTarget.total - returnTarget.refundAmount)
    return Math.min(total, netRemaining)
  }, [returnTarget, returnQtys])

  const returnSelectedCount = useMemo(
    () => Object.values(returnQtys).filter((v) => v > 0).length,
    [returnQtys]
  )

  function setReturnQty(id: string, qty: number) {
    setReturnQtys((prev) => ({ ...prev, [id]: qty }))
  }

  async function handleConfirmReturn() {
    if (!returnTarget) return
    const selected = Object.entries(returnQtys)
      .filter(([, qty]) => qty > 0)
      .map(([transactionItemId, quantity]) => ({ transactionItemId, quantity }))
    if (selected.length === 0) {
      toast.error('Pilih minimal satu item untuk diretur')
      return
    }
    setSubmittingReturn(true)
    try {
      const res = await fetch(`/api/transactions/${returnTarget.id}/returns`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: selected,
          refundReason: returnReason,
          refundedBy: undefined,
          businessId: returnTarget.businessId,
        }),
      })
      if (!res.ok) {
        const json = await res.json().catch(() => ({}))
        throw new Error(json.error ?? 'Gagal memproses retur')
      }
      const created = await res.json()

      // Re-fetch full transaction to refresh returns + item returnItems
      let updatedTx: Transaction | null = null
      try {
        const fresh = await fetch(`/api/transactions/${returnTarget.id}?businessId=${returnTarget.businessId}`)
        if (fresh.ok) updatedTx = await fresh.json()
      } catch {
        /* ignore */
      }

      if (updatedTx) {
        const updated = transactions.map((t) =>
          t.id === returnTarget.id ? { ...t, ...updatedTx } : t
        )
        setTransactions(updated)
        setSelectedTransaction((prev) =>
          prev && prev.id === returnTarget.id ? { ...prev, ...updatedTx } : prev
        )
      } else {
        // Fallback: patch refundAmount/refundedAt/returns locally
        const updated = transactions.map((t) =>
          t.id === returnTarget.id
            ? {
                ...t,
                refundAmount: (t.refundAmount || 0) + (created.refundAmount || 0),
                refundedAt: created.date,
                returns: [created, ...(t.returns ?? [])],
              }
            : t
        )
        setTransactions(updated)
        setSelectedTransaction((prev) =>
          prev && prev.id === returnTarget.id
            ? {
                ...prev,
                refundAmount: (prev.refundAmount || 0) + (created.refundAmount || 0),
                refundedAt: created.date,
                returns: [created, ...(prev.returns ?? [])],
              }
            : prev
        )
      }

      toast.success(`Retur berhasil diproses (${formatCurrency(created.refundAmount)})`)
      setReturnOpen(false)
      setReturnTarget(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Terjadi kesalahan')
    } finally {
      setSubmittingReturn(false)
    }
  }

  function clearFilters() {
    setSearch('')
    setStatusFilter('all')
    setDateFrom('')
    setDateTo('')
  }

  const hasActiveFilters = search || statusFilter !== 'all' || dateFrom || dateTo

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
          <h1 className="text-2xl font-bold tracking-tight">Riwayat Transaksi</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Riwayat semua transaksi penjualan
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

  // ── Pagination Controls ──
  function PaginationControls() {
    if (totalPages <= 1) return null
    return (
      <div className="flex items-center justify-between pt-4">
        <p className="text-sm text-muted-foreground">
          Menampilkan {(currentPage - 1) * ITEMS_PER_PAGE + 1}–
          {Math.min(currentPage * ITEMS_PER_PAGE, filtered.length)} dari {filtered.length} transaksi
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

  // ── Render ──
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Riwayat Transaksi</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Riwayat semua transaksi penjualan
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="transition-shadow hover:shadow-md">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
                <ShoppingCart className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-muted-foreground">Total Transaksi</p>
                <p className="mt-0.5 text-xl font-bold tracking-tight">{stats.totalCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="transition-shadow hover:shadow-md">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/30">
                <TrendingUp className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-muted-foreground">Total Pendapatan</p>
                <p className="mt-0.5 text-xl font-bold tracking-tight">
                  {formatCurrency(stats.totalRevenue)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="transition-shadow hover:shadow-md">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-100 dark:bg-violet-900/30">
                <Receipt className="h-5 w-5 text-violet-600 dark:text-violet-400" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-muted-foreground">Rata-rata Transaksi</p>
                <p className="mt-0.5 text-xl font-bold tracking-tight">
                  {formatCurrency(Math.round(stats.avgTransaction))}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Cari no. invoice atau pelanggan..."
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            {/* Date From */}
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 shrink-0 text-muted-foreground" />
              <Input
                type="date"
                className="w-auto"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                max={dateTo || undefined}
              />
              <span className="text-sm text-muted-foreground">—</span>
              <Input
                type="date"
                className="w-auto"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                min={dateFrom || undefined}
              />
            </div>

            {/* Status Filter */}
            <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
              <SelectTrigger className="w-auto">
                <Filter className="mr-2 h-4 w-4 text-muted-foreground" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua</SelectItem>
                <SelectItem value="completed">Selesai</SelectItem>
                <SelectItem value="void">Batal</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
              </SelectContent>
            </Select>

            {/* Clear */}
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="shrink-0">
                <X className="mr-1 h-4 w-4" />
                Reset
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Transaction List */}
      {isMobile ? (
        /* ── Mobile Card Layout ── */
        <div className="space-y-3">
          {paginatedData.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center gap-3 p-8">
                <Receipt className="h-10 w-10 text-muted-foreground/30" />
                <p className="text-sm text-muted-foreground">
                  {hasActiveFilters
                    ? 'Tidak ada transaksi yang cocok dengan filter'
                    : 'Belum ada transaksi'}
                </p>
              </CardContent>
            </Card>
          ) : (
            paginatedData.map((tx) => (
              <Card
                key={tx.id}
                className="cursor-pointer transition-shadow hover:shadow-md active:scale-[0.99]"
                onClick={() => handleViewDetail(tx)}
              >
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-sm font-semibold">{tx.invoiceNo}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {formatDate(tx.date)}
                      </p>
                    </div>
                    {getStatusBadge(tx.status)}
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <div>
                      <p className="text-xs text-muted-foreground">Pelanggan</p>
                      <p className="font-medium">{tx.customer?.name ?? 'Umum'}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">Total</p>
                      <p className="font-semibold">{formatCurrency(tx.total)}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground border-t pt-2">
                    <span>{getPaymentLabel(tx.paymentType)}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 gap-1 px-2 text-xs"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleViewDetail(tx)
                      }}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Detail
                    </Button>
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
                <Receipt className="h-10 w-10 text-muted-foreground/30" />
                <p className="text-sm text-muted-foreground">
                  {hasActiveFilters
                    ? 'Tidak ada transaksi yang cocok dengan filter'
                    : 'Belum ada transaksi'}
                </p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="pl-4">Invoice No</TableHead>
                        <TableHead>Tanggal</TableHead>
                        <TableHead>Pelanggan</TableHead>
                        <TableHead>Metode Bayar</TableHead>
                        <TableHead className="text-right">Total</TableHead>
                        <TableHead className="text-center">Status</TableHead>
                        <TableHead className="pr-4 text-center">Aksi</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedData.map((tx) => (
                        <TableRow
                          key={tx.id}
                          className="cursor-pointer hover:bg-muted/50 transition-colors"
                          onClick={() => handleViewDetail(tx)}
                        >
                          <TableCell className="pl-4 font-mono text-xs font-semibold">
                            {tx.invoiceNo}
                          </TableCell>
                          <TableCell className="text-sm">
                            {formatDateShort(tx.date)}
                          </TableCell>
                          <TableCell className="text-sm">
                            {tx.customer?.name ?? 'Umum'}
                          </TableCell>
                          <TableCell className="text-sm">
                            {getPaymentLabel(tx.paymentType)}
                          </TableCell>
                          <TableCell className="text-right text-sm font-medium">
                            {formatCurrency(tx.total)}
                          </TableCell>
                          <TableCell className="text-center">
                            {getStatusBadge(tx.status)}
                          </TableCell>
                          <TableCell className="pr-4 text-center">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 gap-1 px-2 text-xs"
                              onClick={(e) => {
                                e.stopPropagation()
                                handleViewDetail(tx)
                              }}
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Detail
                            </Button>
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

      {/* Detail Dialog (Desktop) */}
      {!isMobile && (
        <TransactionDetailDialog
          transaction={selectedTransaction}
          open={detailOpen}
          onOpenChange={setDetailOpen}
          onVoid={handleVoidClick}
          onEdit={handleEditClick}
          onReturn={handleReturnClick}
          onPrint={handlePrint}
          voiding={voiding}
        />
      )}

      {/* Detail Drawer (Mobile) */}
      {isMobile && (
        <TransactionDetailDrawer
          transaction={selectedTransaction}
          open={detailOpen}
          onOpenChange={setDetailOpen}
          onVoid={handleVoidClick}
          onEdit={handleEditClick}
          onReturn={handleReturnClick}
          onPrint={handlePrint}
          voiding={voiding}
        />
      )}

      {/* Void Confirmation Dialog */}
      <AlertDialog open={voidConfirmOpen} onOpenChange={setVoidConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              Batalkan Transaksi?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Tindakan ini tidak dapat dibatalkan. Stok produk akan dikembalikan dan
              transaksi akan ditandai sebagai <strong>Dibatalkan</strong>. Lanjutkan?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={voiding}>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmVoid}
              disabled={voiding}
              className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
            >
              {voiding ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Membatalkan...
                </>
              ) : (
                'Ya, Batalkan Transaksi'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Edit Dialog */}
      <EditTransactionDialog
        transaction={editTarget}
        open={editOpen}
        onOpenChange={setEditOpen}
        note={editNote}
        setNote={setEditNote}
        paymentType={editPaymentType}
        setPaymentType={setEditPaymentType}
        paymentMethodName={editPaymentMethodName}
        setPaymentMethodName={setEditPaymentMethodName}
        onConfirm={handleConfirmEdit}
        saving={savingEdit}
      />

      {/* Return Dialog */}
      <ReturnTransactionDialog
        transaction={returnTarget}
        open={returnOpen}
        onOpenChange={setReturnOpen}
        qtys={returnQtys}
        setQty={setReturnQty}
        reason={returnReason}
        setReason={setReturnReason}
        totalRefund={returnTotalRefund}
        selectedCount={returnSelectedCount}
        onConfirm={handleConfirmReturn}
        submitting={submittingReturn}
      />
    </div>
  )
}
