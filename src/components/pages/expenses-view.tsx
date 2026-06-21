'use client'

import { useEffect, useState, useCallback, useMemo } from 'react'
import { format, startOfMonth, endOfMonth, eachDayOfInterval, subMonths } from 'date-fns'
import { id as idLocale } from 'date-fns/locale'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts'
import {
  Plus,
  Pencil,
  Trash2,
  Wallet,
  Receipt,
  TrendingUp,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronsLeft,
  ChevronsRight,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertTriangle,
  BarChart3,
  CalendarDays,
  Tag,
} from 'lucide-react'

import { useAppStore } from '@/store/app-store'
import { toast } from 'sonner'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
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

// ── Types ────────────────────────────────────────────────────────────────────

interface Expense {
  id: string
  date: string
  category: string
  amount: number
  note: string | null
  businessId: string
  createdAt: string
  updatedAt: string
}

type SortField = 'date' | 'amount' | 'category'
type SortDir = 'asc' | 'desc'

interface SortState {
  field: SortField
  dir: SortDir
}

// ── Constants ─────────────────────────────────────────────────────────────────

const ITEMS_PER_PAGE = 10

const CATEGORIES = [
  { value: 'rent', label: 'Sewa' },
  { value: 'salary', label: 'Gaji' },
  { value: 'utilities', label: 'Listrik & Air' },
  { value: 'supplies', label: 'Perlengkapan' },
  { value: 'transport', label: 'Transportasi' },
  { value: 'other', label: 'Lainnya' },
]

// ── Helpers ────────────────────────────────────────────────────────────────────

function formatCurrency(amount: number): string {
  return `Rp ${new Intl.NumberFormat('id-ID').format(amount)}`
}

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

function getCategoryIcon(category: string): string {
  const icons: Record<string, string> = {
    rent: '🏠',
    salary: '👥',
    utilities: '⚡',
    supplies: '📦',
    transport: '🚗',
    other: '📌',
  }
  return icons[category.toLowerCase()] ?? '📌'
}

function getTodayStr(): string {
  return format(new Date(), 'yyyy-MM-dd')
}

function formatMonthYear(date: Date): string {
  return format(date, 'MMMM yyyy', { locale: idLocale })
}

// ── Skeleton Components ─────────────────────────────────────────────────────────

function KpiCardSkeleton() {
  return (
    <Card>
      <CardContent className="p-4 md:p-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-12 w-12 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3 w-28" />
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
        <Skeleton className="h-[250px] w-full rounded-lg" />
      </CardContent>
    </Card>
  )
}

function TableSkeleton() {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-6 w-16" />
              <Skeleton className="h-4 flex-1" />
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-8 w-8" />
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
}

function KpiCard({ icon, label, value, iconBg }: KpiCardProps) {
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
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ── Custom Tooltip ─────────────────────────────────────────────────────────────

function DailyExpenseTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number }>; label?: string }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border bg-background px-3 py-2 text-sm shadow-md">
      <p className="font-medium">{label}</p>
      <p className="text-rose-600">{formatCurrency(payload[0].value)}</p>
    </div>
  )
}

// ── Main Expenses View ────────────────────────────────────────────────────────

