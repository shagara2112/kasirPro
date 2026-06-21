export type PageView =
  | 'login'
  | 'register'
  | 'dashboard'
  | 'pos'
  | 'products'
  | 'inventory'
  | 'sales'
  | 'purchases'
  | 'debts'
  | 'customers'
  | 'employees'
  | 'reports'
  | 'expenses'
  | 'vouchers'
  | 'shifts'
  | 'tables'
  | 'audit'
  | 'notifications'
  | 'subscription'
  | 'settings'

export type AdminPageView =
  | 'admin-dashboard'
  | 'admin-businesses'
  | 'admin-subscriptions'
  | 'admin-users'
  | 'admin-plans'
  | 'admin-settings'

export interface User {
  id: string
  name: string
  email: string
  role: string  // owner, admin, superadmin
  businessId: string | null
  avatar?: string | null
  provider?: string // credentials, google
}

export interface Business {
  id: string
  name: string
  slug: string
  subscriptionPlan: string
  subscriptionStatus: string
  taxRate?: number
  logo?: string | null
  address?: string | null
  phone?: string | null
  email?: string | null
  taxId?: string | null
  footerText?: string | null
  businessType?: string
  receiptShowLogo?: boolean
  receiptShowAddress?: boolean
  receiptShowNpwp?: boolean
  receiptPaperSize?: string
  receiptCopies?: number
}

export interface TopProduct {
  name: string
  quantity: number
  revenue: number
}

export interface SalesByDay {
  date: string
  total: number
}

export interface PaymentMethodBreakdown {
  paymentType: string
  total: number
  count: number
}

export interface DashboardStats {
  todaySales: number
  todayTransactions: number
  todayProfit: number
  totalProducts: number
  lowStockProducts: number
  totalCustomers: number
  todayPurchases: number
  todayPurchaseTotal: number
  totalReceivables: number
  totalPayables: number
  recentTransactions: Transaction[]
  salesByDay: SalesByDay[]
  topProducts: TopProduct[]
  paymentMethodBreakdown: PaymentMethodBreakdown[]
}

export interface Product {
  id: string
  name: string
  sku?: string | null
  barcode?: string | null
  description?: string | null
  buyPrice: number
  sellPrice: number
  stock: number
  minStock: number
  unit: string
  image?: string | null
  isActive: boolean
  isTrackStock: boolean
  expiryDate?: string | null
  categoryId?: string | null
  category?: Category | null
  outletId?: string | null
  businessId: string
  createdAt: string
  updatedAt: string
}

export interface Category {
  id: string
  name: string
  description?: string | null
  color: string
  businessId: string
  _count?: { products: number }
  createdAt: string
  updatedAt: string
}

export interface Customer {
  id: string
  name: string
  phone?: string | null
  email?: string | null
  address?: string | null
  points: number
  totalSpent: number
  visitCount: number
  businessId: string
  createdAt: string
  updatedAt: string
}

export interface Employee {
  id: string
  name: string
  email?: string | null
  phone?: string | null
  pin: string
  role: string
  isActive: boolean
  businessId: string
  createdAt: string
  updatedAt: string
}

export interface PaymentMethod {
  id: string
  name: string
  type: string
  isActive: boolean
  businessId: string
  createdAt: string
  updatedAt: string
}

export interface CartItemModifier {
  name: string
  priceDelta: number
}

export interface CartItem {
  product: Product
  quantity: number
  modifiers?: CartItemModifier[]
  note?: string
}

export interface TransactionItem {
  id: string
  productId: string
  productName: string
  productPrice: number
  quantity: number
  unit: string
  subtotal: number
  buyPrice: number
  profit: number
  modifiers?: string // JSON array of {name, priceDelta}
  transactionId: string
  businessId: string
  returnItems?: { id: string; quantity: number }[]
  createdAt: string
}

export interface Transaction {
  id: string
  invoiceNo: string
  date: string
  subtotal: number
  discount: number
  discountType: string       // flat, percentage, voucher
  discountValue: number      // raw value used
  taxRate: number
  tax: number
  total: number
  paidAmount: number
  changeAmount: number
  profit: number
  paymentType: string
  paymentMethodName?: string | null
  status: string
  isCredit: boolean
  refundAmount: number
  refundedAt?: string | null
  orderType?: string
  tableId?: string | null
  kotNumber?: number | null
  note?: string | null
  customerId?: string | null
  customer?: Customer | null
  voucherId?: string | null
  voucher?: Voucher | null
  employeeId?: string | null
  outletId?: string | null
  outlet?: { id: string; name: string } | null
  businessId: string
  items: TransactionItem[]
  returns?: TransactionReturn[]
  createdAt: string
  updatedAt: string
}

export interface TransactionReturnItem {
  id: string
  returnId: string
  transactionItemId: string
  productId: string
  productName: string
  quantity: number
  unit: string
  refundAmount: number
  businessId: string
  createdAt: string
}

export interface TransactionReturn {
  id: string
  returnNo: string
  date: string
  transactionId: string
  refundAmount: number
  refundReason?: string | null
  refundedBy?: string | null
  businessId: string
  items: TransactionReturnItem[]
  createdAt: string
  updatedAt: string
}

