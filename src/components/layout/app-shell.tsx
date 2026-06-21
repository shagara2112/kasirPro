'use client'

import { lazy, Suspense } from 'react'
import { useAppStore } from '@/store/app-store'
import { LoginPage } from '@/components/auth/login-page'
import { RegisterPage } from '@/components/auth/register-page'
import { AppHeader } from '@/components/layout/app-header'
import { AppSidebar, AppSidebarMobile } from '@/components/layout/app-sidebar'
import { AdminHeader } from '@/components/layout/admin-header'
import { AdminSidebar, AdminSidebarMobile } from '@/components/layout/admin-sidebar'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Toaster } from 'sonner'
import type { PageView, AdminPageView } from '@/lib/types'

const pageLabels: Record<PageView, string> = {
  login: 'Masuk',
  register: 'Daftar',
  dashboard: 'Dashboard',
  pos: 'Kasir / POS',
  products: 'Produk',
  inventory: 'Inventaris',
  sales: 'Penjualan',
  purchases: 'Pembelian',
  debts: 'Hutang & Piutang',
  customers: 'Pelanggan',
  employees: 'Karyawan',
  reports: 'Laporan',
  expenses: 'Pengeluaran',
  vouchers: 'Voucher Diskon',
  shifts: 'Shift Kasir',
  tables: 'Manajemen Meja',
  audit: 'Audit Log',
  notifications: 'Notifikasi',
  subscription: 'Langganan',
  settings: 'Pengaturan',
}

const pageDescriptions: Record<PageView, string> = {
  login: '',
  register: '',
  dashboard: 'Ringkasan performa bisnis Anda',
  pos: 'Lakukan transaksi penjualan',
  products: 'Kelola produk dan kategori',
  inventory: 'Pantau stok dan pergerakan barang',
  sales: 'Riwayat semua transaksi penjualan',
  purchases: 'Kelola pembelian dari supplier',
  debts: 'Kelola hutang dan piutang usaha',
  customers: 'Data pelanggan dan loyalitas',
  employees: 'Kelola karyawan dan akses',
  reports: 'Laporan penjualan dan keuangan',
  expenses: 'Catat dan kelola pengeluaran',
  vouchers: 'Kelola kode voucher diskon',
  shifts: 'Kelola shift kasir dan rekonsiliasi kas',
  tables: 'Kelola meja untuk mode F&B / restoran',
  audit: 'Pelacakan semua perubahan sistem',
  notifications: 'Peringatan stok, kadaluarsa, dan jatuh tempo',
  subscription: 'Kelola paket langganan Anda',
  settings: 'Pengaturan toko dan akun',
}

// Lazy-loaded business page components
const DashboardView = lazy(() =>
  import('@/components/pages/dashboard-view').then((m) => ({
    default: m.DashboardView,
  }))
)
const POSView = lazy(() =>
  import('@/components/pages/pos-view').then((m) => ({
    default: m.POSView,
  }))
)
const ProductsView = lazy(() =>
  import('@/components/pages/products-view').then((m) => ({
    default: m.ProductsView,
  }))
)
const InventoryView = lazy(() =>
  import('@/components/pages/inventory-view').then((m) => ({
    default: m.InventoryView,
  }))
)
const TransactionsView = lazy(() =>
  import('@/components/pages/transactions-view').then((m) => ({
    default: m.TransactionsView,
  }))
)
const PurchasesView = lazy(() =>
  import('@/components/pages/purchase-view').then((m) => ({
    default: m.PurchasesView,
  }))
)
const DebtView = lazy(() =>
  import('@/components/pages/debt-view').then((m) => ({
    default: m.DebtView,
  }))
)
const CustomersView = lazy(() =>
  import('@/components/pages/customers-view').then((m) => ({
    default: m.CustomersView,
  }))
)
const EmployeesView = lazy(() =>
  import('@/components/pages/employees-view').then((m) => ({
    default: m.EmployeesView,
  }))
)
const ReportsView = lazy(() =>
  import('@/components/pages/reports-view').then((m) => ({
    default: m.ReportsView,
  }))
)
const ExpensesView = lazy(() =>
  import('@/components/pages/expenses-view').then((m) => ({
    default: m.ExpensesView,
  }))
)
const VoucherView = lazy(() =>
  import('@/components/pages/voucher-view').then((m) => ({
    default: m.VoucherView,
  }))
)
const ShiftsView = lazy(() =>
  import('@/components/pages/shifts-view').then((m) => ({
    default: m.ShiftsView,
  }))
)
const TablesView = lazy(() =>
  import('@/components/pages/tables-view').then((m) => ({
    default: m.TablesView,
  }))
)
const AuditView = lazy(() =>
  import('@/components/pages/audit-view').then((m) => ({
    default: m.AuditView,
  }))
)
const NotificationsView = lazy(() =>
  import('@/components/pages/notifications-view').then((m) => ({
    default: m.NotificationsView,
  }))
)
const SubscriptionView = lazy(() =>
  import('@/components/pages/subscription-view').then((m) => ({
    default: m.SubscriptionView,
  }))
)
const SettingsView = lazy(() =>
  import('@/components/pages/settings-view').then((m) => ({
    default: m.SettingsView,
  }))
)

