'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  UserCheck,
  UserX,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronsLeft,
  ChevronsRight,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Eye,
  EyeOff,
  ShieldCheck,
  Briefcase,
} from 'lucide-react'

import { useAppStore } from '@/store/app-store'
import type { Employee } from '@/lib/types'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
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
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
  InputOTPSeparator,
} from '@/components/ui/input-otp'

// ── Helpers ──────────────────────────────────────────────────────────────────

const ITEMS_PER_PAGE = 10

type SortField = 'name' | 'role'
type SortDir = 'asc' | 'desc'

interface SortState {
  field: SortField
  dir: SortDir
}

const ROLE_OPTIONS = [
  { value: 'cashier', label: 'Kasir' },
  { value: 'manager', label: 'Manager' },
  { value: 'warehouse', label: 'Gudang' },
] as const

interface EmployeeFormData {
  name: string
  email: string
  phone: string
  role: string
  pin: string
  isActive: boolean
}

const emptyForm: EmployeeFormData = {
  name: '',
  email: '',
  phone: '',
  role: 'cashier',
  pin: '',
  isActive: true,
}

const ROLE_BADGE: Record<string, { className: string; label: string }> = {
  cashier: { className: 'bg-blue-100 text-blue-700 hover:bg-blue-100', label: 'Kasir' },
  manager: { className: 'bg-amber-100 text-amber-700 hover:bg-amber-100', label: 'Manager' },
  warehouse: { className: 'bg-purple-100 text-purple-700 hover:bg-purple-100', label: 'Gudang' },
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

// ── Mobile Employee Card ─────────────────────────────────────────────────────

function EmployeeCardMobile({
  employee,
  decodedPin,
  revealedPins,
  onEdit,
  onDelete,
  onTogglePin,
}: {
  employee: Employee
  decodedPin: string
  revealedPins: Set<string>
  onEdit: (e: Employee) => void
  onDelete: (e: Employee) => void
  onTogglePin: (id: string) => void
}) {
  const roleBadge = ROLE_BADGE[employee.role] || ROLE_BADGE.cashier
  const isRevealed = revealedPins.has(employee.id)

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h3 className="truncate text-sm font-semibold">{employee.name}</h3>
              {employee.isActive ? (
                <Badge className="shrink-0 bg-emerald-100 text-emerald-700 hover:bg-emerald-100">
                  Aktif
                </Badge>
              ) : (
                <Badge variant="secondary" className="shrink-0 text-muted-foreground">
                  Nonaktif
                </Badge>
              )}
            </div>
            <div className="mt-1 flex items-center gap-2">
              <Badge className={roleBadge.className}>{roleBadge.label}</Badge>
            </div>
          </div>
          <div className="flex shrink-0 gap-1">
            <Button variant="ghost" size="icon" className="size-8" onClick={() => onEdit(employee)}>
              <Pencil className="size-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-8 text-destructive"
              onClick={() => onDelete(employee)}
              disabled={!employee.isActive}
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
          <div>
            <span className="text-muted-foreground">Email</span>
            <p className="truncate font-medium">{employee.email || '—'}</p>
          </div>
          <div>
            <span className="text-muted-foreground">Telepon</span>
            <p className="font-medium">{employee.phone || '—'}</p>
          </div>
          <div>
            <span className="text-muted-foreground">PIN</span>
            <div className="flex items-center gap-1 font-medium">
              <span className="font-mono">
                {isRevealed ? decodedPin : '****'}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="size-6"
                onClick={() => onTogglePin(employee.id)}
              >
                {isRevealed ? <EyeOff className="size-3" /> : <Eye className="size-3" />}
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ── Pagination helper ────────────────────────────────────────────────────────

function generatePageNumbers(current: number, total: number): (number | '...')[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }
  const pages: (number | '...')[] = [1]
  if (current > 3) pages.push('...')
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)
  for (let i = start; i <= end; i++) pages.push(i)
  if (current < total - 2) pages.push('...')
  pages.push(total)
  return pages
}

// ── PIN Cell ──────────────────────────────────────────────────────────────────

