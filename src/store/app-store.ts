import { create } from 'zustand'
import type { PageView, AdminPageView, User, Business, DashboardStats, Product, Category, Customer, PaymentMethod, CartItem, Transaction, Voucher, AdminDashboardStats, AdminBusiness, AdminUser, SubscriptionPlan } from '@/lib/types'

export type DiscountType = 'flat' | 'percentage' | 'voucher'

interface AppState {
  user: User | null
  business: Business | null
  isAuthenticated: boolean
  isSuperAdmin: boolean
  currentPage: PageView
  adminPage: AdminPageView
  sidebarOpen: boolean
  dashboardStats: DashboardStats | null
  adminStats: AdminDashboardStats | null

  // POS State
  cart: CartItem[]
  products: Product[]
  transactions: Transaction[]
  categories: Category[]
  customers: Customer[]
  paymentMethods: PaymentMethod[]
  selectedCustomer: Customer | null
  selectedPaymentMethod: PaymentMethod | null
  // Discount state
  posDiscountType: DiscountType
  posDiscountValue: number       // flat: rupiah, percentage: number (e.g. 10 for 10%)
  posVoucherCode: string
  posAppliedVoucher: Voucher | null
  posTaxRate: number             // from business settings, default 11
  lastTransaction: Transaction | null

  // Admin state
  adminBusinesses: AdminBusiness[]
  adminUsers: AdminUser[]
  adminPlans: SubscriptionPlan[]

  // Navigation & Auth
  navigate: (page: PageView) => void
  navigateAdmin: (page: AdminPageView) => void
  login: (user: User, business: Business | null) => void
  logout: () => void
  setBusiness: (business: Business) => void
  toggleSidebar: () => void
  setSidebarOpen: (open: boolean) => void
  setDashboardStats: (stats: DashboardStats) => void
  setAdminStats: (stats: AdminDashboardStats) => void

  // POS Actions
  setProducts: (products: Product[]) => void
  setTransactions: (transactions: Transaction[]) => void
  setCategories: (categories: Category[]) => void
  setCustomers: (customers: Customer[]) => void
  setPaymentMethods: (paymentMethods: PaymentMethod[]) => void
  setSelectedCustomer: (customer: Customer | null) => void
  setSelectedPaymentMethod: (method: PaymentMethod | null) => void
  setPosDiscountType: (type: DiscountType) => void
  setPosDiscountValue: (value: number) => void
  setPosVoucherCode: (code: string) => void
  setPosAppliedVoucher: (voucher: Voucher | null) => void
  setPosTaxRate: (rate: number) => void

  addToCart: (product: Product, quantity?: number) => void
  removeFromCart: (productId: string) => void
  updateCartQuantity: (productId: string, quantity: number) => void
  clearCart: () => void
  getCartSubtotal: () => number
  getCartDiscountAmount: () => number
  getCartTax: () => number
  getCartTotal: () => number
  setLastTransaction: (transaction: Transaction | null) => void

  // Admin Actions
  setAdminBusinesses: (businesses: AdminBusiness[]) => void
  setAdminUsers: (users: AdminUser[]) => void
  setAdminPlans: (plans: SubscriptionPlan[]) => void
}

