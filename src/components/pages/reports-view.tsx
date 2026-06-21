'use client'

import { useEffect, useState, useCallback, useMemo } from 'react'
import { format, subDays, startOfMonth, endOfMonth } from 'date-fns'
import { id as idLocale, enUS } from 'date-fns/locale'
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts'
import {
  TrendingUp,
  ShoppingCart,
  DollarSign,
  Receipt,
  Package,
  AlertTriangle,
  BarChart3,
  PieChart as PieChartIcon,
  Filter,
  CalendarDays,
  ArrowUpRight,
  ArrowDownRight,
  FileBarChart,
  Wallet,
  Layers,
  Loader2,
  Download,
  Scale,
} from 'lucide-react'

import { useAppStore } from '@/store/app-store'
import type { Transaction } from '@/lib/types'
import { downloadCSV } from '@/lib/export'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

// ── Helpers ──────────────────────────────────────────────────────────────────

function formatCurrency(amount: number): string {
  return `Rp ${new Intl.NumberFormat('id-ID').format(amount)}`
}

const DAY_NAMES_MAP: Record<string, string> = {
  Sun: 'Min',
  Mon: 'Sen',
  Tue: 'Sel',
  Wed: 'Rab',
  Thu: 'Kam',
  Fri: 'Jum',
  Sat: 'Sab',
}

function getDayLabel(dateStr: string): string {
  const d = new Date(dateStr)
  const engDay = format(d, 'EEE', { locale: enUS })
  return DAY_NAMES_MAP[engDay] ?? engDay
}

const MONTH_NAMES: Record<string, string> = {
  '01': 'Jan', '02': 'Feb', '03': 'Mar', '04': 'Apr', '05': 'Mei', '06': 'Jun',
  '07': 'Jul', '08': 'Agu', '09': 'Sep', '10': 'Okt', '11': 'Nov', '12': 'Des',
}

function formatDateShort(dateStr: string): string {
  const d = new Date(dateStr)
  const dd = format(d, 'd')
  const mm = MONTH_NAMES[format(d, 'MM')] ?? format(d, 'MMM')
  return `${dd} ${mm}`
}

const COLORS = ['#059669', '#2563eb', '#d97706', '#7c3aed', '#e11d48', '#0891b2', '#84cc16', '#f43f5e']

type ReportType = 'sales' | 'profit' | 'inventory' | 'expense' | 'pl'

interface SalesReport {
  type: string
  totalRevenue: number
  totalProfit: number
  transactionCount: number
  avgTransactionValue: number
  dateFrom: string | null
  dateTo: string | null
}

interface ProfitReport {
  type: string
  totalProfit: number
  totalRevenue: number
  totalTax: number
  totalExpenses: number
  netProfit: number
  profitMargin: number
  dateFrom: string | null
  dateTo: string | null
}

interface InventoryProduct {
  id: string
  name: string
  sku: string | null
  buyPrice: number
  sellPrice: number
  stock: number
  minStock: number
  unit: string
  category: { name: string } | null
}

interface InventoryReport {
  type: string
  totalProducts: number
  totalStockValue: number
  lowStockCount: number
  outOfStockCount: number
  lowStockProducts: InventoryProduct[]
  outOfStockProducts: InventoryProduct[]
  categoryBreakdown: Record<string, { count: number; totalStock: number }>
}

interface ExpenseBreakdown {
  category: string
  amount: number
  percentage: number
}

interface ExpenseReport {
  type: string
  totalExpenses: number
  transactionCount: number
  breakdown: ExpenseBreakdown[]
  dateFrom: string | null
  dateTo: string | null
}

interface DailySalesData {
  date: string
  dayLabel: string
  total: number
  transactions: number
}

interface ProductProfitRow {
  name: string
  profit: number
  revenue: number
  quantity: number
}

// ── Skeleton Components ──────────────────────────────────────────────────────

