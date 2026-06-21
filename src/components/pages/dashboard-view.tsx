'use client'

import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import { id as idLocale, enUS } from 'date-fns/locale'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import {
  ShoppingCart,
  Receipt,
  TrendingUp,
  Users,
  AlertTriangle,
  ArrowRight,
  Package,
  ArrowUpRight,
  ArrowDownRight,
  Truck,
  ArrowDownLeft,
  HandCoins,
} from 'lucide-react'

import { useAppStore } from '@/store/app-store'
import type { DashboardStats } from '@/lib/types'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

// --- Helpers ---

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

function getFormattedDate(): string {
  const today = new Date()
  return format(today, 'EEEE, d MMMM yyyy', { locale: idLocale })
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

const PIE_COLORS = ['#059669', '#2563eb', '#d97706', '#7c3aed', '#e11d48']

// --- Skeleton Components ---

function KpiCardSkeleton() {
  return (
    <Card>
      <CardContent className="p-4 md:p-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-12 w-12 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-7 w-32" />
            <Skeleton className="h-3 w-16" />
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
              <Skeleton className="h-4 w-6" />
              <Skeleton className="h-4 flex-1" />
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-24" />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

// --- KPI Card Component ---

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

// --- Custom Tooltip ---

function BarTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number }>; label?: string }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border bg-background px-3 py-2 text-sm shadow-md">
      <p className="font-medium">{label}</p>
      <p className="text-emerald-600">{formatCurrency(payload[0].value)}</p>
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

// --- Rank Badge ---

function RankBadge({ rank }: { rank: number }) {
  if (rank === 1) return <Badge className="bg-amber-500 hover:bg-amber-600 text-white border-0 text-xs">🥇 1</Badge>
  if (rank === 2) return <Badge className="bg-gray-400 hover:bg-gray-500 text-white border-0 text-xs">🥈 2</Badge>
  if (rank === 3) return <Badge className="bg-amber-700 hover:bg-amber-800 text-white border-0 text-xs">🥉 3</Badge>
  return <span className="inline-flex h-5 w-5 items-center justify-center text-xs text-muted-foreground">{rank}</span>
}

// --- Main Dashboard View ---

export function DashboardView() {
  const { user, business, dashboardStats, setDashboardStats, navigate } = useAppStore()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchDashboard() {
      if (!business?.id) return
      try {
        const res = await fetch(`/api/dashboard?businessId=${business.id}`)
        if (!res.ok) throw new Error('Gagal memuat data dashboard')
        const data: DashboardStats = await res.json()
        setDashboardStats(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Terjadi kesalahan')
      } finally {
        setLoading(false)
      }
    }
    fetchDashboard()
  }, [business?.id, setDashboardStats])

  const chartData = dashboardStats?.salesByDay.map((d) => ({
    ...d,
    dayLabel: getDayLabel(d.date),
  }))

  const pieData = dashboardStats?.paymentMethodBreakdown.map((pm) => ({
    name: getPaymentLabel(pm.paymentType),
    value: pm.total,
  }))

  const pieTotal = pieData?.reduce((sum, d) => sum + d.value, 0) ?? 0

  // --- Loading State ---
  if (loading) {
    return (
      <div className="space-y-6">
        <div className="space-y-1">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-4 w-56" />
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          <KpiCardSkeleton />
          <KpiCardSkeleton />
          <KpiCardSkeleton />
          <KpiCardSkeleton />
          <KpiCardSkeleton />
          <KpiCardSkeleton />
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <ChartSkeleton />
          <ChartSkeleton />
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <TableSkeleton />
          <TableSkeleton />
        </div>
      </div>
    )
  }

  // --- Error State ---
  if (error) {
    return (
      <Card className="border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/30">
        <CardContent className="flex flex-col items-center justify-center gap-3 p-8">
          <AlertTriangle className="h-10 w-10 text-red-500" />
          <p className="text-sm font-medium text-red-700 dark:text-red-400">{error}</p>
          <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
            Coba Lagi
          </Button>
        </CardContent>
      </Card>
    )
  }

  const stats = dashboardStats
  if (!stats) return null

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
          Selamat Datang, {user?.name ?? 'Pengguna'}!
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {business?.name}
        </p>
        <p className="mt-0.5 text-sm font-medium text-muted-foreground/80">
          {getFormattedDate()}
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        <KpiCard
          icon={<ShoppingCart className="h-5 w-5 text-white" />}
          label="Penjualan Hari Ini"
          value={formatCurrency(stats.todaySales)}
          change={{ value: 12.5, isPositive: true }}
          iconBg="bg-emerald-500"
        />
        <KpiCard
          icon={<Receipt className="h-5 w-5 text-white" />}
          label="Transaksi Hari Ini"
          value={String(stats.todayTransactions)}
          change={{ value: 8.2, isPositive: true }}
          iconBg="bg-blue-500"
        />
        <KpiCard
          icon={<TrendingUp className="h-5 w-5 text-white" />}
          label="Keuntungan Hari Ini"
          value={formatCurrency(stats.todayProfit)}
          change={{ value: 5.1, isPositive: true }}
          iconBg="bg-amber-500"
        />
        <KpiCard
          icon={<Truck className="h-5 w-5 text-white" />}
          label="Pembelian Hari Ini"
          value={formatCurrency(stats.todayPurchaseTotal ?? 0)}
          change={{ value: -2.3, isPositive: false }}
          iconBg="bg-orange-500"
        />
        <KpiCard
          icon={<ArrowDownLeft className="h-5 w-5 text-white" />}
          label="Piutang (Receivable)"
          value={formatCurrency(stats.totalReceivables ?? 0)}
          iconBg="bg-red-500"
        />
        <KpiCard
          icon={<ArrowUpRight className="h-5 w-5 text-white" />}
          label="Hutang (Payable)"
          value={formatCurrency(stats.totalPayables ?? 0)}
          iconBg="bg-amber-600"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Bar Chart - Sales 7 Days */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Penjualan 7 Hari Terakhir</CardTitle>
          </CardHeader>
          <CardContent>
            {chartData && chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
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
                    width={50}
                  />
                  <Tooltip content={<BarTooltip />} cursor={{ fill: 'hsl(var(--muted) / 0.5)' }} />
                  <Bar dataKey="total" fill="#059669" radius={[4, 4, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-[280px] items-center justify-center text-sm text-muted-foreground">
                Belum ada data penjualan
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pie Chart - Payment Methods */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Metode Pembayaran Hari Ini</CardTitle>
          </CardHeader>
          <CardContent>
            {pieData && pieData.length > 0 && pieTotal > 0 ? (
              <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start sm:gap-6">
                <ResponsiveContainer width="100%" height={200} className="max-w-[200px]">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={85}
                      paddingAngle={3}
                      dataKey="value"
                      strokeWidth={0}
                    >
                      {pieData.map((_, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={PIE_COLORS[index % PIE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip content={<PieTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex flex-1 flex-wrap gap-3">
                  {pieData.map((entry, index) => {
                    const pct = pieTotal > 0 ? ((entry.value / pieTotal) * 100).toFixed(1) : '0'
                    return (
                      <div key={entry.name} className="flex items-center gap-2 text-sm">
                        <span
                          className="h-3 w-3 shrink-0 rounded-full"
                          style={{ backgroundColor: PIE_COLORS[index % PIE_COLORS.length] }}
                        />
                        <span className="text-muted-foreground">{entry.name}</span>
                        <span className="font-medium">{pct}%</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : (
              <div className="flex h-[280px] flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
                <Receipt className="h-10 w-10 opacity-30" />
                <span>Belum ada transaksi hari ini</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Tables Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Top Products */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Produk Terlaris Bulan Ini</CardTitle>
          </CardHeader>
          <CardContent className="px-0 pb-4">
            {stats.topProducts.length > 0 ? (
              <div className="max-h-80 overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12 pl-6">#</TableHead>
                      <TableHead>Nama Produk</TableHead>
                      <TableHead className="text-right">Qty Terjual</TableHead>
                      <TableHead className="text-right pr-6">Pendapatan</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {stats.topProducts.slice(0, 5).map((product, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="pl-6">
                          <RankBadge rank={idx + 1} />
                        </TableCell>
                        <TableCell className="font-medium">{product.name}</TableCell>
                        <TableCell className="text-right">{product.quantity}</TableCell>
                        <TableCell className="text-right pr-6">
                          {formatCurrency(product.revenue)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="flex h-48 flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
                <Package className="h-10 w-10 opacity-30" />
                <span>Belum ada data penjualan bulan ini</span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Transactions */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Transaksi Terbaru</CardTitle>
          </CardHeader>
          <CardContent className="px-0 pb-4">
            {stats.recentTransactions.length > 0 ? (
              <div className="max-h-80 overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="pl-6">Invoice</TableHead>
                      <TableHead>Waktu</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead className="text-right pr-6">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {stats.recentTransactions.slice(0, 5).map((tx) => (
                      <TableRow
                        key={tx.id}
                        className="cursor-pointer hover:bg-muted/50 transition-colors"
                        onClick={() => navigate('sales')}
                      >
                        <TableCell className="pl-6 font-mono text-xs font-medium">
                          {tx.invoiceNo}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {format(new Date(tx.date), 'HH:mm', { locale: idLocale })}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {formatCurrency(tx.total)}
                        </TableCell>
                        <TableCell className="text-right pr-6">
                          {tx.status === 'completed' ? (
                            <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-0 dark:bg-emerald-900/30 dark:text-emerald-400">
                              Selesai
                            </Badge>
                          ) : tx.status === 'void' ? (
                            <Badge className="bg-red-100 text-red-700 hover:bg-red-100 border-0 dark:bg-red-900/30 dark:text-red-400">
                              Batal
                            </Badge>
                          ) : (
                            <Badge variant="secondary">
                              {tx.status === 'pending' ? 'Menunggu' : tx.status}
                            </Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="flex h-48 flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
                <Receipt className="h-10 w-10 opacity-30" />
                <span>Belum ada transaksi</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Low Stock Alert or Quick Actions */}
      {stats.lowStockProducts > 0 ? (
        <Card className="border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30">
          <CardContent className="flex flex-col items-start gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/50">
                <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                  Perhatian: {stats.lowStockProducts} produk dengan stok rendah
                </p>
                <p className="text-xs text-amber-700/80 dark:text-amber-400/70">
                  Segera lakukan penyesuaian stok untuk menghindari kehabisan produk.
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="shrink-0 border-amber-400 text-amber-700 hover:bg-amber-100 dark:border-amber-700 dark:text-amber-300 dark:hover:bg-amber-900/40"
              onClick={() => navigate('inventory')}
            >
              Lihat Inventaris
              <ArrowRight className="ml-1.5 h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-4 md:p-6">
            <p className="mb-3 text-sm font-medium text-muted-foreground">Aksi Cepat</p>
            <div className="flex flex-wrap gap-3">
              <Button onClick={() => navigate('pos')} className="gap-2">
                <Receipt className="h-4 w-4" />
                Buka Kasir
              </Button>
              <Button variant="outline" onClick={() => navigate('products')} className="gap-2">
                <Package className="h-4 w-4" />
                Kelola Produk
              </Button>
              <Button variant="outline" onClick={() => navigate('reports')} className="gap-2">
                <TrendingUp className="h-4 w-4" />
                Lihat Laporan
              </Button>
              <Button variant="outline" onClick={() => navigate('purchases')} className="gap-2">
                <Truck className="h-4 w-4" />
                Pembelian
              </Button>
              <Button variant="outline" onClick={() => navigate('debts')} className="gap-2">
                <HandCoins className="h-4 w-4" />
                Hutang & Piutang
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}