// Lazy-loaded admin page components
const AdminDashboardView = lazy(() =>
  import('@/components/admin/admin-dashboard-view').then((m) => ({
    default: m.AdminDashboardView,
  }))
)
const AdminBusinessesView = lazy(() =>
  import('@/components/admin/admin-businesses-view').then((m) => ({
    default: m.AdminBusinessesView,
  }))
)
const AdminSubscriptionsView = lazy(() =>
  import('@/components/admin/admin-subscriptions-view').then((m) => ({
    default: m.AdminSubscriptionsView,
  }))
)
const AdminUsersView = lazy(() =>
  import('@/components/admin/admin-users-view').then((m) => ({
    default: m.AdminUsersView,
  }))
)
const AdminPlansView = lazy(() =>
  import('@/components/admin/admin-plans-view').then((m) => ({
    default: m.AdminPlansView,
  }))
)
const AdminSettingsView = lazy(() =>
  import('@/components/admin/admin-settings-view').then((m) => ({
    default: m.AdminSettingsView,
  }))
)

function PlaceholderPage({ page }: { page: PageView }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{pageLabels[page]}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-gray-500">
          {pageDescriptions[page]}
        </p>
        <p className="mt-4 text-xs text-gray-400">
          Halaman ini sedang dalam pengembangan.
        </p>
      </CardContent>
    </Card>
  )
}

function PageFallback() {
  return (
    <div className="flex items-center justify-center p-8">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
    </div>
  )
}

function AdminPageFallback() {
  return (
    <div className="flex items-center justify-center p-8">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-violet-600 border-t-transparent" />
    </div>
  )
}