function KpiCardSkeleton() {
  return (
    <Card>
      <CardContent className="p-4 md:p-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-12 w-12 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-7 w-32" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function ChartSkeleton() {
  return (
    <Card>
      <CardHeader className="pb-2">
        <Skeleton className="h-5 w-48" />
      </CardHeader>
      <CardContent>
        <Skeleton className="h-[280px] w-full rounded-lg" />
      </CardContent>
    </Card>
  )
}

function TableSkeleton() {
  return (
    <Card>
      <CardHeader className="pb-2">
        <Skeleton className="h-5 w-48" />
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 flex-1" />
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-28" />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

// ── KPI Card Component ─────────────────────────────────────────────────────────

interface KpiCardProps {
  icon: React.ReactNode
  label: string
  value: string
  iconBg?: string
  change?: { value: number; isPositive: boolean }
}

function KpiCard({ icon, label, value, iconBg, change }: KpiCardProps) {
  return (
    <Card className="relative overflow-hidden transition-shadow hover:shadow-md">
      <CardContent className="p-4 md:p-6">
        <div className="flex items-center gap-4">
          <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${iconBg ?? 'bg-muted'}`}>
            {icon}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-muted-foreground">{label}</p>
            <p className="mt-1 truncate text-xl font-bold tracking-tight">{value}</p>
            {change && (
              <div className="mt-1 flex items-center gap-1">
                {change.isPositive ? (
                  <ArrowUpRight className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <ArrowDownRight className="h-3.5 w-3.5 text-red-500" />
                )}
                <span
                  className={`text-xs font-medium ${
                    change.isPositive ? 'text-emerald-600' : 'text-red-500'
                  }`}
                >
                  {change.value > 0 ? '+' : ''}
                  {change.value}%
                </span>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ── Custom Tooltip Components ─────────────────────────────────────────────────

function CurrencyTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number; dataKey: string }>; label?: string }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border bg-background px-3 py-2 text-sm shadow-md">
      <p className="font-medium">{label}</p>
      {payload.map((item, idx) => (
        <p key={idx} className="text-emerald-600">
          {formatCurrency(item.value)}
        </p>
      ))}
    </div>
  )
}

function MultiValueTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number; name: string; color: string }>; label?: string }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border bg-background px-3 py-2 text-sm shadow-md">
      <p className="font-medium mb-1">{label}</p>
      {payload.map((item, idx) => (
        <p key={idx} className="text-xs" style={{ color: item.color }}>
          {item.name}: {formatCurrency(item.value)}
        </p>
      ))}
    </div>
  )
}

function PieTooltip({ active, payload }: { active?: boolean; payload?: Array<{ name: string; value: number; payload: { percent: number } }> }) {
  if (!active || !payload?.length) return null
  const item = payload[0]
  return (
    <div className="rounded-lg border bg-background px-3 py-2 text-sm shadow-md">
      <p className="font-medium">{item.name}</p>
      <p className="text-muted-foreground">{formatCurrency(item.value)}</p>
      <p className="text-xs text-muted-foreground">{(item.payload.percent * 100).toFixed(1)}%</p>
    </div>
  )
}

// ── Empty State ───────────────────────────────────────────────────────────────

function EmptyState({ icon, message }: { icon: React.ReactNode; message: string }) {
  return (
    <div className="flex h-[280px] flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
      {icon}
      <span>{message}</span>
    </div>
  )
}

// ── Main Reports View ─────────────────────────────────────────────────────────

export function ReportsView() {
  const { business } = useAppStore()

  const [selectedType, setSelectedType] = useState<ReportType>('sales')
  const [dateFrom, setDateFrom] = useState(() => format(subDays(new Date(), 30), 'yyyy-MM-dd'))
  const [dateTo, setDateTo] = useState(() => format(new Date(), 'yyyy-MM-dd'))
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [applying, setApplying] = useState(false)

  // Report data
  const [salesReport, setSalesReport] = useState<SalesReport | null>(null)
  const [profitReport, setProfitReport] = useState<ProfitReport | null>(null)
  const [inventoryReport, setInventoryReport] = useState<InventoryReport | null>(null)
  const [expenseReport, setExpenseReport] = useState<ExpenseReport | null>(null)

  // Transaction data for charts
  const [transactions, setTransactions] = useState<Transaction[]>([])

  // ── Data Fetching ────────────────────────────────────────────────────────

  const fetchReportData = useCallback(async (reportType: ReportType, from: string, to: string) => {
    if (!business?.id) return
    setApplying(true)
    setError(null)

    try {
      const params = new URLSearchParams({
        businessId: business.id,
        type: reportType,
        dateFrom: from,
        dateTo: to,
      })

      const res = await fetch(`/api/reports?${params}`)
      if (!res.ok) throw new Error('Gagal memuat data laporan')
      const data = await res.json()

      switch (reportType) {
        case 'sales':
          setSalesReport(data)
          break
        case 'profit':
          setProfitReport(data)
          break
        case 'inventory':
          setInventoryReport(data)
          break
        case 'expense':
          setExpenseReport(data)
          break
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan')
    } finally {
      setApplying(false)
      setLoading(false)
    }
  }, [business?.id])

  const fetchTransactions = useCallback(async (from: string, to: string) => {
    if (!business?.id) return
    try {
      const params = new URLSearchParams({
        businessId: business.id,
        dateFrom: from,
        dateTo: to,
        limit: '1000',
      })
      const res = await fetch(`/api/transactions?${params}`)
      if (res.ok) {
        const data = await res.json()
        setTransactions(data.data ?? [])
      }
    } catch {
      // Silently ignore transaction fetch errors
    }
  }, [business?.id])

  const applyFilters = useCallback(() => {
    fetchReportData(selectedType, dateFrom, dateTo)
    // Always fetch transactions for P&L + CSV export
    if (selectedType === 'sales' || selectedType === 'profit' || selectedType === 'pl') {
      fetchTransactions(dateFrom, dateTo)
    }
    // Fetch expenses for P&L
    if (selectedType === 'pl') {
      fetchReportData('expense', dateFrom, dateTo)
    }
  }, [fetchReportData, fetchTransactions, selectedType, dateFrom, dateTo])

  // ── Export transactions to CSV ──
  const handleExportCSV = useCallback(() => {
    if (!transactions.length) return
    const rows = transactions.map((t) => ({
      Invoice: t.invoiceNo,
      Tanggal: new Date(t.date).toLocaleString('id-ID'),
      Pelanggan: t.customer?.name ?? 'Umum',
      Metode: t.paymentType,
      Subtotal: t.subtotal,
      Diskon: t.discount,
      Pajak: t.tax,
      Total: t.total,
      Refund: t.refundAmount || 0,
      'Total Bersih': Math.max(0, t.total - (t.refundAmount || 0)),
      Keuntungan: t.profit,
      Status: t.status,
      Item: t.items.length,
    }))
    const dateStr = format(new Date(), 'yyyy-MM-dd')
    downloadCSV(`Laporan-Transaksi-${dateStr}`, rows)
  }, [transactions])

  // ── P&L computation ──
  const pnlData = useMemo(() => {
    const valid = transactions.filter((t) => t.status === 'completed' || t.status === 'credit')
    const grossRevenue = valid.reduce((s, t) => s + t.subtotal, 0)
    const refunds = valid.reduce((s, t) => s + (t.refundAmount || 0), 0)
    const netRevenue = grossRevenue - refunds
    const cogs = valid.reduce((s, t) => s + t.items.reduce((ss, i) => ss + i.buyPrice * i.quantity, 0), 0)
    const grossProfit = netRevenue - cogs
    const taxCollected = valid.reduce((s, t) => s + t.tax, 0)
    // Expenses from report
    const expenses = expenseReport?.totalExpenses ?? 0
    const operatingProfit = grossProfit - expenses
    return {
      grossRevenue,
      refunds,
      netRevenue,
      cogs,
      grossProfit,
      grossMargin: grossRevenue > 0 ? (grossProfit / netRevenue) * 100 : 0,
      taxCollected,
      expenses,
      operatingProfit,
    }
  }, [transactions, expenseReport])

  // Initial load
  useEffect(() => {
    applyFilters()
  }, [])

  // Fetch when tab changes
  const handleTabChange = useCallback((value: string) => {
    const newType = value as ReportType
    setSelectedType(newType)
    fetchReportData(newType, dateFrom, dateTo)
    if (newType === 'sales' || newType === 'profit') {
      fetchTransactions(dateFrom, dateTo)
    }
  }, [fetchReportData, fetchTransactions, dateFrom, dateTo])

  // ── Processed Data ───────────────────────────────────────────────────────

  const dailySalesData = useMemo<DailySalesData[]>(() => {
    const grouped: Record<string, { total: number; transactions: number }> = {}
    for (const tx of transactions) {
      if (tx.status !== 'completed') continue
      const day = format(new Date(tx.date), 'yyyy-MM-dd')
      if (!grouped[day]) grouped[day] = { total: 0, transactions: 0 }
      grouped[day].total += tx.total
      grouped[day].transactions += 1
    }
    return Object.entries(grouped)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, data]) => ({
        date,
        dayLabel: formatDateShort(date),
        ...data,
      }))
  }, [transactions])

  const dailyProfitData = useMemo(() => {
    const grouped: Record<string, { profit: number; revenue: number }> = {}
    for (const tx of transactions) {
      if (tx.status !== 'completed') continue
      const day = format(new Date(tx.date), 'yyyy-MM-dd')
      if (!grouped[day]) grouped[day] = { profit: 0, revenue: 0 }
      grouped[day].profit += tx.profit
      grouped[day].revenue += tx.total
    }
    return Object.entries(grouped)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, data]) => ({
        date,
        dayLabel: formatDateShort(date),
        ...data,
      }))
  }, [transactions])

  const topProductsByProfit = useMemo<ProductProfitRow[]>(() => {
    const productMap: Record<string, { name: string; profit: number; revenue: number; quantity: number }> = {}
    for (const tx of transactions) {
      if (tx.status !== 'completed') continue
      for (const item of tx.items) {
        if (!productMap[item.productId]) {
          productMap[item.productId] = { name: item.productName, profit: 0, revenue: 0, quantity: 0 }
        }
        productMap[item.productId].profit += item.profit
        productMap[item.productId].revenue += item.subtotal
        productMap[item.productId].quantity += item.quantity
      }
    }
    return Object.values(productMap).sort((a, b) => b.profit - a.profit).slice(0, 10)
  }, [transactions])

  const topProductsByStockValue = useMemo(() => {
    if (!inventoryReport) return []
    const products: Array<{ name: string; stockValue: number; stock: number; category: string }> = []
    // We have lowStockProducts and outOfStockProducts in the inventory report
    // For stock value chart, use categoryBreakdown as a proxy
    const cats = inventoryReport.categoryBreakdown
    return Object.entries(cats).map(([cat, data]) => ({
      name: cat,
      stockValue: data.totalStock * 5000, // Approximate since we don't have buyPrice per category
      count: data.count,
    }))
  }, [inventoryReport])

  const inventoryStockData = useMemo(() => {
    if (!inventoryReport) return []
    return inventoryReport.lowStockProducts.slice(0, 10).map((p) => ({
      name: p.name.length > 15 ? p.name.slice(0, 15) + '...' : p.name,
      stock: p.stock,
      minStock: p.minStock,
    }))
  }, [inventoryReport])

  const expensePieData = useMemo(() => {
    if (!expenseReport) return []
    return expenseReport.breakdown.map((b) => ({
      name: getCategoryLabel(b.category),
      value: b.amount,
    }))
  }, [expenseReport])

  const expensePieTotal = useMemo(() => {
    return expensePieData.reduce((sum, d) => sum + d.value, 0)
  }, [expensePieData])

  // ── Error State ───────────────────────────────────────────────────────────

  if (error && !loading) {
    return (
      <Card className="border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/30">
        <CardContent className="flex flex-col items-center justify-center gap-3 p-8">
          <AlertTriangle className="h-10 w-10 text-red-500" />
          <p className="text-sm font-medium text-red-700 dark:text-red-400">{error}</p>
          <Button variant="outline" size="sm" onClick={applyFilters}>
            Coba Lagi
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Laporan & Analitik</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Pantau performa bisnis Anda secara mendalam
          </p>
        </div>
        <div className="flex items-center gap-2">
          <FileBarChart className="h-5 w-5 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">
            {format(new Date(dateFrom), 'd MMM yyyy', { locale: idLocale })} – {format(new Date(dateTo), 'd MMM yyyy', { locale: idLocale })}
          </span>
        </div>
      </div>

      {/* Tabs + Filter Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <Tabs value={selectedType} onValueChange={handleTabChange} className="w-full sm:w-auto">
          <TabsList>
            <TabsTrigger value="sales" className="gap-1.5">
              <TrendingUp className="h-4 w-4 hidden sm:block" />
              Penjualan
            </TabsTrigger>
            <TabsTrigger value="profit" className="gap-1.5">
              <DollarSign className="h-4 w-4 hidden sm:block" />
              Keuntungan
            </TabsTrigger>
            <TabsTrigger value="inventory" className="gap-1.5">
              <Package className="h-4 w-4 hidden sm:block" />
              Inventaris
            </TabsTrigger>
            <TabsTrigger value="expense" className="gap-1.5">
              <Wallet className="h-4 w-4 hidden sm:block" />
              Pengeluaran
            </TabsTrigger>
            <TabsTrigger value="pl" className="gap-1.5">
              <Scale className="h-4 w-4 hidden sm:block" />
              Laba Rugi
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex items-end gap-2 sm:ml-auto">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Dari</Label>
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-[140px] h-9"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Sampai</Label>
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-[140px] h-9"
            />
          </div>
          <Button
            onClick={applyFilters}
            disabled={applying}
            className="h-9 gap-1.5"
          >
            {applying ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Filter className="h-4 w-4" />
            )}
            Terapkan
          </Button>
          <Button
            variant="outline"
            className="h-9 gap-1.5"
            onClick={handleExportCSV}
            disabled={!transactions.length}
          >
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* ── Sales Report ────────────────────────────────────────────────────── */}
      {selectedType === 'sales' && (
        <div className="space-y-6">
          {loading && !salesReport ? (
            <>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                <KpiCardSkeleton />
                <KpiCardSkeleton />
                <KpiCardSkeleton />
              </div>
              <ChartSkeleton />
              <TableSkeleton />
            </>
          ) : salesReport ? (
            <>
              {/* KPI Cards */}
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                <KpiCard
                  icon={<DollarSign className="h-5 w-5 text-white" />}
                  label="Total Pendapatan"
                  value={formatCurrency(salesReport.totalRevenue)}
                  iconBg="bg-emerald-500"
                />
                <KpiCard
                  icon={<ShoppingCart className="h-5 w-5 text-white" />}
                  label="Jumlah Transaksi"
                  value={String(salesReport.transactionCount)}
                  iconBg="bg-blue-500"
                />
                <KpiCard
                  icon={<Receipt className="h-5 w-5 text-white" />}
                  label="Rata-rata Transaksi"
                  value={formatCurrency(salesReport.avgTransactionValue)}
                  iconBg="bg-amber-500"
                />
              </div>

              {/* Line Chart: Daily Sales Trend */}
              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-emerald-500" />
                    <CardTitle className="text-base font-semibold">Tren Penjualan Harian</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  {dailySalesData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <AreaChart data={dailySalesData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                        <defs>
                          <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#059669" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
                        <XAxis
                          dataKey="dayLabel"
                          tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                          axisLine={false}
                          tickLine={false}
                          tickFormatter={(v: number) =>
                            v >= 1000000
                              ? `${(v / 1000000).toFixed(1)}jt`
                              : v >= 1000
                                ? `${(v / 1000).toFixed(0)}rb`
                                : String(v)
                          }
                          width={55}
                        />
                        <Tooltip content={<CurrencyTooltip />} />
                        <Area
                          type="monotone"
                          dataKey="total"
                          stroke="#059669"
                          strokeWidth={2}
                          fill="url(#salesGradient)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <EmptyState icon={<TrendingUp className="h-10 w-10 opacity-30" />} message="Belum ada data penjualan" />
                  )}
                </CardContent>
              </Card>

              {/* Table: Daily Breakdown */}
              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2">
                    <Receipt className="h-5 w-5 text-blue-500" />
                    <CardTitle className="text-base font-semibold">Rincian Penjualan Harian</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="px-0 pb-4">
                  {dailySalesData.length > 0 ? (
                    <div className="max-h-96 overflow-y-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="pl-6">Tanggal</TableHead>
                            <TableHead className="text-right">Jumlah Transaksi</TableHead>
                            <TableHead className="text-right pr-6">Total Pendapatan</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {[...dailySalesData].reverse().map((row) => (
                            <TableRow key={row.date}>
                              <TableCell className="pl-6 font-medium">{row.dayLabel}</TableCell>
                              <TableCell className="text-right">{row.transactions}</TableCell>
                              <TableCell className="text-right pr-6 font-medium">{formatCurrency(row.total)}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  ) : (
                    <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
                      Belum ada data penjualan
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          ) : null}
        </div>
      )}

      {/* ── Profit Report ───────────────────────────────────────────────────── */}
      {selectedType === 'profit' && (
        <div className="space-y-6">
          {loading && !profitReport ? (
            <>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                <KpiCardSkeleton />
                <KpiCardSkeleton />
                <KpiCardSkeleton />
              </div>
              <ChartSkeleton />
              <TableSkeleton />
            </>
          ) : profitReport ? (
            <>
              {/* KPI Cards */}
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                <KpiCard
                  icon={<DollarSign className="h-5 w-5 text-white" />}
                  label="Total Keuntungan"
                  value={formatCurrency(profitReport.totalProfit)}
                  iconBg="bg-emerald-500"
                />
                <KpiCard
                  icon={<TrendingUp className="h-5 w-5 text-white" />}
                  label="Margin Keuntungan"
                  value={`${profitReport.profitMargin.toFixed(1)}%`}
                  iconBg="bg-blue-500"
                />
                <KpiCard
                  icon={<Wallet className="h-5 w-5 text-white" />}
                  label="Laba Bersih (setelah biaya)"
                  value={formatCurrency(profitReport.netProfit)}
                  iconBg="bg-purple-500"
                />
              </div>

              {/* Bar Chart: Daily Profit Trend */}
              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-emerald-500" />
                    <CardTitle className="text-base font-semibold">Tren Keuntungan Harian</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  {dailyProfitData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={dailyProfitData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
                        <XAxis
                          dataKey="dayLabel"
                          tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                          axisLine={false}
                          tickLine={false}
                          tickFormatter={(v: number) =>
                            v >= 1000000
                              ? `${(v / 1000000).toFixed(1)}jt`
                              : v >= 1000
                                ? `${(v / 1000).toFixed(0)}rb`
                                : String(v)
                          }
                          width={55}
                        />
                        <Tooltip content={<MultiValueTooltip />} />
                        <Bar dataKey="profit" name="Keuntungan" fill="#059669" radius={[4, 4, 0, 0]} maxBarSize={40} />
                        <Bar dataKey="revenue" name="Pendapatan" fill="#2563eb" radius={[4, 4, 0, 0]} maxBarSize={40} opacity={0.4} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <EmptyState icon={<TrendingUp className="h-10 w-10 opacity-30" />} message="Belum ada data keuntungan" />
                  )}
                </CardContent>
              </Card>

              {/* Table: Top 10 Products by Profit */}
              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2">
                    <Package className="h-5 w-5 text-amber-500" />
                    <CardTitle className="text-base font-semibold">Top 10 Produk Paling Menguntungkan</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="px-0 pb-4">
                  {topProductsByProfit.length > 0 ? (
                    <div className="max-h-96 overflow-y-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="w-12 pl-6">#</TableHead>
                            <TableHead>Nama Produk</TableHead>
                            <TableHead className="text-right">Qty Terjual</TableHead>
                            <TableHead className="text-right">Pendapatan</TableHead>
                            <TableHead className="text-right pr-6">Keuntungan</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {topProductsByProfit.map((product, idx) => (
                            <TableRow key={idx}>
                              <TableCell className="pl-6">
                                <Badge
                                  variant="secondary"
                                  className={
                                    idx === 0
                                      ? 'bg-amber-100 text-amber-700 hover:bg-amber-100 border-0'
                                      : idx === 1
                                        ? 'bg-gray-100 text-gray-600 hover:bg-gray-100 border-0'
                                        : idx === 2
                                          ? 'bg-orange-100 text-orange-700 hover:bg-orange-100 border-0'
                                          : ''
                                  }
                                >
                                  {idx + 1}
                                </Badge>
                              </TableCell>
                              <TableCell className="font-medium">{product.name}</TableCell>
                              <TableCell className="text-right">{product.quantity}</TableCell>
                              <TableCell className="text-right">{formatCurrency(product.revenue)}</TableCell>
                              <TableCell className="text-right pr-6 font-medium text-emerald-600">
                                {formatCurrency(product.profit)}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  ) : (
                    <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
                      Belum ada data produk
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          ) : null}
        </div>
      )}

      {/* ── Inventory Report ─────────────────────────────────────────────────── */}
      {selectedType === 'inventory' && (
        <div className="space-y-6">
          {loading && !inventoryReport ? (
            <>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                <KpiCardSkeleton />
                <KpiCardSkeleton />
                <KpiCardSkeleton />
              </div>
              <ChartSkeleton />
              <TableSkeleton />
            </>
          ) : inventoryReport ? (
            <>
              {/* KPI Cards */}
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                <KpiCard
                  icon={<Package className="h-5 w-5 text-white" />}
                  label="Total Produk"
                  value={String(inventoryReport.totalProducts)}
                  iconBg="bg-blue-500"
                />
                <KpiCard
                  icon={<AlertTriangle className="h-5 w-5 text-white" />}
                  label="Stok Rendah"
                  value={String(inventoryReport.lowStockCount)}
                  iconBg="bg-amber-500"
                />
                <KpiCard
                  icon={<Layers className="h-5 w-5 text-white" />}
                  label="Nilai Inventaris"
                  value={formatCurrency(inventoryReport.totalStockValue)}
                  iconBg="bg-emerald-500"
                />
              </div>

              {/* Low Stock Alert */}
              {inventoryReport.lowStockCount > 0 && (
                <Card className="border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30">
                  <CardContent className="flex flex-col items-start gap-3 p-4 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/50">
                        <AlertTriangle className="h-5 w-5 text-amber-600" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                          {inventoryReport.lowStockCount} produk dengan stok rendah
                        </p>
                        <p className="text-xs text-amber-700/80 dark:text-amber-400/70">
                          {inventoryReport.outOfStockCount} produk sudah habis stok.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Bar Chart: Category Breakdown */}
              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-blue-500" />
                    <CardTitle className="text-base font-semibold">Distribusi Stok per Kategori</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  {inventoryStockData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart data={inventoryStockData} layout="vertical" margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
                        <XAxis
                          type="number"
                          tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                          axisLine={false}
                          tickLine={false}
                          tickFormatter={(v: number) =>
                            v >= 1000000
                              ? `${(v / 1000000).toFixed(1)}jt`
                              : v >= 1000
                                ? `${(v / 1000).toFixed(0)}rb`
                                : String(v)
                          }
                          width={55}
                        />
                        <YAxis
                          type="category"
                          dataKey="name"
                          tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }}
                          axisLine={false}
                          tickLine={false}
                          width={120}
                        />
                        <Tooltip content={<CurrencyTooltip />} />
                        <Bar dataKey="stockValue" fill="#2563eb" radius={[0, 4, 4, 0]} maxBarSize={24} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <EmptyState icon={<Package className="h-10 w-10 opacity-30" />} message="Belum ada data inventaris" />
                  )}
                </CardContent>
              </Card>

              {/* Table: Low Stock Products */}
              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-amber-500" />
                    <CardTitle className="text-base font-semibold">Produk Stok Rendah</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="px-0 pb-4">
                  {inventoryReport.lowStockProducts.length > 0 ? (
                    <div className="max-h-96 overflow-y-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="pl-6">Nama Produk</TableHead>
                            <TableHead>Kategori</TableHead>
                            <TableHead className="text-right">Stok Saat Ini</TableHead>
                            <TableHead className="text-right">Stok Minimum</TableHead>
                            <TableHead className="text-right pr-6">Status</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {inventoryReport.lowStockProducts.map((product) => (
                            <TableRow key={product.id}>
                              <TableCell className="pl-6 font-medium">{product.name}</TableCell>
                              <TableCell className="text-muted-foreground">
                                {product.category?.name ?? 'Tanpa Kategori'}
                              </TableCell>
                              <TableCell className="text-right font-medium">
                                {product.stock} {product.unit}
                              </TableCell>
                              <TableCell className="text-right text-muted-foreground">
                                {product.minStock} {product.unit}
                              </TableCell>
                              <TableCell className="text-right pr-6">
                                {product.stock <= 0 ? (
                                  <Badge className="bg-red-100 text-red-700 hover:bg-red-100 border-0 dark:bg-red-900/30 dark:text-red-400">
                                    Habis
                                  </Badge>
                                ) : (
                                  <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-0 dark:bg-amber-900/30 dark:text-amber-400">
                                    Rendah
                                  </Badge>
                                )}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  ) : (
                    <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
                      <div className="flex flex-col items-center gap-2">
                        <Package className="h-10 w-10 opacity-30" />
                        <span>Semua stok dalam kondisi aman</span>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          ) : null}
        </div>
      )}

      {/* ── Expense Report ───────────────────────────────────────────────────── */}
      {selectedType === 'expense' && (
        <div className="space-y-6">
          {loading && !expenseReport ? (
            <>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                <KpiCardSkeleton />
                <KpiCardSkeleton />
              </div>
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <ChartSkeleton />
                <TableSkeleton />
              </div>
            </>
          ) : expenseReport ? (
            <>
              {/* KPI Cards */}
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                <KpiCard
                  icon={<Wallet className="h-5 w-5 text-white" />}
                  label="Total Pengeluaran"
                  value={formatCurrency(expenseReport.totalExpenses)}
                  iconBg="bg-rose-500"
                />
                <KpiCard
                  icon={<PieChartIcon className="h-5 w-5 text-white" />}
                  label="Jumlah Transaksi"
                  value={String(expenseReport.transactionCount)}
                  iconBg="bg-purple-500"
                />
                {expenseReport.breakdown.length > 0 && (
                  <KpiCard
                    icon={<BarChart3 className="h-5 w-5 text-white" />}
                    label="Kategori Terbesar"
                    value={getCategoryLabel(expenseReport.breakdown[0].category)}
                    iconBg="bg-amber-500"
                  />
                )}
              </div>

              {/* Pie Chart + Category Table */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Pie Chart */}
                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2">
                      <PieChartIcon className="h-5 w-5 text-purple-500" />
                      <CardTitle className="text-base font-semibold">Pengeluaran per Kategori</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {expensePieData.length > 0 && expensePieTotal > 0 ? (
                      <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start sm:gap-6">
                        <ResponsiveContainer width="100%" height={220} className="max-w-[220px]">
                          <PieChart>
                            <Pie
                              data={expensePieData}
                              cx="50%"
                              cy="50%"
                              innerRadius={55}
                              outerRadius={90}
                              paddingAngle={3}
                              dataKey="value"
                              strokeWidth={0}
                            >
                              {expensePieData.map((_, index) => (
                                <Cell
                                  key={`cell-${index}`}
                                  fill={COLORS[index % COLORS.length]}
                                />
                              ))}
                            </Pie>
                            <Tooltip content={<PieTooltip />} />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="flex flex-1 flex-col gap-2.5">
                          {expensePieData.map((entry, index) => {
                            const pct = expensePieTotal > 0 ? ((entry.value / expensePieTotal) * 100).toFixed(1) : '0'
                            return (
                              <div key={entry.name} className="flex items-center gap-2 text-sm">
                                <span
                                  className="h-3 w-3 shrink-0 rounded-full"
                                  style={{ backgroundColor: COLORS[index % COLORS.length] }}
                                />
                                <span className="flex-1 text-muted-foreground">{entry.name}</span>
                                <span className="font-medium">{pct}%</span>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    ) : (
                      <EmptyState icon={<Wallet className="h-10 w-10 opacity-30" />} message="Belum ada data pengeluaran" />
                    )}
                  </CardContent>
                </Card>

                {/* Category Breakdown Table */}
                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2">
                      <BarChart3 className="h-5 w-5 text-amber-500" />
                      <CardTitle className="text-base font-semibold">Rincian per Kategori</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="px-0 pb-4">
                    {expenseReport.breakdown.length > 0 ? (
                      <div className="max-h-80 overflow-y-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="pl-6">Kategori</TableHead>
                              <TableHead className="text-right">Jumlah</TableHead>
                              <TableHead className="text-right pr-6">Persentase</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {expenseReport.breakdown.map((item) => (
                              <TableRow key={item.category}>
                                <TableCell className="pl-6">
                                  <Badge className={getCategoryBadgeClass(item.category)}>
                                    {getCategoryLabel(item.category)}
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-right font-medium">
                                  {formatCurrency(item.amount)}
                                </TableCell>
                                <TableCell className="text-right pr-6 text-muted-foreground">
                                  {item.percentage.toFixed(1)}%
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    ) : (
                      <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
                        Belum ada data pengeluaran
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </>
          ) : null}
        </div>
      )}

      {/* ── Profit & Loss Report (Laba Rugi) ─────────────────────────────────── */}
      {selectedType === 'pl' && (
        <div className="space-y-4">
          {!transactions.length ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center gap-2 p-12">
                <Scale className="h-10 w-10 text-muted-foreground/30" />
                <p className="text-sm text-muted-foreground">Belum ada data transaksi pada periode ini</p>
              </CardContent>
            </Card>
          ) : (
            <>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Scale className="h-4 w-4 text-emerald-600" />
                    Laporan Laba Rugi
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="mx-auto max-w-2xl space-y-1">
                    <PLRow label="Pendapatan Kotor" value={pnlData.grossRevenue} />
                    <PLRow label="Pengembalian (Refund)" value={-pnlData.refunds} negative />
                    <div className="border-t pt-2">
                      <PLRow label="Pendapatan Bersih" value={pnlData.netRevenue} bold />
                    </div>
                    <PLRow label="Harga Pokok Penjualan (HPP)" value={-pnlData.cogs} negative />
                    <div className="border-t pt-2">
                      <PLRow label="Laba Kotor" value={pnlData.grossProfit} bold />
                      <p className="pl-4 text-xs text-muted-foreground">Margin: {pnlData.grossMargin.toFixed(1)}%</p>
                    </div>
                    <PLRow label="Beban Operasional (Pengeluaran)" value={-pnlData.expenses} negative />
                    <div className="border-t-2 border-slate-300 dark:border-slate-700 pt-2">
                      <PLRow label="LABA BERSIH" value={pnlData.operatingProfit} bold highlight={pnlData.operatingProfit >= 0 ? 'pos' : 'neg'} />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Ringkasan Pajak (PPN)</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-lg border p-3">
                      <p className="text-xs text-muted-foreground">Pajak Diterima</p>
                      <p className="text-lg font-bold">{formatCurrency(pnlData.taxCollected)}</p>
                      <p className="text-xs text-muted-foreground">Pajak dipungut dari customer</p>
                    </div>
                    <div className="rounded-lg border p-3">
                      <p className="text-xs text-muted-foreground">Pendapatan (sebelum pajak)</p>
                      <p className="text-lg font-bold">{formatCurrency(pnlData.netRevenue)}</p>
                    </div>
                    <div className="rounded-lg border p-3">
                      <p className="text-xs text-muted-foreground">Estimasi Setoran PPN</p>
                      <p className="text-lg font-bold text-blue-600">{formatCurrency(pnlData.taxCollected)}</p>
                      <p className="text-xs text-muted-foreground">Untuk lapor SPT</p>
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground">
                    Catatan: Angka pajak adalah PPN yang dipungut dari pelanggan. Konsultasikan dengan akuntan untuk pelaporan resmi.
                  </p>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      )}
    </div>
  )
}

function PLRow({
  label,
  value,
  bold,
  negative,
  highlight,
}: {
  label: string
  value: number
  bold?: boolean
  negative?: boolean
  highlight?: 'pos' | 'neg'
}) {
  const color = highlight === 'pos' ? 'text-emerald-600' : highlight === 'neg' ? 'text-red-600' : negative ? 'text-red-600' : ''
  return (
    <div className={`flex items-center justify-between py-1 ${bold ? 'font-bold' : ''}`}>
      <span className={bold ? '' : 'text-sm text-muted-foreground'}>{label}</span>
      <span className={color}>{formatCurrency(value)}</span>
    </div>
  )
}

// ── Shared Helpers ──────────────────────────────────────────────────────────────

function getCategoryLabel(category: string): string {
  const labels: Record<string, string> = {
    rent: 'Sewa',
    salary: 'Gaji',
    utilities: 'Listrik & Air',
    supplies: 'Perlengkapan',
    transport: 'Transportasi',
    other: 'Lainnya',
  }
  return labels[category.toLowerCase()] ?? category
}

function getCategoryBadgeClass(category: string): string {
  const classes: Record<string, string> = {
    rent: 'bg-blue-100 text-blue-700 hover:bg-blue-100 border-0 dark:bg-blue-900/30 dark:text-blue-400',
    salary: 'bg-amber-100 text-amber-700 hover:bg-amber-100 border-0 dark:bg-amber-900/30 dark:text-amber-400',
    utilities: 'bg-purple-100 text-purple-700 hover:bg-purple-100 border-0 dark:bg-purple-900/30 dark:text-purple-400',
    supplies: 'bg-green-100 text-green-700 hover:bg-green-100 border-0 dark:bg-green-900/30 dark:text-green-400',
    transport: 'bg-rose-100 text-rose-700 hover:bg-rose-100 border-0 dark:bg-rose-900/30 dark:text-rose-400',
    other: 'bg-gray-100 text-gray-600 hover:bg-gray-100 border-0 dark:bg-gray-800/30 dark:text-gray-400',
  }
  return classes[category.toLowerCase()] ?? 'bg-gray-100 text-gray-600 hover:bg-gray-100 border-0'
}
