'use client'

import { useEffect, useState, useCallback, useMemo } from 'react'
import { format } from 'date-fns'
import { id as idLocale } from 'date-fns/locale'
import {
  ArrowDownLeft,
  ArrowUpRight,
  Eye,
  Loader2,
  CreditCard,
  Package,
  FileText,
  Inbox,
  Receipt,
  CalendarClock,
} from 'lucide-react'

import { useAppStore } from '@/store/app-store'
import { toast } from 'sonner'
import { useIsMobile } from '@/hooks/use-mobile'
import type { Transaction, PurchaseTransaction, DebtPayment } from '@/lib/types'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

// ── Helpers ──────────────────────────────────────────────────────────────────

function formatRp(amount: number): string {
  return 'Rp ' + new Intl.NumberFormat('id-ID').format(amount)
}

function formatDate(dateStr: string): string {
  try {
    return format(new Date(dateStr), 'dd MMM yyyy', { locale: idLocale })
  } catch {
    return dateStr
  }
}

function formatDateTime(dateStr: string): string {
  try {
    return format(new Date(dateStr), 'dd/MM/yyyy HH:mm', { locale: idLocale })
  } catch {
    return dateStr
  }
}

// ── Component ────────────────────────────────────────────────────────────────

export function DebtView() {
  const { business } = useAppStore()
  const isMobile = useIsMobile()

  // ── State ────────────────────────────────────────────────────────────────
  const [loading, setLoading] = useState(true)
  const [creditSales, setCreditSales] = useState<Transaction[]>([])
  const [creditPurchases, setCreditPurchases] = useState<PurchaseTransaction[]>([])
  const [receivablePayments, setReceivablePayments] = useState<DebtPayment[]>([])
  const [payablePayments, setPayablePayments] = useState<DebtPayment[]>([])

  // Payment dialog state
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false)
  const [paymentType, setPaymentType] = useState<'receivable' | 'payable'>('receivable')
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null)
  const [selectedPurchase, setSelectedPurchase] = useState<PurchaseTransaction | null>(null)
  const [paymentAmount, setPaymentAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('')
  const [paymentNote, setPaymentNote] = useState('')
  const [submittingPayment, setSubmittingPayment] = useState(false)

  // Detail dialog state
  const [detailDialogOpen, setDetailDialogOpen] = useState(false)
  const [detailType, setDetailType] = useState<'receivable' | 'payable'>('receivable')
  const [detailTransaction, setDetailTransaction] = useState<Transaction | null>(null)
  const [detailPurchase, setDetailPurchase] = useState<PurchaseTransaction | null>(null)
  const [detailPayments, setDetailPayments] = useState<DebtPayment[]>([])
  const [loadingDetailPayments, setLoadingDetailPayments] = useState(false)

  // ── Fetch Data ───────────────────────────────────────────────────────────

  const fetchAllData = useCallback(async () => {
    if (!business?.id) return
    setLoading(true)
    try {
      const [salesRes, purchasesRes, receivablePayRes, payablePayRes] = await Promise.all([
        fetch(`/api/transactions?businessId=${business.id}&status=credit`),
        fetch(`/api/purchase-transactions?businessId=${business.id}`),
        fetch(`/api/debt-payments?businessId=${business.id}&type=receivable`),
        fetch(`/api/debt-payments?businessId=${business.id}&type=payable`),
      ])

      if (salesRes.ok) {
        const salesData = await salesRes.json()
        setCreditSales(Array.isArray(salesData) ? salesData : salesData.data || [])
      }
      if (purchasesRes.ok) {
        const purchasesData = await purchasesRes.json()
        const allPurchases = Array.isArray(purchasesData) ? purchasesData : purchasesData.data || []
        setCreditPurchases(
          allPurchases.filter((pt: PurchaseTransaction) => pt.isCredit)
        )
      }
      if (receivablePayRes.ok) {
        const rPayData = await receivablePayRes.json()
        setReceivablePayments(Array.isArray(rPayData) ? rPayData : rPayData.data || [])
      }
      if (payablePayRes.ok) {
        const pPayData = await payablePayRes.json()
        setPayablePayments(Array.isArray(pPayData) ? pPayData : pPayData.data || [])
      }
    } catch {
      toast.error('Gagal memuat data hutang & piutang')
    } finally {
      setLoading(false)
    }
  }, [business?.id])

  useEffect(() => {
    fetchAllData()
  }, [fetchAllData])

  // ── Computed Values ──────────────────────────────────────────────────────

  const totalPiutang = useMemo(
    () => creditSales.reduce((sum, t) => sum + (t.total - t.paidAmount), 0),
    [creditSales]
  )

  const totalHutang = useMemo(
    () => creditPurchases.reduce((sum, pt) => sum + (pt.total - pt.paidAmount), 0),
    [creditPurchases]
  )

  const isFullyPaid = (total: number, paid: number) => paid >= total

  // ── Payment Dialog Handlers ──────────────────────────────────────────────

  const openPaymentDialog = (
    type: 'receivable' | 'payable',
    transaction?: Transaction,
    purchase?: PurchaseTransaction
  ) => {
    setPaymentType(type)
    setSelectedTransaction(transaction || null)
    setSelectedPurchase(purchase || null)
    setPaymentAmount('')
    setPaymentMethod('')
    setPaymentNote('')
    setPaymentDialogOpen(true)
  }

  const getSisa = () => {
    if (paymentType === 'receivable' && selectedTransaction) {
      return Math.max(0, selectedTransaction.total - selectedTransaction.paidAmount)
    }
    if (paymentType === 'payable' && selectedPurchase) {
      return Math.max(0, selectedPurchase.total - selectedPurchase.paidAmount)
    }
    return 0
  }

  const handleSubmitPayment = async () => {
    const amount = parseFloat(paymentAmount)
    if (!amount || amount <= 0) {
      toast.error('Masukkan jumlah pembayaran yang valid')
      return
    }
    if (!paymentMethod) {
      toast.error('Pilih metode pembayaran')
      return
    }
    if (amount > getSisa()) {
      toast.error('Jumlah pembayaran melebihi sisa utang')
      return
    }
    if (!business?.id) return

    setSubmittingPayment(true)
    try {
      const body: Record<string, unknown> = {
        businessId: business.id,
        type: paymentType,
        amount,
        paymentType: paymentMethod,
        paymentMethodName: paymentMethod,
        note: paymentNote || null,
      }

      if (paymentType === 'receivable' && selectedTransaction) {
        body.transactionId = selectedTransaction.id
      } else if (paymentType === 'payable' && selectedPurchase) {
        body.purchaseTransactionId = selectedPurchase.id
      }

      const res = await fetch('/api/debt-payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.message || 'Gagal menyimpan pembayaran')
      }

      toast.success(
        paymentType === 'receivable'
          ? 'Pembayaran piutang berhasil dicatat'
          : 'Pembayaran hutang berhasil dicatat'
      )
      setPaymentDialogOpen(false)
      fetchAllData()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Terjadi kesalahan')
    } finally {
      setSubmittingPayment(false)
    }
  }

  // ── Detail Dialog Handlers ───────────────────────────────────────────────

  const openDetailDialog = async (
    type: 'receivable' | 'payable',
    transaction?: Transaction,
    purchase?: PurchaseTransaction
  ) => {
    setDetailType(type)
    setDetailTransaction(transaction || null)
    setDetailPurchase(purchase || null)
    setDetailPayments([])
    setDetailDialogOpen(true)

    if (!business?.id) return
    setLoadingDetailPayments(true)
    try {
      const res = await fetch(
        `/api/debt-payments?businessId=${business.id}&type=${type}`
      )
      if (res.ok) {
        const data = await res.json()
        const allPayments = Array.isArray(data) ? data : data.data || []
        if (type === 'receivable' && transaction) {
          setDetailPayments(allPayments.filter((p: DebtPayment) => p.transactionId === transaction.id))
        } else if (type === 'payable' && purchase) {
          setDetailPayments(allPayments.filter((p: DebtPayment) => p.purchaseTransactionId === purchase.id))
        }
      }
    } catch {
      toast.error('Gagal memuat riwayat pembayaran')
    } finally {
      setLoadingDetailPayments(false)
    }
  }

  // ── Render Helpers ───────────────────────────────────────────────────────

  const renderStatusBadge = (total: number, paid: number) => {
    if (isFullyPaid(total, paid)) {
      return (
        <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-0 dark:bg-emerald-900/30 dark:text-emerald-400">
          Lunas
        </Badge>
      )
    }
    return (
      <Badge className="bg-red-100 text-red-700 hover:bg-red-100 border-0 dark:bg-red-900/30 dark:text-red-400">
        Belum Lunas
      </Badge>
    )
  }

  const renderLoadingSkeleton = () => (
    <div className="space-y-4">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex items-center gap-4">
          <Skeleton className="h-10 w-10 rounded" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  )

  const renderEmptyState = (message: string, submessage: string) => (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="mb-4 rounded-full bg-muted p-4">
        <Inbox className="h-8 w-8 text-muted-foreground" />
      </div>
      <p className="text-sm font-medium text-foreground">{message}</p>
      <p className="mt-1 text-xs text-muted-foreground">{submessage}</p>
    </div>
  )

  // ── Piutang Table (Desktop) ──────────────────────────────────────────────

  const renderPiutangTable = () => (
    <div className="rounded-lg border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50">
            <TableHead className="w-10 text-center">No</TableHead>
            <TableHead>Invoice</TableHead>
            <TableHead>Tanggal</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead className="text-right">Total</TableHead>
            <TableHead className="text-right">Sudah Dibayar</TableHead>
            <TableHead className="text-right">Sisa</TableHead>
            <TableHead className="text-center">Status</TableHead>
            <TableHead className="text-center">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {creditSales.length === 0 ? (
            <TableRow>
              <TableCell colSpan={9}>
                {renderEmptyState('Belum ada piutang', 'Semua transaksi penjualan sudah lunas')}
              </TableCell>
            </TableRow>
          ) : (
            creditSales.map((t, idx) => {
              const sisa = t.total - t.paidAmount
              const fullyPaid = isFullyPaid(t.total, t.paidAmount)
              return (
                <TableRow key={t.id} className={fullyPaid ? 'opacity-60' : ''}>
                  <TableCell className="text-center text-sm">{idx + 1}</TableCell>
                  <TableCell className="font-medium text-sm">{t.invoiceNo}</TableCell>
                  <TableCell className="text-sm">{formatDate(t.date)}</TableCell>
                  <TableCell className="text-sm">{t.customer?.name || '-'}</TableCell>
                  <TableCell className="text-right text-sm">{formatRp(t.total)}</TableCell>
                  <TableCell className="text-right text-sm">{formatRp(t.paidAmount)}</TableCell>
                  <TableCell className="text-right text-sm font-semibold">{formatRp(sisa)}</TableCell>
                  <TableCell className="text-center">{renderStatusBadge(t.total, t.paidAmount)}</TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-1">
                      {!fullyPaid && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs border-emerald-300 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"
                          onClick={() => openPaymentDialog('receivable', t)}
                        >
                          <CreditCard className="mr-1 h-3 w-3" />
                          Terima
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 p-0"
                        onClick={() => openDetailDialog('receivable', t)}
                      >
                        <Eye className="h-4 w-4 text-muted-foreground" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              )
            })
          )}
        </TableBody>
      </Table>
    </div>
  )

  // ── Piutang Cards (Mobile) ───────────────────────────────────────────────

  const renderPiutangCards = () => (
    <div className="space-y-3">
      {creditSales.length === 0 ? (
        renderEmptyState('Belum ada piutang', 'Semua transaksi penjualan sudah lunas')
      ) : (
        creditSales.map((t) => {
          const sisa = t.total - t.paidAmount
          const fullyPaid = isFullyPaid(t.total, t.paidAmount)
          return (
            <Card key={t.id} className={fullyPaid ? 'opacity-60' : ''}>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <p className="font-medium text-sm">{t.invoiceNo}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(t.date)}</p>
                  </div>
                  {renderStatusBadge(t.total, t.paidAmount)}
                </div>
                <Separator />
                <div className="space-y-1.5">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Customer</span>
                    <span className="font-medium">{t.customer?.name || '-'}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Total</span>
                    <span>{formatRp(t.total)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Dibayar</span>
                    <span className="text-emerald-600">{formatRp(t.paidAmount)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-semibold">
                    <span>Sisa</span>
                    <span className="text-red-600">{formatRp(sisa)}</span>
                  </div>
                </div>
                <div className="flex gap-2 pt-1">
                  {!fullyPaid && (
                    <Button
                      size="sm"
                      className="flex-1 h-9 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                      onClick={() => openPaymentDialog('receivable', t)}
                    >
                      <CreditCard className="mr-1.5 h-3.5 w-3.5" />
                      Terima Pembayaran
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-9 text-xs"
                    onClick={() => openDetailDialog('receivable', t)}
                  >
                    <Eye className="mr-1.5 h-3.5 w-3.5" />
                    Detail
                  </Button>
                </div>
              </CardContent>
            </Card>
          )
        })
      )}
    </div>
  )

  // ── Hutang Table (Desktop) ───────────────────────────────────────────────

  const renderHutangTable = () => (
    <div className="rounded-lg border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50">
            <TableHead className="w-10 text-center">No</TableHead>
            <TableHead>PO Number</TableHead>
            <TableHead>Tanggal</TableHead>
            <TableHead>Supplier</TableHead>
            <TableHead className="text-right">Total</TableHead>
            <TableHead className="text-right">Sudah Dibayar</TableHead>
            <TableHead className="text-right">Sisa</TableHead>
            <TableHead>Jatuh Tempo</TableHead>
            <TableHead className="text-center">Status</TableHead>
            <TableHead className="text-center">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {creditPurchases.length === 0 ? (
            <TableRow>
              <TableCell colSpan={10}>
                {renderEmptyState('Belum ada hutang', 'Semua transaksi pembelian sudah lunas')}
              </TableCell>
            </TableRow>
          ) : (
            creditPurchases.map((pt, idx) => {
              const sisa = pt.total - pt.paidAmount
              const fullyPaid = isFullyPaid(pt.total, pt.paidAmount)
              const isOverdue = pt.dueDate && !fullyPaid && new Date(pt.dueDate) < new Date()
              return (
                <TableRow key={pt.id} className={fullyPaid ? 'opacity-60' : ''}>
                  <TableCell className="text-center text-sm">{idx + 1}</TableCell>
                  <TableCell className="font-medium text-sm">{pt.invoiceNo}</TableCell>
                  <TableCell className="text-sm">{formatDate(pt.date)}</TableCell>
                  <TableCell className="text-sm">{pt.supplier?.name || '-'}</TableCell>
                  <TableCell className="text-right text-sm">{formatRp(pt.total)}</TableCell>
                  <TableCell className="text-right text-sm">{formatRp(pt.paidAmount)}</TableCell>
                  <TableCell className="text-right text-sm font-semibold">{formatRp(sisa)}</TableCell>
                  <TableCell className="text-sm">
                    {pt.dueDate ? (
                      <span className={isOverdue ? 'text-red-600 font-medium' : ''}>
                        {formatDate(pt.dueDate)}
                      </span>
                    ) : (
                      '-'
                    )}
                  </TableCell>
                  <TableCell className="text-center">{renderStatusBadge(pt.total, pt.paidAmount)}</TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-1">
                      {!fullyPaid && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs border-emerald-300 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"
                          onClick={() => openPaymentDialog('payable', undefined, pt)}
                        >
                          <CreditCard className="mr-1 h-3 w-3" />
                          Bayar
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 p-0"
                        onClick={() => openDetailDialog('payable', undefined, pt)}
                      >
                        <Eye className="h-4 w-4 text-muted-foreground" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              )
            })
          )}
        </TableBody>
      </Table>
    </div>
  )

  // ── Hutang Cards (Mobile) ────────────────────────────────────────────────

  const renderHutangCards = () => (
    <div className="space-y-3">
      {creditPurchases.length === 0 ? (
        renderEmptyState('Belum ada hutang', 'Semua transaksi pembelian sudah lunas')
      ) : (
        creditPurchases.map((pt) => {
          const sisa = pt.total - pt.paidAmount
          const fullyPaid = isFullyPaid(pt.total, pt.paidAmount)
          const isOverdue = pt.dueDate && !fullyPaid && new Date(pt.dueDate) < new Date()
          return (
            <Card key={pt.id} className={fullyPaid ? 'opacity-60' : ''}>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <p className="font-medium text-sm">{pt.invoiceNo}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(pt.date)}</p>
                  </div>
                  {renderStatusBadge(pt.total, pt.paidAmount)}
                </div>
                <Separator />
                <div className="space-y-1.5">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Supplier</span>
                    <span className="font-medium">{pt.supplier?.name || '-'}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Total</span>
                    <span>{formatRp(pt.total)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Dibayar</span>
                    <span className="text-emerald-600">{formatRp(pt.paidAmount)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-semibold">
                    <span>Sisa</span>
                    <span className="text-red-600">{formatRp(sisa)}</span>
                  </div>
                  {pt.dueDate && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Jatuh Tempo</span>
                      <span className={isOverdue ? 'text-red-600 font-medium' : ''}>
                        {formatDate(pt.dueDate)}
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex gap-2 pt-1">
                  {!fullyPaid && (
                    <Button
                      size="sm"
                      className="flex-1 h-9 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                      onClick={() => openPaymentDialog('payable', undefined, pt)}
                    >
                      <CreditCard className="mr-1.5 h-3.5 w-3.5" />
                      Bayar Hutang
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-9 text-xs"
                    onClick={() => openDetailDialog('payable', undefined, pt)}
                  >
                    <Eye className="mr-1.5 h-3.5 w-3.5" />
                    Detail
                  </Button>
                </div>
              </CardContent>
            </Card>
          )
        })
      )}
    </div>
  )

  // ── Payment Dialog ───────────────────────────────────────────────────────

  const renderPaymentDialog = () => {
    const sisa = getSisa()
    const invoiceNo =
      paymentType === 'receivable'
        ? selectedTransaction?.invoiceNo
        : selectedPurchase?.invoiceNo
    const entityName =
      paymentType === 'receivable'
        ? selectedTransaction?.customer?.name
        : selectedPurchase?.supplier?.name
    const totalAmount =
      paymentType === 'receivable'
        ? selectedTransaction?.total ?? 0
        : selectedPurchase?.total ?? 0

    return (
      <Dialog open={paymentDialogOpen} onOpenChange={setPaymentDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-emerald-600" />
              {paymentType === 'receivable' ? 'Terima Pembayaran' : 'Bayar Hutang'}
            </DialogTitle>
            <DialogDescription>
              {paymentType === 'receivable'
                ? 'Catat pembayaran piutang dari pelanggan'
                : 'Catat pembayaran hutang ke supplier'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Info */}
            <div className="rounded-lg bg-muted/50 p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Invoice</span>
                <span className="font-medium">{invoiceNo || '-'}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">
                  {paymentType === 'receivable' ? 'Customer' : 'Supplier'}
                </span>
                <span className="font-medium">{entityName || '-'}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Total Tagihan</span>
                <span className="font-medium">{formatRp(totalAmount)}</span>
              </div>
              <Separator />
              <div className="flex justify-between text-sm font-semibold">
                <span>
                  {paymentType === 'receivable' ? 'Sisa Piutang' : 'Sisa Hutang'}
                </span>
                <span className="text-red-600">{formatRp(sisa)}</span>
              </div>
            </div>

            {/* Form */}
            <div className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor="payment-amount">
                  Jumlah Bayar <span className="text-red-500">*</span>
                </Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                    Rp
                  </span>
                  <Input
                    id="payment-amount"
                    type="number"
                    min={0}
                    max={sisa}
                    placeholder="0"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Maks: {formatRp(sisa)}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="payment-method">
                  Metode Bayar <span className="text-red-500">*</span>
                </Label>
                <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                  <SelectTrigger id="payment-method">
                    <SelectValue placeholder="Pilih metode pembayaran" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Tunai">Tunai</SelectItem>
                    <SelectItem value="Transfer">Transfer</SelectItem>
                    <SelectItem value="E-Wallet">E-Wallet</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="payment-note">Catatan</Label>
                <Textarea
                  id="payment-note"
                  placeholder="Catatan opsional..."
                  value={paymentNote}
                  onChange={(e) => setPaymentNote(e.target.value)}
                  rows={2}
                />
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setPaymentDialogOpen(false)}
              disabled={submittingPayment}
            >
              Batal
            </Button>
            <Button
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
              onClick={handleSubmitPayment}
              disabled={submittingPayment || !paymentAmount || !paymentMethod}
            >
              {submittingPayment && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {paymentType === 'receivable' ? 'Terima Pembayaran' : 'Bayar Hutang'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )
  }

  // ── Detail Dialog ────────────────────────────────────────────────────────

  const renderDetailDialog = () => {
    const invoiceNo =
      detailType === 'receivable'
        ? detailTransaction?.invoiceNo
        : detailPurchase?.invoiceNo
    const entityName =
      detailType === 'receivable'
        ? detailTransaction?.customer?.name
        : detailPurchase?.supplier?.name
    const entityPhone =
      detailType === 'receivable'
        ? detailTransaction?.customer?.phone
        : detailPurchase?.supplier?.phone
    const dateStr =
      detailType === 'receivable'
        ? detailTransaction?.date
        : detailPurchase?.date
    const totalAmount =
      detailType === 'receivable'
        ? detailTransaction?.total ?? 0
        : detailPurchase?.total ?? 0
    const paidAmount =
      detailType === 'receivable'
        ? detailTransaction?.paidAmount ?? 0
        : detailPurchase?.paidAmount ?? 0
    const sisa = totalAmount - paidAmount
    const items =
      detailType === 'receivable'
        ? detailTransaction?.items || []
        : detailPurchase?.items || []

    return (
      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-emerald-600" />
              Detail {detailType === 'receivable' ? 'Piutang' : 'Hutang'}
            </DialogTitle>
            <DialogDescription>
              {detailType === 'receivable'
                ? 'Informasi piutang pelanggan dan riwayat pembayaran'
                : 'Informasi hutang supplier dan riwayat pembayaran'}
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="max-h-[60vh] pr-3">
            <div className="space-y-4 pb-4">
              {/* Transaction Info */}
              <div className="rounded-lg bg-muted/50 p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">
                    {detailType === 'receivable' ? 'Invoice' : 'PO Number'}
                  </span>
                  <span className="font-medium">{invoiceNo || '-'}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">
                    {detailType === 'receivable' ? 'Customer' : 'Supplier'}
                  </span>
                  <div className="text-right">
                    <p className="font-medium">{entityName || '-'}</p>
                    {entityPhone && (
                      <p className="text-xs text-muted-foreground">{entityPhone}</p>
                    )}
                  </div>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Tanggal</span>
                  <span>{dateStr ? formatDateTime(dateStr) : '-'}</span>
                </div>
                {detailType === 'payable' && detailPurchase?.dueDate && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Jatuh Tempo</span>
                    <span>{formatDate(detailPurchase.dueDate)}</span>
                  </div>
                )}
                <Separator />
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Total</span>
                  <span className="font-medium">{formatRp(totalAmount)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Sudah Dibayar</span>
                  <span className="text-emerald-600">{formatRp(paidAmount)}</span>
                </div>
                <div className="flex justify-between text-sm font-semibold">
                  <span>Sisa</span>
                  <span className={sisa > 0 ? 'text-red-600' : 'text-emerald-600'}>
                    {formatRp(sisa)}
                  </span>
                </div>
              </div>

              {/* Items */}
              <div>
                <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                  <Package className="h-4 w-4 text-muted-foreground" />
                  Daftar Item
                </h4>
                {items.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Tidak ada item.</p>
                ) : (
                  <div className="rounded-lg border overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/50">
                          <TableHead className="text-xs">Produk</TableHead>
                          <TableHead className="text-xs text-center">Qty</TableHead>
                          <TableHead className="text-xs text-right">Harga</TableHead>
                          <TableHead className="text-xs text-right">Subtotal</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {items.map((item) => (
                          <TableRow key={item.id}>
                            <TableCell className="text-xs">{item.productName}</TableCell>
                            <TableCell className="text-xs text-center">
                              {item.quantity} {item.unit}
                            </TableCell>
                            <TableCell className="text-xs text-right">
                              {formatRp(
                                'buyPrice' in item
                                  ? (item as { buyPrice: number }).buyPrice
                                  : 'productPrice' in item
                                    ? (item as { productPrice: number }).productPrice
                                    : 0
                              )}
                            </TableCell>
                            <TableCell className="text-xs text-right font-medium">
                              {formatRp(item.subtotal)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>

              {/* Payment History */}
              <div>
                <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                  <Receipt className="h-4 w-4 text-muted-foreground" />
                  Riwayat Pembayaran
                </h4>
                {loadingDetailPayments ? (
                  renderLoadingSkeleton()
                ) : detailPayments.length === 0 ? (
                  <div className="rounded-lg border border-dashed p-6 text-center">
                    <p className="text-sm text-muted-foreground">Belum ada riwayat pembayaran</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {detailPayments.map((dp) => (
                      <div
                        key={dp.id}
                        className="flex items-center justify-between rounded-lg border p-3"
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium">{formatRp(dp.amount)}</p>
                            <Badge
                              variant="secondary"
                              className="text-[10px] px-1.5 py-0 h-4"
                            >
                              {dp.paymentType}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {formatDateTime(dp.date)}
                            {dp.note ? ` — ${dp.note}` : ''}
                          </p>
                        </div>
                        <CreditCard className="h-4 w-4 text-emerald-600" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    )
  }

  // ── Main Render ──────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Hutang & Piutang</h1>
        <p className="text-sm text-muted-foreground">
          Kelola piutang pelanggan dan hutang supplier Anda
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="rounded-xl bg-red-100 p-3 dark:bg-red-900/20">
              <ArrowDownLeft className="h-6 w-6 text-red-600 dark:text-red-400" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-muted-foreground">Total Piutang</p>
              {loading ? (
                <Skeleton className="h-7 w-36 mt-1" />
              ) : (
                <p className="text-2xl font-bold text-red-600 dark:text-red-400 truncate">
                  {formatRp(totalPiutang)}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="rounded-xl bg-amber-100 p-3 dark:bg-amber-900/20">
              <ArrowUpRight className="h-6 w-6 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-muted-foreground">Total Hutang</p>
              {loading ? (
                <Skeleton className="h-7 w-36 mt-1" />
              ) : (
                <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 truncate">
                  {formatRp(totalHutang)}
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="piutang" className="w-full">
        <TabsList className="w-full sm:w-auto">
          <TabsTrigger value="piutang" className="flex items-center gap-2">
            <ArrowDownLeft className="h-4 w-4" />
            Piutang Pelanggan
          </TabsTrigger>
          <TabsTrigger value="hutang" className="flex items-center gap-2">
            <ArrowUpRight className="h-4 w-4" />
            Hutang Supplier
          </TabsTrigger>
        </TabsList>

        {/* Tab: Piutang Pelanggan */}
        <TabsContent value="piutang" className="mt-4">
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full" />
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full rounded-lg" />
              ))}
            </div>
          ) : totalPiutang === 0 && creditSales.length === 0 ? (
            renderEmptyState(
              'Tidak ada piutang',
              'Semua transaksi penjualan sudah dibayar lunas'
            )
          ) : (
            <>{isMobile ? renderPiutangCards() : renderPiutangTable()}</>
          )}
        </TabsContent>

        {/* Tab: Hutang Supplier */}
        <TabsContent value="hutang" className="mt-4">
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full" />
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full rounded-lg" />
              ))}
            </div>
          ) : totalHutang === 0 && creditPurchases.length === 0 ? (
            renderEmptyState(
              'Tidak ada hutang',
              'Semua transaksi pembelian sudah dibayar lunas'
            )
          ) : (
            <>{isMobile ? renderHutangCards() : renderHutangTable()}</>
          )}
        </TabsContent>
      </Tabs>

      {/* Payment Dialog */}
      {renderPaymentDialog()}

      {/* Detail Dialog */}
      {renderDetailDialog()}
    </div>
  )
}