export const useAppStore = create<AppState>((set, get) => ({
  user: null,
  business: null,
  isAuthenticated: false,
  isSuperAdmin: false,
  currentPage: 'login',
  adminPage: 'admin-dashboard',
  sidebarOpen: false,
  dashboardStats: null,
  adminStats: null,

  // POS State
  cart: [],
  products: [],
  transactions: [],
  categories: [],
  customers: [],
  paymentMethods: [],
  selectedCustomer: null,
  selectedPaymentMethod: null,
  posDiscountType: 'flat',
  posDiscountValue: 0,
  posVoucherCode: '',
  posAppliedVoucher: null,
  posTaxRate: 11,
  lastTransaction: null,

  // Admin state
  adminBusinesses: [],
  adminUsers: [],
  adminPlans: [],

  // Navigation & Auth
  navigate: (page) => set({ currentPage: page }),
  navigateAdmin: (page) => set({ adminPage: page }),
  login: (user, business) => {
    const isSuperAdmin = user.role === 'superadmin'
    set({
      user,
      business,
      isSuperAdmin,
      isAuthenticated: true,
      currentPage: isSuperAdmin ? 'dashboard' : 'dashboard',
      adminPage: 'admin-dashboard',
    })
  },
  logout: () =>
    set({
      user: null,
      business: null,
      isAuthenticated: false,
      isSuperAdmin: false,
      currentPage: 'login',
      adminPage: 'admin-dashboard',
      dashboardStats: null,
      adminStats: null,
      sidebarOpen: false,
      cart: [],
      products: [],
      transactions: [],
      categories: [],
      customers: [],
      paymentMethods: [],
      selectedCustomer: null,
      selectedPaymentMethod: null,
      posDiscountType: 'flat',
      posDiscountValue: 0,
      posVoucherCode: '',
      posAppliedVoucher: null,
      lastTransaction: null,
      adminBusinesses: [],
      adminUsers: [],
      adminPlans: [],
    }),
  setBusiness: (business) => set({ business }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setDashboardStats: (stats) => set({ dashboardStats: stats }),
  setAdminStats: (stats) => set({ adminStats: stats }),

  // POS Actions
  setProducts: (products) => set({ products }),
  setTransactions: (transactions) => set({ transactions }),
  setCategories: (categories) => set({ categories }),
  setCustomers: (customers) => set({ customers }),
  setPaymentMethods: (paymentMethods) => set({ paymentMethods }),
  setSelectedCustomer: (customer) => set({ selectedCustomer: customer }),
  setSelectedPaymentMethod: (method) => set({ selectedPaymentMethod: method }),
  setPosDiscountType: (type) => set({ posDiscountType: type, posDiscountValue: 0, posVoucherCode: '', posAppliedVoucher: null }),
  setPosDiscountValue: (value) => set({ posDiscountValue: value }),
  setPosVoucherCode: (code) => set({ posVoucherCode: code }),
  setPosAppliedVoucher: (voucher) => set({ posAppliedVoucher: voucher }),
  setPosTaxRate: (rate) => set({ posTaxRate: rate }),

  addToCart: (product, quantity = 1) =>
    set((state) => {
      const existing = state.cart.find((item) => item.product.id === product.id)
      if (existing) {
        return {
          cart: state.cart.map((item) =>
            item.product.id === product.id
              ? { ...item, quantity: item.quantity + quantity }
              : item
          ),
        }
      }
      return { cart: [...state.cart, { product, quantity }] }
    }),

  removeFromCart: (productId) =>
    set((state) => ({
      cart: state.cart.filter((item) => item.product.id !== productId),
    })),

  updateCartQuantity: (productId, quantity) =>
    set((state) => ({
      cart: quantity <= 0
        ? state.cart.filter((item) => item.product.id !== productId)
        : state.cart.map((item) =>
            item.product.id === productId ? { ...item, quantity } : item
          ),
    })),

  clearCart: () =>
    set({
      cart: [],
      selectedCustomer: null,
      selectedPaymentMethod: null,
      posDiscountType: 'flat',
      posDiscountValue: 0,
      posVoucherCode: '',
      posAppliedVoucher: null,
    }),

  getCartSubtotal: () => {
    const { cart } = get()
    return cart.reduce((sum, item) => sum + item.product.sellPrice * item.quantity, 0)
  },

  getCartDiscountAmount: () => {
    const { posDiscountType, posDiscountValue, posAppliedVoucher } = get()
    const subtotal = get().getCartSubtotal()

    if (posDiscountType === 'flat') {
      return Math.min(posDiscountValue, subtotal)
    }

    if (posDiscountType === 'percentage') {
      const amount = Math.round(subtotal * (posDiscountValue / 100))
      return Math.min(amount, subtotal)
    }

    if (posDiscountType === 'voucher' && posAppliedVoucher) {
      if (posAppliedVoucher.type === 'percentage') {
        const amount = Math.round(subtotal * (posAppliedVoucher.value / 100))
        if (posAppliedVoucher.maxDiscount && amount > posAppliedVoucher.maxDiscount) {
          return Math.round(posAppliedVoucher.maxDiscount)
        }
        return amount
      }
      // flat voucher
      return Math.min(posAppliedVoucher.value, subtotal)
    }

    return 0
  },

  getCartTax: () => {
    const subtotal = get().getCartSubtotal()
    const discount = get().getCartDiscountAmount()
    const { posTaxRate } = get()
    const taxable = Math.max(0, subtotal - discount)
    return Math.round(taxable * (posTaxRate / 100))
  },

  getCartTotal: () => {
    const subtotal = get().getCartSubtotal()
    const discount = get().getCartDiscountAmount()
    const { posTaxRate } = get()
    const taxable = Math.max(0, subtotal - discount)
    const tax = Math.round(taxable * (posTaxRate / 100))
    return taxable + tax
  },

  setLastTransaction: (transaction) => set({ lastTransaction: transaction }),

  // Admin Actions
  setAdminBusinesses: (businesses) => set({ adminBusinesses: businesses }),
  setAdminUsers: (users) => set({ adminUsers: users }),
  setAdminPlans: (plans) => set({ adminPlans: plans }),
}))