export function ExpensesView() {
  const { business } = useAppStore()

  // Data state
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  // Sort & Pagination
  const [sort, setSort] = useState<SortState>({ field: 'date', dir: 'desc' })
  const [page, setPage] = useState(1)

  // Dialog states
  const [formOpen, setFormOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null)
  const [deletingExpense, setDeletingExpense] = useState<Expense | null>(null)

  // Form state
  const [formDate, setFormDate] = useState(getTodayStr())
  const [formCategory, setFormCategory] = useState('other')
  const [formAmount, setFormAmount] = useState('')
  const [formNote, setFormNote] = useState('')

  // Current month info
  const now = useMemo(() => new Date(), [])
  const monthStart = useMemo(() => startOfMonth(now), [now])
  const monthEnd = useMemo(() => endOfMonth(now), [now])

  // ── Data Fetching ────────────────────────────────────────────────────────

  const fetchExpenses = useCallback(async () => {
    if (!business?.id) return
    setLoading(true)
    try {
      const params = new URLSearchParams({
        businessId: business.id,
        dateFrom: format(subMonths(now, 3), 'yyyy-MM-dd'),
        dateTo: format(endOfMonth(now), 'yyyy-MM-dd'),
      })
      const res = await fetch(`/api/expenses?${params}`)
      if (!res.ok) throw new Error('Gagal memuat data pengeluaran')
      const data = await res.json()
      setExpenses(data)
    } catch {
      toast.error('Gagal memuat data pengeluaran')
    } finally {
      setLoading(false)
    }
  }, [business?.id, now])

  useEffect(() => {
    fetchExpenses()
  }, [fetchExpenses])

  // ── Computed Data ────────────────────────────────────────────────────────

  // Monthly expenses (this month only)
  const monthlyExpenses = useMemo(() => {
    return expenses.filter((e) => {
      const d = new Date(e.date)
      return d >= monthStart && d <= monthEnd
    })
  }, [expenses, monthStart, monthEnd])

  const monthlyTotal = useMemo(() => monthlyExpenses.reduce((s, e) => s + e.amount, 0), [monthlyExpenses])
  const monthlyCount = useMemo(() => monthlyExpenses.length, [monthlyExpenses])
  const monthlyAvg = useMemo(() => (monthlyCount > 0 ? monthlyTotal / monthlyCount : 0), [monthlyTotal, monthlyCount])

  // Category breakdown this month
  const categoryBreakdown = useMemo(() => {
    const grouped: Record<string, number> = {}
    for (const e of monthlyExpenses) {
      grouped[e.category] = (grouped[e.category] || 0) + e.amount
    }
    return Object.entries(grouped)
      .map(([cat, amount]) => ({
        category: cat,
        amount,
        percentage: monthlyTotal > 0 ? (amount / monthlyTotal) * 100 : 0,
      }))
      .sort((a, b) => b.amount - a.amount)
  }, [monthlyExpenses, monthlyTotal])

  // Daily expense data for chart
  const dailyExpenseData = useMemo(() => {
    const days = eachDayOfInterval({ start: monthStart, end: monthEnd })
    return days.map((day) => {
      const dayStr = format(day, 'yyyy-MM-dd')
      const dayLabel = format(day, 'd MMM', { locale: idLocale })
      const total = monthlyExpenses
        .filter((e) => format(new Date(e.date), 'yyyy-MM-dd') === dayStr)
        .reduce((s, e) => s + e.amount, 0)
      return { date: dayStr, dayLabel, total }
    })
  }, [monthlyExpenses, monthStart, monthEnd])

  // ── Sorting ───────────────────────────────────────────────────────────────

  const sortedExpenses = useMemo(() => {
    return [...expenses].sort((a, b) => {
      let cmp = 0
      switch (sort.field) {
        case 'date':
          cmp = new Date(a.date).getTime() - new Date(b.date).getTime()
          break
        case 'amount':
          cmp = a.amount - b.amount
          break
        case 'category':
          cmp = getCategoryLabel(a.category).localeCompare(getCategoryLabel(b.category))
          break
      }
      return sort.dir === 'asc' ? cmp : -cmp
    })
  }, [expenses, sort])

  // Pagination
  const totalPages = Math.ceil(sortedExpenses.length / ITEMS_PER_PAGE)
  const paginatedExpenses = useMemo(() => {
    const start = (page - 1) * ITEMS_PER_PAGE
    return sortedExpenses.slice(start, start + ITEMS_PER_PAGE)
  }, [sortedExpenses, page])

  // Reset page when sort changes
  useEffect(() => {
    setPage(1)
  }, [sort])

  // ── Sort Handler ─────────────────────────────────────────────────────────

  function handleSort(field: SortField) {
    setSort((prev) => ({
      field,
      dir: prev.field === field && prev.dir === 'asc' ? 'desc' : 'asc',
    }))
  }

  function SortIcon({ field }: { field: SortField }) {
    if (sort.field !== field) return <ArrowUpDown className="ml-1 h-3.5 w-3.5" />
    return sort.dir === 'asc' ? (
      <ArrowUp className="ml-1 h-3.5 w-3.5" />
    ) : (
      <ArrowDown className="ml-1 h-3.5 w-3.5" />
    )
  }

  // ── Form Handlers ─────────────────────────────────────────────────────────

  function openAddForm() {
    setEditingExpense(null)
    setFormDate(getTodayStr())
    setFormCategory('other')
    setFormAmount('')
    setFormNote('')
    setFormOpen(true)
  }

  function openEditForm(expense: Expense) {
    setEditingExpense(expense)
    setFormDate(format(new Date(expense.date), 'yyyy-MM-dd'))
    setFormCategory(expense.category)
    setFormAmount(String(expense.amount))
    setFormNote(expense.note || '')
    setFormOpen(true)
  }

  function openDeleteDialog(expense: Expense) {
    setDeletingExpense(expense)
    setDeleteOpen(true)
  }

  async function handleSubmit() {
    if (!business?.id) return

    const amount = parseFloat(formAmount)
    if (!formCategory || isNaN(amount) || amount <= 0) {
      toast.error('Mohon lengkapi semua field dengan benar')
      return
    }

    setSaving(true)
    try {
      if (editingExpense) {
        // Update
        const res = await fetch('/api/expenses', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: editingExpense.id,
            date: formDate,
            category: formCategory,
            amount,
            note: formNote || null,
          }),
        })
        if (!res.ok) throw new Error('Gagal mengupdate pengeluaran')
        toast.success('Pengeluaran berhasil diperbarui')
      } else {
        // Create
        const res = await fetch('/api/expenses', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            businessId: business.id,
            date: formDate,
            category: formCategory,
            amount,
            note: formNote || null,
          }),
        })
        if (!res.ok) throw new Error('Gagal menambahkan pengeluaran')
        toast.success('Pengeluaran berhasil ditambahkan')
      }
      setFormOpen(false)
      fetchExpenses()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Terjadi kesalahan')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!deletingExpense) return

    setSaving(true)
    try {
      const res = await fetch(`/api/expenses?id=${deletingExpense.id}`, {
        method: 'DELETE',
      })
      if (!res.ok) throw new Error('Gagal menghapus pengeluaran')
      toast.success('Pengeluaran berhasil dihapus')
      setDeleteOpen(false)
      setDeletingExpense(null)
      fetchExpenses()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Terjadi kesalahan')
    } finally {
      setSaving(false)
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Pengeluaran</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Catat dan kelola pengeluaran bisnis Anda
          </p>
        </div>
        <Button onClick={openAddForm} className="gap-2 bg-emerald-600 hover:bg-emerald-700">
          <Plus className="h-4 w-4" />
          Tambah Pengeluaran
        </Button>
      </div>

      {/* Stats Row */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <KpiCardSkeleton />
          <KpiCardSkeleton />
          <KpiCardSkeleton />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <KpiCard
            icon={<Wallet className="h-5 w-5 text-white" />}
            label={`Total Pengeluaran ${formatMonthYear(now)}`}
            value={formatCurrency(monthlyTotal)}
            iconBg="bg-rose-500"
          />
          <KpiCard
            icon={<Receipt className="h-5 w-5 text-white" />}
            label="Jumlah Transaksi"
            value={String(monthlyCount)}
            iconBg="bg-purple-500"
          />
          <KpiCard
            icon={<TrendingUp className="h-5 w-5 text-white" />}
            label="Rata-rata Pengeluaran"
            value={formatCurrency(monthlyAvg)}
            iconBg="bg-amber-500"
          />
        </div>
      )}

      {/* Monthly Summary Card */}
      {loading ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <ChartSkeleton />
          <Card>
            <CardHeader className="pb-2">
              <Skeleton className="h-5 w-48" />
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <Skeleton className="h-6 w-6 rounded" />
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="ml-auto h-4 w-20" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Daily Expense Bar Chart */}
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-rose-500" />
                <CardTitle className="text-base font-semibold">
                  Pengeluaran Harian – {formatMonthYear(now)}
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              {dailyExpenseData.some((d) => d.total > 0) ? (
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={dailyExpenseData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
                    <XAxis
                      dataKey="dayLabel"
                      tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                      axisLine={false}
                      tickLine={false}
                      interval={Math.ceil(dailyExpenseData.length / 7)}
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
                    <Tooltip content={<DailyExpenseTooltip />} />
                    <Bar dataKey="total" fill="#e11d48" radius={[3, 3, 0, 0]} maxBarSize={20} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-[250px] flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
                  <BarChart3 className="h-10 w-10 opacity-30" />
                  <span>Belum ada pengeluaran bulan ini</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Category Breakdown */}
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <Tag className="h-5 w-5 text-purple-500" />
                <CardTitle className="text-base font-semibold">
                  Rincian per Kategori – {formatMonthYear(now)}
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              {categoryBreakdown.length > 0 ? (
                <div className="space-y-3">
                  {/* Visual bar for each category */}
                  {categoryBreakdown.map((cat) => (
                    <div key={cat.category} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <span className="text-base">{getCategoryIcon(cat.category)}</span>
                          <span className="font-medium">{getCategoryLabel(cat.category)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">{cat.percentage.toFixed(1)}%</span>
                          <span className="font-semibold">{formatCurrency(cat.amount)}</span>
                        </div>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${Math.max(2, cat.percentage)}%`,
                            backgroundColor: getCategoryColor(cat.category),
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex h-[250px] flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
                  <Wallet className="h-10 w-10 opacity-30" />
                  <span>Belum ada pengeluaran bulan ini</span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Expense Table (Desktop) */}
      {loading ? (
        <TableSkeleton />
      ) : sortedExpenses.length > 0 ? (
        <>
          {/* Desktop Table */}
          <Card className="hidden md:block">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Receipt className="h-5 w-5 text-muted-foreground" />
                  <CardTitle className="text-base font-semibold">Daftar Pengeluaran</CardTitle>
                </div>
                <span className="text-xs text-muted-foreground">
                  {sortedExpenses.length} transaksi
                </span>
              </div>
            </CardHeader>
            <CardContent className="px-0 pb-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-6">
                      <button onClick={() => handleSort('date')} className="flex items-center gap-1 hover:text-foreground transition-colors">
                        Tanggal <SortIcon field="date" />
                      </button>
                    </TableHead>
                    <TableHead>
                      <button onClick={() => handleSort('category')} className="flex items-center gap-1 hover:text-foreground transition-colors">
                        Kategori <SortIcon field="category" />
                      </button>
                    </TableHead>
                    <TableHead>Keterangan</TableHead>
                    <TableHead>
                      <button onClick={() => handleSort('amount')} className="flex items-center gap-1 hover:text-foreground transition-colors text-right w-full">
                        Jumlah <SortIcon field="amount" />
                      </button>
                    </TableHead>
                    <TableHead className="w-20 text-right pr-6">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedExpenses.map((expense) => (
                    <TableRow key={expense.id} className="group">
                      <TableCell className="pl-6">
                        <div className="flex items-center gap-2">
                          <CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />
                          <span className="text-sm">
                            {format(new Date(expense.date), 'd MMM yyyy', { locale: idLocale })}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={getCategoryBadgeClass(expense.category)}>
                          {getCategoryIcon(expense.category)} {getCategoryLabel(expense.category)}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate text-sm text-muted-foreground">
                        {expense.note || '–'}
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {formatCurrency(expense.amount)}
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={() => openEditForm(expense)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-opacity dark:hover:bg-red-950/30"
                            onClick={() => openDeleteDialog(expense)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between border-t px-6 pt-4">
                  <p className="text-xs text-muted-foreground">
                    Halaman {page} dari {totalPages}
                  </p>
                  <div className="flex items-center gap-1">
                    <Button variant="outline" size="icon" className="h-8 w-8" disabled={page === 1} onClick={() => setPage(1)}>
                      <ChevronsLeft className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="icon" className="h-8 w-8" disabled={page === 1} onClick={() => setPage(page - 1)}>
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="icon" className="h-8 w-8" disabled={page === totalPages} onClick={() => setPage(page + 1)}>
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="icon" className="h-8 w-8" disabled={page === totalPages} onClick={() => setPage(totalPages)}>
                      <ChevronsRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Mobile Card Layout */}
          <div className="space-y-3 md:hidden">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-sm font-semibold text-muted-foreground">Daftar Pengeluaran</h3>
              <span className="text-xs text-muted-foreground">{sortedExpenses.length} transaksi</span>
            </div>
            {paginatedExpenses.map((expense) => (
              <Card key={expense.id} className="overflow-hidden">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center gap-2">
                        <Badge className={getCategoryBadgeClass(expense.category)}>
                          {getCategoryIcon(expense.category)} {getCategoryLabel(expense.category)}
                        </Badge>
                      </div>
                      {expense.note && (
                        <p className="text-sm text-muted-foreground truncate">{expense.note}</p>
                      )}
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <CalendarDays className="h-3 w-3" />
                        {format(new Date(expense.date), 'd MMM yyyy', { locale: idLocale })}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className="font-bold text-sm">{formatCurrency(expense.amount)}</span>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => openEditForm(expense)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                          onClick={() => openDeleteDialog(expense)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}

            {/* Mobile Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-1 pt-2">
                <p className="text-xs text-muted-foreground">
                  Halaman {page} dari {totalPages}
                </p>
                <div className="flex items-center gap-1">
                  <Button variant="outline" size="icon" className="h-8 w-8" disabled={page === 1} onClick={() => setPage(1)}>
                    <ChevronsLeft className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="icon" className="h-8 w-8" disabled={page === 1} onClick={() => setPage(page - 1)}>
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="icon" className="h-8 w-8" disabled={page === totalPages} onClick={() => setPage(page + 1)}>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="icon" className="h-8 w-8" disabled={page === totalPages} onClick={() => setPage(totalPages)}>
                    <ChevronsRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        </>
      ) : !loading ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 p-12">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
              <Wallet className="h-8 w-8 text-muted-foreground" />
            </div>
            <div className="text-center">
              <p className="font-medium">Belum ada pengeluaran</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Mulai catat pengeluaran bisnis Anda
              </p>
            </div>
            <Button onClick={openAddForm} className="gap-2 bg-emerald-600 hover:bg-emerald-700">
              <Plus className="h-4 w-4" />
              Tambah Pengeluaran Pertama
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {/* ── Add/Edit Dialog ────────────────────────────────────────────────── */}
      <Dialog open={formOpen} onOpenChange={(open) => { setFormOpen(open); if (!open) setEditingExpense(null) }}>
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle>{editingExpense ? 'Edit Pengeluaran' : 'Tambah Pengeluaran'}</DialogTitle>
            <DialogDescription>
              {editingExpense
                ? 'Perbarui detail pengeluaran di bawah ini.'
                : 'Isi detail pengeluaran baru yang ingin dicatat.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {/* Date */}
            <div className="space-y-2">
              <Label htmlFor="expense-date">Tanggal</Label>
              <Input
                id="expense-date"
                type="date"
                value={formDate}
                onChange={(e) => setFormDate(e.target.value)}
              />
            </div>

            {/* Category */}
            <div className="space-y-2">
              <Label htmlFor="expense-category">Kategori</Label>
              <Select value={formCategory} onValueChange={setFormCategory}>
                <SelectTrigger id="expense-category">
                  <SelectValue placeholder="Pilih kategori" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((cat) => (
                    <SelectItem key={cat.value} value={cat.value}>
                      {getCategoryIcon(cat.value)} {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Amount */}
            <div className="space-y-2">
              <Label htmlFor="expense-amount">Jumlah</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-muted-foreground">
                  Rp
                </span>
                <Input
                  id="expense-amount"
                  type="number"
                  placeholder="0"
                  value={formAmount}
                  onChange={(e) => setFormAmount(e.target.value)}
                  className="pl-10"
                  min="0"
                />
              </div>
            </div>

            {/* Note */}
            <div className="space-y-2">
              <Label htmlFor="expense-note">Keterangan <span className="text-muted-foreground">(opsional)</span></Label>
              <Textarea
                id="expense-note"
                placeholder="Catatan tambahan..."
                value={formNote}
                onChange={(e) => setFormNote(e.target.value)}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter className="gap-2 pt-2">
            <Button variant="outline" onClick={() => { setFormOpen(false); setEditingExpense(null) }}>
              Batal
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={saving}
              className="bg-emerald-600 hover:bg-emerald-700 gap-2"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editingExpense ? 'Simpan Perubahan' : 'Tambah Pengeluaran'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Delete Confirmation ─────────────────────────────────────────────── */}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              Hapus Pengeluaran
            </AlertDialogTitle>
            <AlertDialogDescription>
              Apakah Anda yakin ingin menghapus pengeluaran{' '}
              <span className="font-semibold text-foreground">
                {deletingExpense
                  ? `${getCategoryLabel(deletingExpense.category)} – ${formatCurrency(deletingExpense.amount)}`
                  : ''}
              </span>
              ? Tindakan ini tidak dapat dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={saving}
              className="bg-red-600 hover:bg-red-700 gap-2"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function getCategoryColor(category: string): string {
  const colors: Record<string, string> = {
    rent: '#2563eb',
    salary: '#d97706',
    utilities: '#7c3aed',
    supplies: '#059669',
    transport: '#e11d48',
    other: '#6b7280',
  }
  return colors[category.toLowerCase()] ?? '#6b7280'
}
