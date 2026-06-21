'use client'

import {
  LayoutDashboard,
  Building2,
  Users,
  CreditCard,
  Package,
  Settings,
  LogOut,
  Shield,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { useAppStore } from '@/store/app-store'
import type { AdminPageView } from '@/lib/types'
import { cn } from '@/lib/utils'

interface AdminNavItem {
  page: AdminPageView
  label: string
  icon: React.ComponentType<{ className?: string }>
}

const adminNavItems: AdminNavItem[] = [
  { page: 'admin-dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { page: 'admin-businesses', label: 'Bisnis / Tenant', icon: Building2 },
  { page: 'admin-subscriptions', label: 'Langganan', icon: CreditCard },
  { page: 'admin-users', label: 'Pengguna', icon: Users },
  { page: 'admin-plans', label: 'Paket Harga', icon: Package },
  { page: 'admin-settings', label: 'Pengaturan', icon: Settings },
]

function AdminSidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const adminPage = useAppStore((s) => s.adminPage)
  const user = useAppStore((s) => s.user)
  const navigateAdmin = useAppStore((s) => s.navigateAdmin)
  const logout = useAppStore((s) => s.logout)

  const handleNav = (page: AdminPageView) => {
    navigateAdmin(page)
    onNavigate?.()
  }

  return (
    <div className="flex h-full flex-col bg-white">
      {/* Logo */}
      <div className="flex h-16 items-center gap-2.5 px-5 border-b">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-600 text-white">
          <Shield className="size-5" />
        </div>
        <div>
          <p className="text-sm font-bold text-gray-900 leading-tight">POS Pintar</p>
          <p className="text-[10px] text-violet-600 font-medium leading-tight">Superadmin Panel</p>
        </div>
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1 px-3 py-3">
        <nav className="space-y-0.5">
          {adminNavItems.map((item) => {
            const Icon = item.icon
            const isActive = adminPage === item.page

            return (
              <button
                key={item.page}
                onClick={() => handleNav(item.page)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors text-left',
                  isActive
                    ? 'bg-violet-50 text-violet-700'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                )}
              >
                <Icon
                  className={cn(
                    'size-4 shrink-0',
                    isActive ? 'text-violet-600' : 'text-gray-400'
                  )}
                />
                {item.label}
              </button>
            )
          })}
        </nav>
      </ScrollArea>

      {/* Bottom: user + logout */}
      <Separator />
      <div className="p-3">
        <div className="flex items-center gap-3 rounded-lg bg-violet-50 px-3 py-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-violet-600 text-white text-xs font-semibold shrink-0">
            {user?.name
              ? user.name
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .toUpperCase()
                  .slice(0, 2)
              : 'SA'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">
              {user?.name || 'Superadmin'}
            </p>
            <p className="text-xs text-violet-600 font-medium truncate">Platform Admin</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="size-8 text-gray-400 hover:text-red-500 shrink-0"
            onClick={logout}
            aria-label="Keluar"
          >
            <LogOut className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}

export function AdminSidebar() {
  return (
    <aside className="hidden md:flex w-64 shrink-0 border-r bg-white flex-col h-full">
      <AdminSidebarContent />
    </aside>
  )
}

export function AdminSidebarMobile() {
  const sidebarOpen = useAppStore((s) => s.sidebarOpen)
  const setSidebarOpen = useAppStore((s) => s.setSidebarOpen)

  return (
    <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
      <SheetContent side="left" className="w-64 p-0">
        <SheetHeader className="sr-only">
          <SheetTitle>Menu Admin</SheetTitle>
        </SheetHeader>
        <AdminSidebarContent onNavigate={() => setSidebarOpen(false)} />
      </SheetContent>
    </Sheet>
  )
}