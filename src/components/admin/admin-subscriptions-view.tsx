'use client'

import { useState, useEffect } from 'react'
import {
  CreditCard,
  AlertTriangle,
  TrendingUp,
  Building2,
  CheckCircle,
  XCircle,
  Clock,
} from 'lucide-react'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Skeleton } from '@/components/ui/skeleton'

import { formatRupiah } from '@/lib/format'

// ── Types ────────────────────────────────────────────────────────────────────

interface SubscriptionOverview {
  totalActive: number
  totalExpired: number
  totalInactive: number
  estimatedMonthlyRevenue: number
  planBreakdown: PlanBreakdownEntry[]
  expiringSoon: ExpiringBusiness[]
  plans: PlanDetail[]
}

interface PlanBreakdownEntry {
  plan: string
  status: string
  count: number
}

interface ExpiringBusiness {
  businessName: string
  plan: string
  expiresAt: string
}

interface PlanDetail {
  id: string
  displayName: string
  price: number
  maxProducts: number
  maxEmployees: number
  maxOutlets: number
  active: boolean
}

// ── Constants ────────────────────────────────────────────────────────────────

const PLAN_LABELS: Record<string, string> = {
  free: 'Gratis',
  starter: 'Starter',
  pro: 'Pro',
  enterprise: 'Enterprise',
}

const PLAN_COLOR_MAP: Record<string, string> = {
  free: 'bg-gray-100 text-gray-700 border-gray-200',
  starter: 'bg-blue-100 text-blue-700 border-blue-200',
  pro: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  enterprise: 'bg-purple-100 text-purple-700 border-purple-200',
}

const STATUS_BADGE_CLASSES: Record<string, string> = {
  active: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  expired: 'bg-amber-100 text-amber-700 border-amber-200',
  inactive: 'bg-red-100 text-red-700 border-red-200',
}