export interface Supplier {
  id: string
  name: string
  phone?: string | null
  email?: string | null
  address?: string | null
  note?: string | null
  isActive: boolean
  businessId: string
  createdAt: string
  updatedAt: string
  _count?: { purchaseTransactions: number }
}

export interface PurchaseTransactionItem {
  id: string
  productId: string
  productName: string
  quantity: number
  unit: string
  buyPrice: number
  subtotal: number
  purchaseTransactionId: string
  businessId: string
  createdAt: string
}

export interface PurchaseTransaction {
  id: string
  invoiceNo: string
  date: string
  subtotal: number
  discount: number
  tax: number
  total: number
  paidAmount: number
  paymentType: string
  paymentMethodName?: string | null
  status: string
  isCredit: boolean
  dueDate?: string | null
  note?: string | null
  supplierId?: string | null
  supplier?: Supplier | null
  businessId: string
  items: PurchaseTransactionItem[]
  createdAt: string
  updatedAt: string
}

export interface Voucher {
  id: string
  code: string
  name: string
  type: string         // percentage, flat
  value: number        // percentage number or rupiah amount
  minPurchase: number
  maxDiscount?: number | null
  usageLimit: number
  usedCount: number
  validFrom?: string | null
  validUntil?: string | null
  isActive: boolean
  businessId: string
  createdAt: string
  updatedAt: string
}

export interface DebtPayment {
  id: string
  type: string // 'receivable' | 'payable'
  amount: number
  paymentType: string
  paymentMethodName?: string | null
  note?: string | null
  date: string
  businessId: string
  transactionId?: string | null
  purchaseTransactionId?: string | null
  createdAt: string
  updatedAt: string
}

// Admin / Superadmin types
export interface SubscriptionPlan {
  id: string
  name: string
  displayName: string
  price: number
  maxProducts: number
  maxEmployees: number
  maxOutlets: number
  features: string  // JSON string
  isActive: boolean
  sortOrder: number
  createdAt: string
  updatedAt: string
}

export interface AdminDashboardStats {
  totalBusinesses: number
  activeBusinesses: number
  totalUsers: number
  totalTransactions: number
  totalRevenue: number
  planDistribution: { plan: string; count: number }[]
  recentBusinesses: AdminBusiness[]
  monthlyGrowth: { month: string; businesses: number }[]
}

export interface AdminBusiness {
  id: string
  name: string
  slug: string
  email?: string | null
  phone?: string | null
  subscriptionPlan: string
  subscriptionStatus: string
  subscriptionExpiry?: string | null
  maxProducts: number
  maxEmployees: number
  maxOutlets: number
  _count: {
    users: number
    products: number
    transactions: number
    customers: number
  }
  createdAt: string
}

export interface AdminUser {
  id: string
  name: string
  email: string
  role: string
  businessId: string | null
  business?: { id: string; name: string } | null
  createdAt: string
}

// ==========================================
// AUDIT LOG
// ==========================================
export interface AuditLog {
  id: string
  action: string
  entity: string
  entityId?: string | null
  description: string
  metadata: string
  userId?: string | null
  userName?: string | null
  businessId: string
  ipAddress?: string | null
  createdAt: string
}

// ==========================================
// SHIFT & CASH DRAWER
// ==========================================
export interface Shift {
  id: string
  shiftNumber: number
  employeeId?: string | null
  employeeName: string
  openedAt: string
  closedAt?: string | null
  openingCash: number
  cashSales: number
  nonCashSales: number
  expectedCash: number
  countedCash: number
  difference: number
  refunds: number
  transactionCount: number
  status: string
  note?: string | null
  businessId: string
  createdAt: string
  updatedAt: string
}

// ==========================================
// F&B: RESTAURANT TABLE
// ==========================================
export interface RestaurantTable {
  id: string
  name: string
  capacity: number
  area?: string | null
  status: string
  isActive: boolean
  outletId?: string | null
  businessId: string
  createdAt: string
  updatedAt: string
}

// ==========================================
// F&B: PRODUCT MODIFIERS
// ==========================================
export interface ProductModifierOption {
  id: string
  groupId: string
  name: string
  priceDelta: number
  isActive: boolean
  createdAt: string
}

export interface ProductModifierGroup {
  id: string
  name: string
  required: boolean
  multiple: boolean
  productId: string
  options: ProductModifierOption[]
  businessId: string
  createdAt: string
  updatedAt: string
}

// ==========================================
// STOCK TRANSFER
// ==========================================
export interface StockTransferItem {
  id: string
  transferId: string
  productId: string
  productName: string
  quantity: number
  unit: string
  businessId: string
  createdAt: string
}

export interface StockTransfer {
  id: string
  transferNo: string
  date: string
  fromOutletId?: string | null
  toOutletId?: string | null
  status: string
  note?: string | null
  businessId: string
  items: StockTransferItem[]
  createdAt: string
  updatedAt: string
}

// ==========================================
// NOTIFICATIONS
// ==========================================
export interface AppNotification {
  id: string
  type: string
  title: string
  message: string
  link?: string | null
  severity: string
  isRead: boolean
  userId?: string | null
  businessId: string
  createdAt: string
}