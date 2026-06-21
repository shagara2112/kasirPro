'use client'

import { useState, useEffect } from 'react'
import {
  Building2,
  Users,
  Receipt,
  TrendingUp,
  ArrowUpRight,
  Activity,
  CreditCard,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
import { useAppStore } from '@/store/app-store'
import type { AdminDashboardStats } from '@/lib/types'
import { formatRupiah } from '@/lib/format'
import { cn } from '@/lib/utils'

// --- Plan Color Mapping ---

const PLAN_BADGE_STYLES: Record<string, string> = {
  free: 'bg-gray-100 text-gray-700 border-gray-200 hover:bg-gray-100 dark:bg-gray-800/60 dark:text-gray-300 dark:border-gray-700',
  starter: 'bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800',
  pro: 'bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800',
  enterprise: 'bg-purple-100 text-purple-700 border-purple-200 hover:bg-purple-100 dark:bg-purple-900/30 dark:text-purple-400 dark:border-purple-800',
}

const PLAN_LABELS: Record<string, string> = {
  free: 'Gratis',
  starter: 'Starter',
  pro: 'Pro',
  enterprise: 'Enterprise',
}

const BAR_COLOR = '#059669'

const MONTH_LABELS: Record<string, string> = {
  '01': 'Jan',
  '02': 'Feb',
  '03': 'Mar',
  '04': 'Apr',
  '05': 'Mei',
  '06': 'Jun',
  '07': 'Jul',
  '08': 'Agu',
  '09': 'Sep',
  '10': 'Okt',
  '11': 'Nov',
  '12': 'Des',
}

function formatMonthLabel(monthKey: string): string {
  const parts = monthKey.split('-')
  const monthNum = parts[1]
  return MONTH_LABELS[monthNum] ?? monthKey
}

// --- Skeleton Components ---

function KpiCardSkeleton() {
  return (
    <Card>
      <CardContent className="p-4 md:p-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-12 w-12 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-7 w-20" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function RevenueCardSkeleton() {
  return (
    <Card>
      <CardContent className="p-4 md:p-6">
        <Skeleton className="h-4 w-40 mb-3" />
        <Skeleton className="h-9 w-56" />
      </CardContent>
    </Card>
  )
}

function PlanDistSkeleton() {
  return (
    <Card>
      <CardHeader className="pb-2">
        <Skeleton className="h-5 w-40" />
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-7 w-24 rounded-full" />
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

function BarChartSkeleton() {
  return (
    <Card>
      <CardHeader className="pb-2">
        <Skeleton className="h-5 w-64" />
      </CardHeader>
      <CardContent>
        <Skeleton className="h-[220px] w-full rounded-lg" />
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
              <Skeleton className="h-5 w-16 rounded-full" />
              <Skeleton className="h-5 w-16 rounded-full" />
              <Skeleton className="h-4 w-10" />
              <Skeleton className="h-4 w-10" />
              <Skeleton className="h-4 w-10" />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

// --- KPI Card ---

interface KpiCardProps {
  icon: React.ReactNode
  label: string
  value: string | number
  iconBg: string
}

function KpiCard({ icon, label, value, iconBg }: KpiCardProps) {
  return (
    <Card className="relative overflow-hidden transition-shadow hover:shadow-md">
      <CardContent className="p-4 md:p-6">
        <div className="flex items-center gap-4">
          <div
            className={cn(
              'flex h-12 w-12 shrink-0 items-center justify-center rounded-full',
              iconBg
            )}
          >
            {icon}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-muted-foreground">{label}</p>
            <p className="mt-1 truncate text-xl font-bold tracking-tight">{value}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// --- Status Badge ---

function StatusBadge({ status }: { status: string }) {
  if (status === 'active') {
    return (
      <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-0 dark:bg-emerald-900/30 dark:text-emerald-400">
        Aktif
      </Badge>
    )
  }
  if (status === 'trial') {
    return (
      <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 border-0 dark:bg-blue-900/30 dark:text-blue-400">
        Trial
      </Badge>
    )
  }
  if (status === 'expired') {
    return (
      <Badge className="bg-red-100 text-red-700 hover:bg-red-100 border-0 dark:bg-red-900/30 dark:text-red-400">
        Berakhir
      </Badge>
    )
  }
  return (
    <Badge variant="secondary">
      {status}
    </Badge>
  )
}

// --- Simple Bar Chart (no library) ---

function SimpleBarChart({ data }: { data: { month: string; businesses: number }[] }) {
  const maxVal = Math.max(...data.map((d) => d.businesses), 1)

  return (
    <div className="flex items-end gap-2 sm:gap-3 h-[200px] w-full">
      {data.map((item) => {
        const heightPct = maxVal > 0 ? (item.businesses / maxVal) * 100 : 0
        return (
          <div
            key={item.month}
            className="flex flex-1 flex-col items-center justify-end h-full"
          >
            <span className="mb-1 text-xs font-semibold text-foreground">
              {item.businesses}
            </span>
            <div
              className="w-full max-w-[48px] rounded-t-md transition-all duration-500 ease-out"
              style={{
                height: `${Math.max(heightPct, 4)}%`,
                backgroundColor: BAR_COLOR,
                minHeight: '4px',
              }}
              title={`${formatMonthLabel(item.month)}: ${item.businesses} bisnis`}
            />
            <span className="mt-2 text-[11px] text-muted-foreground whitespace-nowrap">
              {formatMonthLabel(item.month)}
            </span>
          </div>
        )
      })}
    </div>
  )
}

// --- Main Component ---

export function AdminDashboardView() {
  const { adminStats, setAdminStats } = useAppStore()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchDashboard() {
      try {
        const res = await fetch('/api/admin/dashboard')
        if (!res.ok) throw new Error('Gagal memuat data dashboard admin')
        const data: AdminDashboardStats = await res.json()
        setAdminStats(data)
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Terjadi kesalahan'
        )
      } finally {
        setLoading(false)
      }
    }
    fetchDashboard()
  }, [setAdminStats])

  // --- Loading State ---
  if (loading) {
    return (
      <div className="space-y-6">
        <div className="space-y-1">
          <Skeleton className="h-8 w-72" />
          <Skeleton className="h-4 w-56" />
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <KpiCardSkeleton />
          <KpiCardSkeleton />
          <KpiCardSkeleton />
          <KpiCardSkeleton />
        </div>
        <RevenueCardSkeleton />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <PlanDistSkeleton />
          <BarChartSkeleton />
        </div>
        <TableSkeleton />
      </div>
    )
  }

  // --- Error State ---
  if (error) {
    return (
      <Card className="border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/30">
        <CardContent className="flex flex-col items-center justify-center gap-3 p-8">
          <Activity className="h-10 w-10 text-red-500" />
          <p className="text-sm font-medium text-red-700 dark:text-red-400">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="rounded-md border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-50 dark:border-red-800 dark:bg-red-950 dark:text-red-400 dark:hover:bg-red-900/40"
          >
            Coba Lagi
          </button>
        </CardContent>
      </Card>
    )
  }

  if (!adminStats) return null

  const stats = adminStats

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
          Dashboard Admin
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Ringkasan statistik platform POS Pintar
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard
          icon={<Building2 className="h-5 w-5 text-white" />}
          label="Total Bisnis"
          value={stats.totalBusinesses.toLocaleString('id-ID')}
          iconBg="bg-emerald-500"
        />
        <KpiCard
          icon={<Activity className="h-5 w-5 text-white" />}
          label="Bisnis Aktif"
          value={stats.activeBusinesses.toLocaleString('id-ID')}
          iconBg="bg-blue-500"
        />
        <KpiCard
          icon={<Users className="h-5 w-5 text-white" />}
          label="Total Pengguna"
          value={stats.totalUsers.toLocaleString('id-ID')}
          iconBg="bg-violet-500"
        />
        <KpiCard
          icon={<Receipt className="h-5 w-5 text-white" />}
          label="Total Transaksi"
          value={stats.totalTransactions.toLocaleString('id-ID')}
          iconBg="bg-amber-500"
        />
      </div>

      {/* Platform Revenue */}
      <Card className="border-emerald-200 bg-emerald-50/50 dark:border-emerald-800/60 dark:bg-emerald-950/20">
        <CardContent className="p-4 md:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/40">
              <CreditCard className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <p className="text-sm font-medium text-muted-foreground">
              Pendapatan Platform
            </p>
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
            {formatRupiah(stats.totalRevenue)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Total dari semua transaksi yang selesai
          </p>
        </CardContent>
      </Card>

      {/* Plan Distribution & Growth Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Plan Distribution */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
              <CardTitle className="text-base font-semibold">
                Distribusi Paket
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            {stats.planDistribution.length > 0 ? (
              <div className="flex flex-wrap gap-3">
                {stats.planDistribution.map((item) => {
                  const planKey = item.plan.toLowerCase()
                  return (
                    <Badge
                      key={item.plan}
                      className={cn(
                        'border px-3 py-1.5 text-xs font-medium',
                        PLAN_BADGE_STYLES[planKey] ?? 'border bg-secondary text-secondary-foreground'
                      )}
                    >
                      {PLAN_LABELS[planKey] ?? item.plan}
                      <span className="ml-1 font-semibold">
                        {item.count}
                      </span>
                    </Badge>
                  )
                })}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Belum ada data distribusi paket
              </p>
            )}
          </CardContent>
        </Card>

        {/* Business Growth Bar Chart */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
              <CardTitle className="text-base font-semibold">
                Pertumbuhan Bisnis (6 Bulan Terakhir)
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            {stats.monthlyGrowth.length > 0 ? (
              <SimpleBarChart data={stats.monthlyGrowth} />
            ) : (
              <div className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">
                Belum ada data pertumbuhan
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Businesses Table */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-muted-foreground" />
            <CardTitle className="text-base font-semibold">
              Bisnis Terbaru
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="px-0 pb-4">
          {stats.recentBusinesses.length > 0 ? (
            <div className="max-h-96 overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-6">Nama</TableHead>
                    <TableHead>Paket</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-center">Produk</TableHead>
                    <TableHead className="text-center">Pengguna</TableHead>
                    <TableHead className="text-center pr-6">Transaksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats.recentBusinesses.map((biz) => {
                    const planKey = biz.subscriptionPlan.toLowerCase()
                    return (
                      <TableRow key={biz.id}>
                        <TableCell className="pl-6">
                          <div>
                            <p className="font-medium">{biz.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {biz.createdAt
                                ? new Date(biz.createdAt).toLocaleDateString('id-ID', {
                                    day: 'numeric',
                                    month: 'short',
                                    year: 'numeric',
                                  })
                                : '-'}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            className={cn(
                              'border text-xs font-medium',
                              PLAN_BADGE_STYLES[planKey] ?? 'border bg-secondary text-secondary-foreground'
                            )}
                          >
                            {PLAN_LABELS[planKey] ?? biz.subscriptionPlan}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={biz.subscriptionStatus} />
                        </TableCell>
                        <TableCell className="text-center">
                          {biz._count.products}
                        </TableCell>
                        <TableCell className="text-center">
                          {biz._count.users}
                        </TableCell>
                        <TableCell className="text-center pr-6">
                          {biz._count.transactions}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="flex h-48 flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
              <Building2 className="h-10 w-10 opacity-30" />
              <span>Belum ada bisnis terdaftar</span>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
