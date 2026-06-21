'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import {
  LayoutGrid,
  Plus,
  Pencil,
  Trash2,
  Users,
  Loader2,
  Utensils,
} from 'lucide-react'

import { useAppStore } from '@/store/app-store'
import type { RestaurantTable } from '@/lib/types'
import { useIsMobile } from '@/hooks/use-mobile'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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

const AREA_OPTIONS = ['Indoor', 'Outdoor', 'VIP', 'Lantai 2', 'Smoking Area', 'Umum']

const STATUS_STYLE: Record<string, string> = {
  available: 'border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/30',
  occupied: 'border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-950/30',
  reserved: 'border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30',
}

const STATUS_LABEL: Record<string, string> = {
  available: 'Tersedia',
  occupied: 'Terisi',
  reserved: 'Dipesan',
}

export function TablesView() {
  const { business } = useAppStore()
  const isMobile = useIsMobile()

  const [loading, setLoading] = useState(true)
  const [tables, setTables] = useState<RestaurantTable[]>([])
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<RestaurantTable | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<RestaurantTable | null>(null)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ name: '', capacity: '4', area: 'Indoor' })

  const fetchTables = useCallback(async () => {
    if (!business?.id) return
    setLoading(true)
    try {
      const res = await fetch(`/api/tables?businessId=${business.id}`)
      if (!res.ok) throw new Error('Gagal memuat meja')
      const json = await res.json()
      setTables(json.data ?? [])
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Terjadi kesalahan')
    } finally {
      setLoading(false)
    }
  }, [business?.id])

  useEffect(() => {
    fetchTables()
  }, [fetchTables])

  // Group by area
  const grouped = useMemo(() => {
    const map = new Map<string, RestaurantTable[]>()
    for (const t of tables) {
      const key = t.area || 'Umum'
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(t)
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]))
  }, [tables])

  const stats = useMemo(
    () => ({
      total: tables.length,
      available: tables.filter((t) => t.status === 'available').length,
      occupied: tables.filter((t) => t.status === 'occupied').length,
    }),
    [tables]
  )

  function openAdd() {
    setEditTarget(null)
    setForm({ name: '', capacity: '4', area: 'Indoor' })
    setDialogOpen(true)
  }

  function openEdit(t: RestaurantTable) {
    setEditTarget(t)
    setForm({ name: t.name, capacity: String(t.capacity), area: t.area || 'Indoor' })
    setDialogOpen(true)
  }

  async function handleSave() {
    if (!business?.id) return
    if (!form.name.trim()) {
      toast.error('Nama meja wajib diisi')
      return
    }
    setSaving(true)
    try {
      if (editTarget) {
        const res = await fetch('/api/tables', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: editTarget.id,
            businessId: business.id,
            name: form.name.trim(),
            capacity: Number(form.capacity) || 4,
            area: form.area,
          }),
        })
        if (!res.ok) throw new Error('Gagal menyimpan')
        toast.success('Meja diperbarui')
      } else {
        const res = await fetch('/api/tables', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            businessId: business.id,
            name: form.name.trim(),
            capacity: Number(form.capacity) || 4,
            area: form.area,
          }),
        })
        if (!res.ok) throw new Error('Gagal menambah meja')
        toast.success('Meja ditambahkan')
      }
      setDialogOpen(false)
      await fetchTables()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Terjadi kesalahan')
    } finally {
      setSaving(false)
    }
  }

  async function cycleStatus(t: RestaurantTable) {
    if (!business?.id) return
    const next = t.status === 'available' ? 'occupied' : t.status === 'occupied' ? 'reserved' : 'available'
    try {
      const res = await fetch('/api/tables', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: t.id, businessId: business.id, status: next }),
      })
      if (!res.ok) throw new Error('Gagal mengubah status')
      setTables((prev) => prev.map((x) => (x.id === t.id ? { ...x, status: next } : x)))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Terjadi kesalahan')
    }
  }

  async function handleDelete() {
    if (!deleteTarget || !business?.id) return
    try {
      const res = await fetch(`/api/tables?id=${deleteTarget.id}&businessId=${business.id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Gagal menghapus')
      toast.success('Meja dihapus')
      setDeleteTarget(null)
      await fetchTables()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Terjadi kesalahan')
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Utensils className="h-6 w-6 text-emerald-600" />
            Manajemen Meja
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Kelola meja untuk mode F&B · klik meja untuk ubah status
          </p>
        </div>
        <Button onClick={openAdd} className="gap-2 bg-emerald-600 hover:bg-emerald-700">
          <Plus className="h-4 w-4" /> Tambah Meja
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Total Meja</p><p className="text-xl font-bold">{stats.total}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Tersedia</p><p className="text-xl font-bold text-emerald-600">{stats.available}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Terisi</p><p className="text-xl font-bold text-red-600">{stats.occupied}</p></CardContent></Card>
      </div>

      {tables.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center justify-center gap-2 p-12">
          <LayoutGrid className="h-10 w-10 text-muted-foreground/30" />
          <p className="text-sm text-muted-foreground">Belum ada meja</p>
          <Button onClick={openAdd} size="sm" className="gap-1 mt-1"><Plus className="h-4 w-4" /> Buat meja pertama</Button>
        </CardContent></Card>
      ) : (
        <div className="space-y-6">
          {grouped.map(([area, areaTables]) => (
            <div key={area}>
              <h3 className="mb-3 text-sm font-semibold text-muted-foreground uppercase tracking-wide">{area}</h3>
              <div className={`grid gap-3 ${isMobile ? 'grid-cols-2' : 'grid-cols-3 sm:grid-cols-4 md:grid-cols-6'}`}>
                {areaTables.map((t) => (
                  <Card
                    key={t.id}
                    className={`cursor-pointer border-2 transition-all hover:shadow-md ${STATUS_STYLE[t.status] ?? ''}`}
                  >
                    <CardContent className="p-3" onClick={() => cycleStatus(t)}>
                      <div className="flex items-start justify-between">
                        <span className="font-semibold text-sm">{t.name}</span>
                      </div>
                      <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                        <Users className="h-3 w-3" /> {t.capacity} orang
                      </div>
                      <Badge
                        className={`mt-2 border-0 w-full justify-center ${
                          t.status === 'available'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400'
                            : t.status === 'occupied'
                            ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400'
                            : 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400'
                        }`}
                      >
                        {STATUS_LABEL[t.status] ?? t.status}
                      </Badge>
                      <div className="mt-2 flex gap-1">
                        <Button variant="ghost" size="sm" className="h-7 flex-1" onClick={(e) => { e.stopPropagation(); openEdit(t) }}>
                          <Pencil className="h-3 w-3" />
                        </Button>
                        <Button variant="ghost" size="sm" className="h-7 flex-1 text-red-600" onClick={(e) => { e.stopPropagation(); setDeleteTarget(t) }}>
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{editTarget ? 'Edit Meja' : 'Tambah Meja'}</DialogTitle>
            <DialogDescription>{editTarget ? 'Ubah detail meja' : 'Buat meja baru'}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="table-name">Nama / Nomor Meja</Label>
              <Input id="table-name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Meja 1" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="table-cap">Kapasitas</Label>
              <Input id="table-cap" type="number" min={1} value={form.capacity} onChange={(e) => setForm((f) => ({ ...f, capacity: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>Area</Label>
              <Select value={form.area} onValueChange={(v) => setForm((f) => ({ ...f, area: v }))}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {AREA_OPTIONS.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>Batal</Button>
            <Button onClick={handleSave} disabled={saving} className="gap-2">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Meja?</AlertDialogTitle>
            <AlertDialogDescription>Meja "{deleteTarget?.name}" akan dihapus permanen.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700">Hapus</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
