'use client'

import {
  Store,
  LayoutDashboard,
  ShoppingCart,
  Package,
  Warehouse,
  Receipt,
  Truck,
  Users,
  UserCog,
  BarChart3,
  Wallet,
  CreditCard,
  Settings,
  LogOut,
  HandCoins,
  Ticket,
  Clock,
  Utensils,
  ScrollText,
  Bell,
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
import type { PageView } from '@/lib/types'
import { cn } from '@/lib/utils'

interface NavItem {
  page: PageView
  label: string
  icon: React.ComponentType<{ className?: string }>
}

const navItems: NavItem[] = [
  { page: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { page: 'pos', label: 'Kasir', icon: ShoppingCart },
  { page: 'products', label: 'Produk', icon: Package },
  { page: 'inventory', label: 'Inventaris', icon: Warehouse },
  { page: 'sales', label: 'Penjualan', icon: Receipt },
  { page: 'purchases', label: 'Pembelian', icon: Truck },
  { page: 'debts', label: 'Hutang & Piutang', icon: HandCoins },
  { page: 'customers', label: 'Pelanggan', icon: Users },
  { page: 'employees', label: 'Karyawan', icon: UserCog },
  { page: 'shifts', label: 'Shift Kasir', icon: Clock },
  { page: 'tables', label: 'Manajemen Meja', icon: Utensils },
  { page: 'reports', label: 'Laporan', icon: BarChart3 },
  { page: 'expenses', label: 'Pengeluaran', icon: Wallet },
  { page: 'vouchers', label: 'Voucher', icon: Ticket },
  { page: 'notifications', label: 'Notifikasi', icon: Bell },
  { page: 'audit', label: 'Audit Log', icon: ScrollText },
  { page: 'subscription', label: 'Langganan', icon: CreditCard },
  { page: 'settings', label: 'Pengaturan', icon: Settings },
]

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const currentPage = useAppStore((s) => s.currentPage)
  const user = useAppStore((s) => s.user)
  const navigate = useAppStore((s) => s.navigate)
  const logout = useAppStore((s) => s.logout)

  const handleNav = (page: PageView) => {
    navigate(page)
    onNavigate?.()
  }

  return (
    <div className="flex h-full flex-col bg-white">
      {/* Logo */}
      <div className="flex h-16 items-center gap-2.5 px-5 border-b">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white">
          <Store className="size-5" />
        </div>
        <div>
          <p className="text-sm font-bold text-gray-900 leading-tight">POS Pintar</p>
          <p className="text-[10px] text-gray-400 leading-tight">Kasir Digital UMKM</p>
        </div>
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1 px-3 py-3">
        <nav className="space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = currentPage === item.page

            return (
              <button
                key={item.page}
                onClick={() => handleNav(item.page)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors text-left',
                  isActive
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                )}
              >
                <Icon
                  className={cn(
                    'size-4 shrink-0',
                    isActive ? 'text-emerald-600' : 'text-gray-400'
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
        <div className="flex items-center gap-3 rounded-lg bg-gray-50 px-3 py-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 text-xs font-semibold shrink-0">
            {user?.name
              ? user.name
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .toUpperCase()
                  .slice(0, 2)
              : 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">
              {user?.name || 'Pengguna'}
            </p>
            <p className="text-xs text-gray-500 truncate">{user?.email || ''}</p>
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

export function AppSidebar() {
  return (
    <aside className="hidden md:flex w-64 shrink-0 border-r bg-white flex-col h-full">
      <SidebarContent />
    </aside>
  )
}

export function AppSidebarMobile() {
  const sidebarOpen = useAppStore((s) => s.sidebarOpen)
  const setSidebarOpen = useAppStore((s) => s.setSidebarOpen)

  return (
    <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
      <SheetContent side="left" className="w-64 p-0">
        <SheetHeader className="sr-only">
          <SheetTitle>Menu Navigasi</SheetTitle>
        </SheetHeader>
        <SidebarContent onNavigate={() => setSidebarOpen(false)} />
      </SheetContent>
    </Sheet>
  )
}