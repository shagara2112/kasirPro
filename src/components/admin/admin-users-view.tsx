'use client'

import { useState, useEffect, useCallback } from 'react'
import { Search, Users, MoreHorizontal, Trash2, KeyRound, Shield } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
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
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Label } from '@/components/ui/label'
import { useAppStore } from '@/store/app-store'
import type { AdminUser } from '@/lib/types'
import { toast } from 'sonner'

const ROLE_LABELS: Record<string, string> = {
  superadmin: 'Superadmin',
  owner: 'Pemilik',
  admin: 'Admin',
}

type DialogType = 'edit-role' | 'reset-password' | null

function formatDate(date: string): string {
  return new Date(date).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function getRoleBadge(role: string) {
  switch (role) {
    case 'superadmin':
      return (
        <Badge className="bg-red-100 text-red-700 border-red-200 hover:bg-red-100">
          <Shield className="size-3" />
          {ROLE_LABELS[role]}
        </Badge>
      )
    case 'owner':
      return (
        <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-100">
          {ROLE_LABELS[role]}
        </Badge>
      )
    case 'admin':
      return (
        <Badge className="bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-100">
          {ROLE_LABELS[role]}
        </Badge>
      )
    default:
      return <Badge variant="outline">{role}</Badge>
  }
}

export function AdminUsersView() {
  const [users, setUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterRole, setFilterRole] = useState<string>('all')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const limit = 20

  const [dialogType, setDialogType] = useState<DialogType>(null)
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null)
  const [newRole, setNewRole] = useState<string>('owner')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [dialogLoading, setDialogLoading] = useState(false)

  const totalPages = Math.ceil(total / limit)

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      if (filterRole !== 'all') params.set('role', filterRole)
      params.set('page', String(page))
      params.set('limit', String(limit))

      const res = await fetch(`/api/admin/users?${params.toString()}`)
      if (!res.ok) throw new Error('Gagal memuat data pengguna')
      const data = await res.json()
      setUsers(data.users ?? [])
      setTotal(data.total ?? 0)
    } catch {
      toast.error('Gagal memuat data pengguna')
    } finally {
      setLoading(false)
    }
  }, [search, filterRole, page])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  useEffect(() => {
    setPage(1)
  }, [search, filterRole])

  const handleSearch = (value: string) => {
    setSearch(value)
  }

  const handleFilterRole = (value: string) => {
    setFilterRole(value)
  }

  const openEditRole = (user: AdminUser) => {
    setSelectedUser(user)
    setNewRole(user.role === 'superadmin' ? 'owner' : user.role)
    setDialogType('edit-role')
  }

  const openResetPassword = (user: AdminUser) => {
    setSelectedUser(user)
    setNewPassword('')
    setConfirmPassword('')
    setDialogType('reset-password')
  }

  const closeDialog = () => {
    setDialogType(null)
    setSelectedUser(null)
    setNewPassword('')
    setConfirmPassword('')
    setNewRole('owner')
    setDialogLoading(false)
  }

  const handleSaveRole = async () => {
    if (!selectedUser) return
    setDialogLoading(true)
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: selectedUser.id, role: newRole }),
      })
      if (!res.ok) throw new Error('Gagal mengubah role')
      toast.success(`Role ${selectedUser.name} berhasil diubah menjadi ${ROLE_LABELS[newRole]}`)
      closeDialog()
      fetchUsers()
    } catch {
      toast.error('Gagal mengubah role pengguna')
    } finally {
      setDialogLoading(false)
    }
  }

  const handleResetPassword = async () => {
    if (!selectedUser) return
    if (!newPassword || newPassword.length < 6) {
      toast.error('Password minimal 6 karakter')
      return
    }
    if (newPassword !== confirmPassword) {
      toast.error('Password dan konfirmasi password tidak cocok')
      return
    }
    setDialogLoading(true)
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: selectedUser.id, newPassword }),
      })
      if (!res.ok) throw new Error('Gagal reset password')
      toast.success(`Password ${selectedUser.name} berhasil direset`)
      closeDialog()
    } catch {
      toast.error('Gagal reset password')
    } finally {
      setDialogLoading(false)
    }
  }

  const handleDeleteUser = async (user: AdminUser) => {
    if (user.role === 'superadmin') {
      toast.error('Tidak dapat menghapus pengguna superadmin')
      return
    }
    if (!confirm(`Apakah Anda yakin ingin menghapus pengguna "${user.name}"?`)) return

    try {
      const res = await fetch(`/api/admin/users?id=${user.id}`, {
        method: 'DELETE',
      })
      if (!res.ok) throw new Error('Gagal menghapus pengguna')
      toast.success(`Pengguna "${user.name}" berhasil dihapus`)
      fetchUsers()
    } catch {
      toast.error('Gagal menghapus pengguna')
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Users className="size-8 text-muted-foreground" />
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Kelola Pengguna</h1>
          <p className="text-sm text-muted-foreground">
            Kelola semua pengguna yang terdaftar di platform POS Pintar
          </p>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Cari nama atau email pengguna..."
                value={search}
                onChange={(e) => handleSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={filterRole} onValueChange={handleFilterRole}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Filter Role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua</SelectItem>
                <SelectItem value="owner">Owner</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="superadmin">Superadmin</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            Daftar Pengguna ({total})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12 text-center">No</TableHead>
                  <TableHead>Nama</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead className="w-32">Role</TableHead>
                  <TableHead>Bisnis</TableHead>
                  <TableHead className="w-36">Terdaftar</TableHead>
                  <TableHead className="w-16">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-40 text-center text-muted-foreground">
                      <div className="flex flex-col items-center gap-2">
                        <div className="size-6 animate-spin rounded-full border-2 border-muted border-t-primary" />
                        <span>Memuat data pengguna...</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : users.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-40 text-center text-muted-foreground">
                      <div className="flex flex-col items-center gap-2">
                        <Users className="size-10 text-muted-foreground/50" />
                        <span>Tidak ada pengguna ditemukan</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  users.map((user, index) => (
                    <TableRow key={user.id}>
                      <TableCell className="text-center font-medium">
                        {(page - 1) * limit + index + 1}
                      </TableCell>
                      <TableCell className="font-medium">{user.name}</TableCell>
                      <TableCell className="text-muted-foreground">{user.email}</TableCell>
                      <TableCell>{getRoleBadge(user.role)}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {user.business?.name ?? 'Platform Admin'}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatDate(user.createdAt)}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="size-8">
                              <MoreHorizontal className="size-4" />
                              <span className="sr-only">Aksi</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => openEditRole(user)}>
                              <Shield className="mr-2 size-4" />
                              Ubah Role
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openResetPassword(user)}>
                              <KeyRound className="mr-2 size-4" />
                              Reset Password
                            </DropdownMenuItem>
                            {user.role !== 'superadmin' && (
                              <DropdownMenuItem
                                onClick={() => handleDeleteUser(user)}
                                className="text-red-600 focus:text-red-600"
                              >
                                <Trash2 className="mr-2 size-4" />
                                Hapus User
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {!loading && users.length > 0 && (
            <div className="flex items-center justify-between border-t px-4 py-3">
              <p className="text-sm text-muted-foreground">
                {total > 0
                  ? `${(page - 1) * limit + 1}–${Math.min(page * limit, total)} dari ${total} pengguna`
                  : '0 pengguna'}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Sebelumnya
                </Button>
                <span className="text-sm text-muted-foreground">
                  Halaman {page} dari {totalPages || 1}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Berikutnya
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Role Dialog */}
      <Dialog open={dialogType === 'edit-role'} onOpenChange={(open) => !open && closeDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ubah Role Pengguna</DialogTitle>
          </DialogHeader>
          {selectedUser && (
            <div className="space-y-4">
              <div className="space-y-1">
                <p className="text-sm font-medium">{selectedUser.name}</p>
                <p className="text-sm text-muted-foreground">{selectedUser.email}</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-role">Role Baru</Label>
                <Select value={newRole} onValueChange={setNewRole}>
                  <SelectTrigger id="edit-role">
                    <SelectValue placeholder="Pilih role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="owner">Pemilik</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={closeDialog} disabled={dialogLoading}>
              Batal
            </Button>
            <Button onClick={handleSaveRole} disabled={dialogLoading}>
              {dialogLoading ? 'Menyimpan...' : 'Simpan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset Password Dialog */}
      <Dialog open={dialogType === 'reset-password'} onOpenChange={(open) => !open && closeDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset Password</DialogTitle>
          </DialogHeader>
          {selectedUser && (
            <div className="space-y-4">
              <div className="space-y-1">
                <p className="text-sm font-medium">{selectedUser.name}</p>
                <p className="text-sm text-muted-foreground">
                  Masukkan password baru untuk pengguna ini
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-password">Password Baru</Label>
                <Input
                  id="new-password"
                  type="password"
                  placeholder="Minimal 6 karakter"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-password">Konfirmasi Password</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  placeholder="Ulangi password baru"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={closeDialog} disabled={dialogLoading}>
              Batal
            </Button>
            <Button onClick={handleResetPassword} disabled={dialogLoading}>
              {dialogLoading ? 'Mereset...' : 'Reset Password'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}