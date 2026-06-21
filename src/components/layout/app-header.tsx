'use client'

import { useEffect, useState } from 'react'
import { Bell, Menu, Settings, LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAppStore } from '@/store/app-store'
import type { PageView } from '@/lib/types'

const pageTitles: Record<PageView, string> = {
  login: 'Masuk',
  register: 'Daftar',
  dashboard: 'Dashboard',
  pos: 'Kasir',
  products: 'Produk',
  inventory: 'Inventaris',
  sales: 'Penjualan',
  purchases: 'Pembelian',
  debts: 'Hutang & Piutang',
  customers: 'Pelanggan',
  employees: 'Karyawan',
  reports: 'Laporan',
  expenses: 'Pengeluaran',
  vouchers: 'Voucher',
  shifts: 'Shift Kasir',
  tables: 'Manajemen Meja',
  audit: 'Audit Log',
  notifications: 'Notifikasi',
  subscription: 'Langganan',
  settings: 'Pengaturan',
}

const planLabels: Record<string, string> = {
  free: 'Gratis',
  starter: 'Starter',
  pro: 'Pro',
  enterprise: 'Enterprise',
}

export function AppHeader() {
  const user = useAppStore((s) => s.user)
  const business = useAppStore((s) => s.business)
  const currentPage = useAppStore((s) => s.currentPage)
  const toggleSidebar = useAppStore((s) => s.toggleSidebar)
  const navigate = useAppStore((s) => s.navigate)
  const logout = useAppStore((s) => s.logout)

  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    if (!business?.id) return
    let active = true
    async function fetchUnread() {
      try {
        const res = await fetch(`/api/notifications?businessId=${business!.id}&generate=false&limit=1`)
        if (res.ok) {
          const json = await res.json()
          if (active) setUnreadCount(json.unreadCount ?? 0)
        }
      } catch {
        /* ignore */
      }
    }
    fetchUnread()
    const interval = setInterval(fetchUnread, 60000)
    return () => {
      active = false
      clearInterval(interval)
    }
  }, [business?.id])

  const pageTitle = pageTitles[currentPage] || 'Dashboard'
  const initials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'U'

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-white px-4 md:px-6">
      {/* Left: Hamburger + Page Title */}
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          onClick={toggleSidebar}
          aria-label="Toggle menu"
        >
          <Menu className="size-5" />
        </Button>
        <div>
          <h1 className="text-lg font-semibold text-gray-900">{pageTitle}</h1>
          {business && (
            <p className="hidden sm:block text-xs text-gray-500">
              {business.name}
            </p>
          )}
        </div>
      </div>

      <div className="flex-1" />

      {/* Right: Plan Badge, Notifications, User */}
      <div className="flex items-center gap-3">
        {/* Subscription plan badge */}
        {business?.subscriptionPlan && (
          <Badge
            variant="secondary"
            className="hidden sm:inline-flex bg-emerald-50 text-emerald-700 border-emerald-200"
          >
            {planLabels[business.subscriptionPlan] || business.subscriptionPlan}
          </Badge>
        )}

        {/* Notification bell */}
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label="Notifikasi"
          onClick={() => navigate('notifications')}
        >
          <Bell className="size-5 text-gray-500" />
          {unreadCount > 0 && (
            <span className="absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </Button>

        <Separator orientation="vertical" className="h-8 hidden sm:block" />

        {/* User dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="flex items-center gap-2 px-2">
              <Avatar className="size-8">
                <AvatarFallback className="bg-emerald-100 text-emerald-700 text-xs font-semibold">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="hidden md:block text-left">
                <p className="text-sm font-medium text-gray-900 leading-tight">
                  {user?.name || 'Pengguna'}
                </p>
                <p className="text-xs text-gray-500 leading-tight">
                  {user?.email || ''}
                </p>
              </div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel>Akun Saya</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => navigate('settings')}>
              <Settings className="size-4" />
              Pengaturan
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={logout} variant="destructive">
              <LogOut className="size-4" />
              Keluar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}