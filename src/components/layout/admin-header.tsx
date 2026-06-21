'use client'

import { Menu, LogOut, Settings } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAppStore } from '@/store/app-store'
import type { AdminPageView } from '@/lib/types'

const adminPageTitles: Record<AdminPageView, string> = {
  'admin-dashboard': 'Dashboard',
  'admin-businesses': 'Bisnis / Tenant',
  'admin-subscriptions': 'Langganan',
  'admin-users': 'Pengguna',
  'admin-plans': 'Paket Harga',
  'admin-settings': 'Pengaturan',
}

export function AdminHeader() {
  const user = useAppStore((s) => s.user)
  const adminPage = useAppStore((s) => s.adminPage)
  const toggleSidebar = useAppStore((s) => s.toggleSidebar)
  const logout = useAppStore((s) => s.logout)

  const pageTitle = adminPageTitles[adminPage] || 'Dashboard'
  const initials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'SA'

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
          <p className="hidden sm:block text-xs text-violet-600 font-medium">
            Panel Superadmin
          </p>
        </div>
      </div>

      <div className="flex-1" />

      {/* Right */}
      <div className="flex items-center gap-3">
        <Badge
          variant="secondary"
          className="bg-violet-50 text-violet-700 border-violet-200"
        >
          Superadmin
        </Badge>

        {/* User dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="flex items-center gap-2 px-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-violet-100 text-violet-700 text-xs font-semibold">
                {initials}
              </div>
              <div className="hidden md:block text-left">
                <p className="text-sm font-medium text-gray-900 leading-tight">
                  {user?.name || 'Superadmin'}
                </p>
                <p className="text-xs text-gray-500 leading-tight">
                  {user?.email || ''}
                </p>
              </div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel>Akun Admin</DropdownMenuLabel>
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