function PinCell({
  employee,
  revealedPins,
  onTogglePin,
}: {
  employee: Employee
  revealedPins: Set<string>
  onTogglePin: (id: string) => void
}) {
  const decodedPin = useMemo(() => {
    try {
      return Buffer.from(employee.pin, 'base64').toString('utf-8')
    } catch {
      return ''
    }
  }, [employee.pin])

  const isRevealed = revealedPins.has(employee.id)

  return (
    <div className="flex items-center gap-1.5 font-mono text-sm">
      <span>{isRevealed ? decodedPin : '****'}</span>
      <Button
        variant="ghost"
        size="icon"
        className="size-7"
        onClick={() => onTogglePin(employee.id)}
      >
        {isRevealed ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
      </Button>
    </div>
  )
}

// ── Main Component ───────────────────────────────────────────────────────────

export function EmployeesView() {
  const { business } = useAppStore()

  // ── Local State ──────────────────────────────────────────────────────────
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<SortState>({ field: 'name', dir: 'asc' })
  const [page, setPage] = useState(1)

  // PIN visibility
  const [revealedPins, setRevealedPins] = useState<Set<string>>(new Set())

  // Form dialog
  const [formDialogOpen, setFormDialogOpen] = useState(false)
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null)
  const [form, setForm] = useState<EmployeeFormData>(emptyForm)
  const [saving, setSaving] = useState(false)

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<Employee | null>(null)
  const [deleting, setDeleting] = useState(false)

  // ── Data Fetching ────────────────────────────────────────────────────────

  const fetchEmployees = useCallback(async () => {
    if (!business?.id) return
    try {
      const res = await fetch(`/api/employees?businessId=${business.id}`)
      if (!res.ok) throw new Error('Gagal memuat karyawan')
      const data: Employee[] = await res.json()
      setEmployees(data)
    } catch {
      toast.error('Gagal memuat karyawan')
    } finally {
      setLoading(false)
    }
  }, [business?.id])

  useEffect(() => {
    fetchEmployees()
  }, [fetchEmployees])

  // ── Stats ────────────────────────────────────────────────────────────────

  const stats = useMemo(() => {
    const activeCount = employees.filter((e) => e.isActive).length
    // Default maxEmployees from business plan
    const maxEmployees = 3 // Will be overridden if business has it
    return { activeCount, maxEmployees }
  }, [employees])

  // ── Filtered / Sorted / Paginated ────────────────────────────────────────

  const filtered = useMemo(() => {
    let result = [...employees]

    if (search.trim()) {
      const q = search.toLowerCase()
      result = result.filter(
        (e) =>
          e.name.toLowerCase().includes(q) ||
          (e.email && e.email.toLowerCase().includes(q)) ||
          (e.phone && e.phone.toLowerCase().includes(q))
      )
    }

    result.sort((a, b) => {
      const dir = sort.dir === 'asc' ? 1 : -1
      switch (sort.field) {
        case 'name':
          return dir * a.name.localeCompare(b.name)
        case 'role':
          return dir * a.role.localeCompare(b.role)
        default:
          return 0
      }
    })

    return result
  }, [employees, search, sort])

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE))
  const currentPage = Math.min(page, totalPages)
  const paginated = filtered.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  )

  useEffect(() => {
    setPage(1)
  }, [search])

  // ── Sort handler ─────────────────────────────────────────────────────────

  const handleSort = (field: SortField) => {
    setSort((prev) => ({
      field,
      dir: prev.field === field && prev.dir === 'asc' ? 'desc' : 'asc',
    }))
  }

  // ── PIN toggle ───────────────────────────────────────────────────────────

  const togglePin = (id: string) => {
    setRevealedPins((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  // ── Decode PIN for mobile cards ──────────────────────────────────────────

  const decodePin = (encodedPin: string): string => {
    try {
      return Buffer.from(encodedPin, 'base64').toString('utf-8')
    } catch {
      return ''
    }
  }

  // ── CRUD handlers ────────────────────────────────────────────────────────

  const openAdd = () => {
    setEditingEmployee(null)
    setForm(emptyForm)
    setFormDialogOpen(true)
  }

  const openEdit = (employee: Employee) => {
    setEditingEmployee(employee)
    setForm({
      name: employee.name,
      email: employee.email || '',
      phone: employee.phone || '',
      role: employee.role,
      pin: decodePin(employee.pin),
      isActive: employee.isActive,
    })
    setFormDialogOpen(true)
  }

  const saveEmployee = async () => {
    if (!form.name.trim()) {
      toast.error('Nama karyawan wajib diisi')
      return
    }
    if (!editingEmployee && (!form.pin || form.pin.length < 4)) {
      toast.error('PIN wajib diisi minimal 4 digit')
      return
    }
    if (!business?.id) return

    setSaving(true)
    try {
      const url = '/api/employees'
      const method = editingEmployee ? 'PUT' : 'POST'

      const body: Record<string, unknown> = editingEmployee
        ? { id: editingEmployee.id, ...form }
        : { businessId: business.id, ...form }

      // Only send PIN if changed (for edit) or always for new
      if (editingEmployee) {
        const currentPin = decodePin(editingEmployee.pin)
        if (form.pin === currentPin) {
          delete body.pin
        }
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Gagal menyimpan karyawan')
      }

      toast.success(editingEmployee ? 'Karyawan berhasil diperbarui' : 'Karyawan berhasil ditambahkan')
      setFormDialogOpen(false)
      fetchEmployees()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menyimpan karyawan')
    } finally {
      setSaving(false)
    }
  }

  const deleteEmployee = async () => {
    if (!deleteTarget || !business?.id) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/employees?id=${deleteTarget.id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Gagal menonaktifkan karyawan')
      toast.success('Karyawan berhasil dinonaktifkan')
      setDeleteTarget(null)
      fetchEmployees()
    } catch {
      toast.error('Gagal menonaktifkan karyawan')
    } finally {
      setDeleting(false)
    }
  }

  // ── Loading skeleton ─────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-10 w-full max-w-xs" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-lg" />
          ))}
        </div>
        <Skeleton className="h-96 rounded-lg" />
      </div>
    )
  }

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Manajemen Karyawan</h1>
          <p className="text-sm text-muted-foreground">
            Kelola karyawan dan akses ke sistem
          </p>
        </div>
        <Button onClick={openAdd} className="bg-emerald-600 hover:bg-emerald-700">
          <Plus className="mr-2 size-4" />
          Tambah Karyawan
        </Button>
      </div>

      {/* ── Search ────────────────────────────────────────────────────────── */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Cari nama, email, atau telepon..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
        {search && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-1 top-1/2 size-7 -translate-y-1/2"
            onClick={() => setSearch('')}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
          </Button>
        )}
      </div>

      {/* ── Stats Row ─────────────────────────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-emerald-100">
                <UserCheck className="size-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Karyawan Aktif</p>
                <p className="text-2xl font-bold">{stats.activeCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-sky-100">
                <UserX className="size-5 text-sky-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Slot Tersisa</p>
                <p className="text-2xl font-bold">
                  {Math.max(0, stats.maxEmployees - stats.activeCount)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Desktop Table ─────────────────────────────────────────────────── */}
      <div className="hidden md:block">
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="cursor-pointer select-none" onClick={() => handleSort('name')}>
                    Nama <SortIcon field="name" sort={sort} />
                  </TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Telepon</TableHead>
                  <TableHead className="cursor-pointer select-none" onClick={() => handleSort('role')}>
                    Jabatan <SortIcon field="role" sort={sort} />
                  </TableHead>
                  <TableHead>PIN</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginated.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                      {search ? 'Tidak ada karyawan yang cocok' : 'Belum ada karyawan'}
                    </TableCell>
                  </TableRow>
                ) : (
                  paginated.map((employee) => {
                    const roleBadge = ROLE_BADGE[employee.role] || ROLE_BADGE.cashier
                    return (
                      <TableRow key={employee.id}>
                        <TableCell className="font-medium">{employee.name}</TableCell>
                        <TableCell className="text-muted-foreground">{employee.email || '—'}</TableCell>
                        <TableCell className="text-muted-foreground">{employee.phone || '—'}</TableCell>
                        <TableCell>
                          <Badge className={roleBadge.className}>{roleBadge.label}</Badge>
                        </TableCell>
                        <TableCell>
                          <PinCell
                            employee={employee}
                            revealedPins={revealedPins}
                            onTogglePin={togglePin}
                          />
                        </TableCell>
                        <TableCell>
                          {employee.isActive ? (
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
                              onClick={() => openEdit(employee)}
                            >
                              <Pencil className="size-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8 text-destructive"
                              onClick={() => setDeleteTarget(employee)}
                              disabled={!employee.isActive}
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>

            {/* ── Pagination ──────────────────────────────────────────────── */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t px-4 py-3">
                <p className="text-sm text-muted-foreground">
                  Menampilkan {(currentPage - 1) * ITEMS_PER_PAGE + 1}–
                  {Math.min(currentPage * ITEMS_PER_PAGE, filtered.length)} dari{' '}
                  {filtered.length} karyawan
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
          </CardContent>
        </Card>
      </div>

      {/* ── Mobile Cards ──────────────────────────────────────────────────── */}
      <div className="space-y-3 md:hidden">
        {paginated.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              {search ? 'Tidak ada karyawan yang cocok' : 'Belum ada karyawan'}
            </CardContent>
          </Card>
        ) : (
          paginated.map((employee) => (
            <EmployeeCardMobile
              key={employee.id}
              employee={employee}
              decodedPin={decodePin(employee.pin)}
              revealedPins={revealedPins}
              onEdit={openEdit}
              onDelete={setDeleteTarget}
              onTogglePin={togglePin}
            />
          ))
        )}

        {/* Mobile pagination */}
        {totalPages > 1 && (
          <div className="flex flex-col items-center gap-3 pt-2">
            <p className="text-sm text-muted-foreground">
              {(currentPage - 1) * ITEMS_PER_PAGE + 1}–
              {Math.min(currentPage * ITEMS_PER_PAGE, filtered.length)} dari{' '}
              {filtered.length}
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
                  <span key={`ellipsis-m-${i}`} className="px-1 text-muted-foreground">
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
      </div>

      {/* ── Form Dialog (Add / Edit) ──────────────────────────────────────── */}
      <Dialog open={formDialogOpen} onOpenChange={setFormDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-5 text-emerald-600" />
                {editingEmployee ? 'Edit Karyawan' : 'Tambah Karyawan'}
              </div>
            </DialogTitle>
            <DialogDescription>
              {editingEmployee
                ? 'Perbarui informasi karyawan'
                : 'Isi data karyawan baru. PIN akan digunakan untuk login di kasir.'}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <Label htmlFor="emp-name">
                Nama <span className="text-destructive">*</span>
              </Label>
              <Input
                id="emp-name"
                placeholder="Nama lengkap karyawan"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="emp-email">Email</Label>
              <Input
                id="emp-email"
                type="email"
                placeholder="email@contoh.com"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="emp-phone">Telepon</Label>
              <Input
                id="emp-phone"
                placeholder="08xxxxxxxxxx"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="emp-role">Jabatan</Label>
              <Select
                value={form.role}
                onValueChange={(val) => setForm((f) => ({ ...f, role: val }))}
              >
                <SelectTrigger id="emp-role">
                  <SelectValue placeholder="Pilih jabatan" />
                </SelectTrigger>
                <SelectContent>
                  {ROLE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      <div className="flex items-center gap-2">
                        <Briefcase className="size-3.5 text-muted-foreground" />
                        {opt.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label>
                PIN ({form.pin.length} digit){' '}
                {!editingEmployee && <span className="text-destructive">*</span>}
              </Label>
              <div className="flex justify-center">
                <InputOTP
                  maxLength={6}
                  value={form.pin}
                  onChange={(val) => setForm((f) => ({ ...f, pin: val }))}
                >
                  <InputOTPGroup>
                    <InputOTPSlot index={0} />
                    <InputOTPSlot index={1} />
                    <InputOTPSlot index={2} />
                    <InputOTPSlot index={3} />
                  </InputOTPGroup>
                  <InputOTPSeparator />
                  <InputOTPGroup>
                    <InputOTPSlot index={4} />
                    <InputOTPSlot index={5} />
                  </InputOTPGroup>
                </InputOTP>
              </div>
              <p className="text-xs text-muted-foreground">
                {editingEmployee
                  ? 'Kosongkan jika tidak ingin mengubah PIN'
                  : 'Minimal 4 digit. Gunakan hanya angka.'}
              </p>
            </div>

            {editingEmployee && (
              <div className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <Label>Status Karyawan</Label>
                  <p className="text-xs text-muted-foreground">
                    Nonaktif akan menonaktifkan akses login
                  </p>
                </div>
                <Switch
                  checked={form.isActive}
                  onCheckedChange={(checked) => setForm((f) => ({ ...f, isActive: checked }))}
                />
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setFormDialogOpen(false)} disabled={saving}>
              Batal
            </Button>
            <Button
              onClick={saveEmployee}
              disabled={saving}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              {saving && <Loader2 className="mr-2 size-4 animate-spin" />}
              {editingEmployee ? 'Simpan Perubahan' : 'Tambah Karyawan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Delete Confirmation (Soft Delete) ──────────────────────────────── */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Nonaktifkan Karyawan?</AlertDialogTitle>
            <AlertDialogDescription>
              Karyawan <strong>{deleteTarget?.name}</strong> akan dinonaktifkan. Karyawan ini tidak
              akan dapat login ke sistem, tetapi data historis transaksinya tetap tersimpan.
              Anda dapat mengaktifkannya kembali melalui halaman pengaturan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={deleteEmployee}
              disabled={deleting}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {deleting && <Loader2 className="mr-2 size-4 animate-spin" />}
              Nonaktifkan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}