function PageContent({ page }: { page: PageView }) {
  const fallback = <PageFallback />

  switch (page) {
    case 'dashboard':
      return (
        <Suspense fallback={fallback}>
          <DashboardView />
        </Suspense>
      )
    case 'pos':
      return (
        <Suspense fallback={fallback}>
          <POSView />
        </Suspense>
      )
    case 'products':
      return (
        <Suspense fallback={fallback}>
          <ProductsView />
        </Suspense>
      )
    case 'inventory':
      return (
        <Suspense fallback={fallback}>
          <InventoryView />
        </Suspense>
      )
    case 'sales':
      return (
        <Suspense fallback={fallback}>
          <TransactionsView />
        </Suspense>
      )
    case 'purchases':
      return (
        <Suspense fallback={fallback}>
          <PurchasesView />
        </Suspense>
      )
    case 'debts':
      return (
        <Suspense fallback={fallback}>
          <DebtView />
        </Suspense>
      )
    case 'customers':
      return (
        <Suspense fallback={fallback}>
          <CustomersView />
        </Suspense>
      )
    case 'employees':
      return (
        <Suspense fallback={fallback}>
          <EmployeesView />
        </Suspense>
      )
    case 'reports':
      return (
        <Suspense fallback={fallback}>
          <ReportsView />
        </Suspense>
      )
    case 'expenses':
      return (
        <Suspense fallback={fallback}>
          <ExpensesView />
        </Suspense>
      )
    case 'vouchers':
      return (
        <Suspense fallback={fallback}>
          <VoucherView />
        </Suspense>
      )
    case 'shifts':
      return (
        <Suspense fallback={fallback}>
          <ShiftsView />
        </Suspense>
      )
    case 'tables':
      return (
        <Suspense fallback={fallback}>
          <TablesView />
        </Suspense>
      )
    case 'audit':
      return (
        <Suspense fallback={fallback}>
          <AuditView />
        </Suspense>
      )
    case 'notifications':
      return (
        <Suspense fallback={fallback}>
          <NotificationsView />
        </Suspense>
      )
    case 'subscription':
      return (
        <Suspense fallback={fallback}>
          <SubscriptionView />
        </Suspense>
      )
    case 'settings':
      return (
        <Suspense fallback={fallback}>
          <SettingsView />
        </Suspense>
      )
    default:
      return <PlaceholderPage page={page} />
  }
}

function AdminPageContent({ page }: { page: AdminPageView }) {
  const fallback = <AdminPageFallback />

  switch (page) {
    case 'admin-dashboard':
      return (
        <Suspense fallback={fallback}>
          <AdminDashboardView />
        </Suspense>
      )
    case 'admin-businesses':
      return (
        <Suspense fallback={fallback}>
          <AdminBusinessesView />
        </Suspense>
      )
    case 'admin-subscriptions':
      return (
        <Suspense fallback={fallback}>
          <AdminSubscriptionsView />
        </Suspense>
      )
    case 'admin-users':
      return (
        <Suspense fallback={fallback}>
          <AdminUsersView />
        </Suspense>
      )
    case 'admin-plans':
      return (
        <Suspense fallback={fallback}>
          <AdminPlansView />
        </Suspense>
      )
    case 'admin-settings':
      return (
        <Suspense fallback={fallback}>
          <AdminSettingsView />
        </Suspense>
      )
    default:
      return null
  }
}

export function AppShell() {
  const isAuthenticated = useAppStore((s) => s.isAuthenticated)
  const isSuperAdmin = useAppStore((s) => s.isSuperAdmin)
  const currentPage = useAppStore((s) => s.currentPage)
  const adminPage = useAppStore((s) => s.adminPage)

  // Unauthenticated: show login or register
  if (!isAuthenticated) {
    if (currentPage === 'register') {
      return (
        <>
          <RegisterPage />
          <Toaster position="top-center" richColors />
        </>
      )
    }
    return (
      <>
        <LoginPage />
        <Toaster position="top-center" richColors />
      </>
    )
  }

  // Superadmin: separate layout with violet theme
  if (isSuperAdmin) {
    return (
      <div className="flex h-screen overflow-hidden bg-slate-50">
        <AdminSidebar />
        <AdminSidebarMobile />
        <div className="flex flex-1 flex-col overflow-hidden">
          <AdminHeader />
          <main className="flex-1 overflow-y-auto p-4 md:p-6">
            <AdminPageContent page={adminPage} />
          </main>
        </div>
        <Toaster position="top-center" richColors />
      </div>
    )
  }

  // POS gets full-screen layout (no sidebar/header)
  if (currentPage === 'pos') {
    return (
      <>
        <div className="h-screen overflow-hidden">
          <PageContent page={currentPage} />
        </div>
        <Toaster position="top-center" richColors />
      </>
    )
  }

  // Authenticated business user: show app layout
  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <AppSidebar />
      <AppSidebarMobile />
      <div className="flex flex-1 flex-col overflow-hidden">
        <AppHeader />
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <PageContent page={currentPage} />
        </main>
      </div>
      <Toaster position="top-center" richColors />
    </div>
  )
}