const STATUS_LABELS: Record<string, string> = {
  active: 'Aktif',
  expired: 'Kedaluwarsa',
  inactive: 'Nonaktif',
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(dateStr: string): string {
  const d = new Date(dateStr)
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

// ── Skeleton Components ─────────────────────────────────────────────────────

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

function SectionSkeleton({ lines = 4 }: { lines?: number }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <Skeleton className="h-5 w-48" />
      </CardHeader>
      <CardContent className="space-y-3">
        {Array.from({ length: lines }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </CardContent>
    </Card>
  )
}

// ── KPI Card ────────────────────────────────────────────────────────────────

interface KpiCardProps {
  icon: React.ReactNode
  label: string
  value: string
  iconBg: string
}

function KpiCard({ icon, label, value, iconBg }: KpiCardProps) {
  return (
    <Card className="relative overflow-hidden transition-shadow hover:shadow-md">
      <CardContent className="p-4 md:p-6">
        <div className="flex items-center gap-4">
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${iconBg}`}
          >
            {icon}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm text-muted-foreground">{label}</p>
            <p className="truncate text-2xl font-bold tracking-tight">{value}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ── Main Component ──────────────────────────────────────────────────────────

export function AdminSubscriptionsView() {
  const [data, setData] = useState<SubscriptionOverview | null>(null)
  const [loading, setLoading] = useState(true)

  async function fetchData() {
    try {
      setLoading(true)
      const res = await fetch('/api/admin/subscriptions')
      if (!res.ok) throw new Error('Gagal memuat data')
      const json = await res.json()
      setData(json)
    } catch {
      setData(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  // ── Loading state ─────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="space-y-6">
        {/* KPI skeletons */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCardSkeleton />
          <KpiCardSkeleton />
          <KpiCardSkeleton />
          <KpiCardSkeleton />
        </div>

        {/* Section skeletons */}
        <div className="grid gap-6 lg:grid-cols-2">
          <SectionSkeleton lines={4} />
          <SectionSkeleton lines={3} />
        </div>
        <SectionSkeleton lines={5} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SectionSkeleton lines={4} />
          <SectionSkeleton lines={4} />
          <SectionSkeleton lines={4} />
          <SectionSkeleton lines={4} />
        </div>
      </div>
    )
  }

  // ── No data state ────────────────────────────────────────────────────────

  if (!data) {
    return (
      <Card className="py-12">
        <CardContent className="flex flex-col items-center justify-center gap-3 text-center">
          <CreditCard className="h-12 w-12 text-muted-foreground" />
          <p className="text-lg font-medium text-muted-foreground">
            Data langganan tidak tersedia
          </p>
          <p className="text-sm text-muted-foreground">
            Terjadi kesalahan saat memuat data. Silakan coba lagi.
          </p>
        </CardContent>
      </Card>
    )
  }

  // ── Group plan breakdown by plan name ───────────────────────────────────

  const groupedByPlan = data.planBreakdown.reduce<
    Record<string, { status: string; count: number }[]>
  >((acc, entry) => {
    if (!acc[entry.plan]) acc[entry.plan] = []
    acc[entry.plan].push({ status: entry.status, count: entry.count })
    return acc
  }, {})

  // Sorted expiring soon
  const sortedExpiring = [...data.expiringSoon].sort((a, b) => {
    return new Date(a.expiresAt).getTime() - new Date(b.expiresAt).getTime()
  })

  // ── Render ──────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* ── Section 1: KPI Cards ──────────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          icon={<CheckCircle className="h-6 w-6 text-green-600" />}
          label="Langganan Aktif"
          value={String(data.totalActive)}
          iconBg="bg-green-100"
        />
        <KpiCard
          icon={<XCircle className="h-6 w-6 text-red-600" />}
          label="Langganan Kedaluwarsa"
          value={String(data.totalExpired)}
          iconBg="bg-red-100"
        />
        <KpiCard
          icon={<Clock className="h-6 w-6 text-gray-600" />}
          label="Nonaktif"
          value={String(data.totalInactive)}
          iconBg="bg-gray-100"
        />
        <KpiCard
          icon={<TrendingUp className="h-6 w-6 text-emerald-600" />}
          label="Estimasi Revenue/Bulan"
          value={formatRupiah(data.estimatedMonthlyRevenue)}
          iconBg="bg-emerald-100"
        />
      </div>

      {/* ── Section 2: Distribusi Paket ────────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <CreditCard className="h-5 w-5" />
            Distribusi Paket
          </CardTitle>
        </CardHeader>
        <CardContent>
          {data.planBreakdown.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Belum ada data distribusi paket.
            </p>
          ) : (
            <div className="space-y-4">
              {Object.entries(groupedByPlan).map(([plan, entries]) => (
                <div
                  key={plan}
                  className="flex flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                >
                  <div className="flex items-center gap-2">
                    <Badge
                      className={PLAN_COLOR_MAP[plan] ?? 'bg-muted text-muted-foreground'}
                    >
                      {PLAN_LABELS[plan] ?? plan}
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      {entries.reduce((sum, e) => sum + e.count, 0)} bisnis
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {entries.map((entry) => (
                      <Badge
                        key={entry.status}
                        className={
                          STATUS_BADGE_CLASSES[entry.status] ??
                          'bg-muted text-muted-foreground'
                        }
                      >
                        {STATUS_LABELS[entry.status] ?? entry.status}: {entry.count}
                      </Badge>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Section 3: Bisnis Segera Berakhir ──────────────────────────── */}
      {sortedExpiring.length > 0 && (
        <Card className="border-amber-300 bg-amber-50/60 dark:border-amber-700 dark:bg-amber-950/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg text-amber-800 dark:text-amber-300">
              <AlertTriangle className="h-5 w-5" />
              Bisnis Segera Berakhir
            </CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama Bisnis</TableHead>
                  <TableHead>Paket</TableHead>
                  <TableHead>Tanggal Kadaluarsa</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedExpiring.map((biz) => (
                  <TableRow key={biz.businessName + biz.expiresAt}>
                    <TableCell className="flex items-center gap-2 font-medium">
                      <Building2 className="h-4 w-4 shrink-0 text-muted-foreground" />
                      {biz.businessName}
                    </TableCell>
                    <TableCell>
                      <Badge
                        className={
                          PLAN_COLOR_MAP[biz.plan] ??
                          'bg-muted text-muted-foreground'
                        }
                      >
                        {PLAN_LABELS[biz.plan] ?? biz.plan}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-amber-700 dark:text-amber-400">
                      {formatDate(biz.expiresAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* ── Section 4: Daftar Harga Paket ───────────────────────────────── */}
      <div>
        <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold">
          <CreditCard className="h-5 w-5" />
          Daftar Harga Paket
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {data.plans.map((plan) => (
            <Card
              key={plan.id}
              className={`transition-shadow hover:shadow-md ${
                plan.active
                  ? 'border-primary/40 ring-1 ring-primary/20'
                  : 'opacity-60 grayscale'
              }`}
            >
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{plan.displayName}</CardTitle>
                  <Badge
                    className={
                      PLAN_COLOR_MAP[plan.id] ?? 'bg-muted text-muted-foreground'
                    }
                  >
                    {PLAN_LABELS[plan.id] ?? plan.id}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-2xl font-bold tracking-tight">
                    {plan.price === 0
                      ? 'Gratis'
                      : formatRupiah(plan.price)}
                  </p>
                  {plan.price > 0 && (
                    <p className="text-xs text-muted-foreground">/bulan</p>
                  )}
                </div>

                <div className="space-y-2 border-t pt-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Maks Produk</span>
                    <span className="font-medium">{plan.maxProducts}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Maks Karyawan</span>
                    <span className="font-medium">{plan.maxEmployees}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Maks Outlet</span>
                    <span className="font-medium">{plan.maxOutlets}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}
