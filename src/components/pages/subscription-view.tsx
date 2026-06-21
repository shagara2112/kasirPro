'use client'

import { useAppStore } from '@/store/app-store'
import { toast } from 'sonner'
import {
  Check,
  Crown,
  Sparkles,
  Rocket,
  Building2,
  MessageCircle,
  Phone,
  Mail,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'

// ── Plan Data ────────────────────────────────────────────────────────────────

interface PlanFeature {
  text: string
}

interface PlanData {
  id: string
  name: string
  price: number
  badge: { label: string; variant: 'default' | 'emerald' | 'amber' | 'purple' } | null
  features: PlanFeature[]
}

const plans: PlanData[] = [
  {
    id: 'free',
    name: 'Gratis',
    price: 0,
    badge: null,
    features: [
      { text: '1 Outlet' },
      { text: 'Maks 50 Produk' },
      { text: '3 Karyawan' },
      { text: 'Laporan Dasar' },
      { text: '1 Metode Pembayaran' },
    ],
  },
  {
    id: 'starter',
    name: 'Starter',
    price: 99000,
    badge: { label: 'Populer', variant: 'emerald' },
    features: [
      { text: '2 Outlet' },
      { text: 'Maks 200 Produk' },
      { text: '5 Karyawan' },
      { text: 'Laporan Lengkap' },
      { text: '5 Metode Pembayaran' },
      { text: 'Manajemen Pelanggan' },
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 249000,
    badge: { label: 'Terbaik', variant: 'amber' },
    features: [
      { text: '5 Outlet' },
      { text: 'Maks 1000 Produk' },
      { text: '20 Karyawan' },
      { text: 'Semua Laporan + Export' },
      { text: 'Metode Pembayaran Unlimited' },
      { text: 'CRM & Loyalty Points' },
      { text: 'Multi-Satuan Harga' },
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: 499000,
    badge: { label: 'Premium', variant: 'purple' },
    features: [
      { text: 'Outlet Unlimited' },
      { text: 'Produk Unlimited' },
      { text: 'Karyawan Unlimited' },
      { text: 'Semua Fitur Pro' },
      { text: 'API Access' },
      { text: 'Priority Support' },
      { text: 'Custom Branding' },
    ],
  },
]

// ── Badge Color Map ──────────────────────────────────────────────────────────

function getBadgeClasses(variant: 'default' | 'emerald' | 'amber' | 'purple') {
  switch (variant) {
    case 'emerald':
      return 'bg-emerald-100 text-emerald-700 border-emerald-200'
    case 'amber':
      return 'bg-amber-100 text-amber-700 border-amber-200'
    case 'purple':
      return 'bg-purple-100 text-purple-700 border-purple-200'
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200'
  }
}

function getCardIcon(planId: string) {
  switch (planId) {
    case 'free':
      return <Sparkles className="size-5 text-slate-400" />
    case 'starter':
      return <Rocket className="size-5 text-emerald-500" />
    case 'pro':
      return <Crown className="size-5 text-amber-500" />
    case 'enterprise':
      return <Building2 className="size-5 text-purple-500" />
    default:
      return <Sparkles className="size-5 text-slate-400" />
  }
}

// ── FAQ Data ─────────────────────────────────────────────────────────────────

const faqs = [
  {
    question: 'Apakah saya bisa mengganti paket kapan saja?',
    answer:
      'Ya, Anda bisa mengganti paket langganan kapan saja. Perubahan akan berlaku pada periode billing berikutnya. Jika Anda mengupgrade, Anda akan mendapatkan akses fitur baru secara langsung.',
  },
  {
    question: 'Bagaimana cara pembayaran?',
    answer:
      'Kami menerima pembayaran melalui transfer bank (BCA, Mandiri, BNI, BRI), e-wallet (GoPay, OVO, DANA), dan kartu kredit/debit. Semua transaksi diproses dengan aman dan terenkripsi.',
  },
  {
    question: 'Apakah ada biaya setup?',
    answer:
      'Tidak ada biaya setup untuk semua paket. Anda bisa langsung mulai menggunakan KasirPintar setelah mendaftar. Gratis tanpa kartu kredit untuk paket Gratis.',
  },
  {
    question: 'Berapa lama masa percobaan gratis?',
    answer:
      'Paket Gratis bisa digunakan selamanya tanpa batas waktu. Untuk paket berbayar, kami menyediakan masa trial 14 hari gratis sehingga Anda bisa mencoba semua fitur sebelum berlangganan.',
  },
]

// ── Format Currency ──────────────────────────────────────────────────────────

function formatCurrency(amount: number): string {
  return `Rp ${new Intl.NumberFormat('id-ID').format(amount)}`
}

// ── Component ────────────────────────────────────────────────────────────────

export function SubscriptionView() {
  const business = useAppStore((s) => s.business)
  const currentPlan = business?.subscriptionPlan ?? 'free'

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center space-y-3">
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
          Pilih Paket Langganan
        </h1>
        <p className="text-slate-500 text-sm md:text-base max-w-lg mx-auto">
          Tingkatkan usaha Anda dengan fitur yang lebih lengkap
        </p>
        {business && (
          <Badge
            variant="outline"
            className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-emerald-50 text-emerald-700 border-emerald-200"
          >
            <span className="size-1.5 rounded-full bg-emerald-500" />
            Paket Saat Ini:{' '}
            {plans.find((p) => p.id === currentPlan)?.name ?? currentPlan}
          </Badge>
        )}
      </div>

      {/* Pricing Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5">
        {plans.map((plan) => {
          const isCurrent = plan.id === currentPlan
          const isDowngrade =
            plans.findIndex((p) => p.id === plan.id) <
            plans.findIndex((p) => p.id === currentPlan)

          return (
            <Card
              key={plan.id}
              className={`relative flex flex-col overflow-hidden transition-all duration-200 ${
                isCurrent
                  ? 'border-2 border-emerald-500 shadow-md shadow-emerald-500/10'
                  : 'border border-slate-200 hover:border-slate-300 hover:shadow-sm'
              }`}
            >
              {/* Badge */}
              {plan.badge && !isCurrent && (
                <div className="absolute top-3 right-3">
                  <Badge
                    variant="outline"
                    className={`text-[10px] font-semibold px-2 py-0.5 border ${getBadgeClasses(plan.badge.variant)}`}
                  >
                    {plan.badge.label}
                  </Badge>
                </div>
              )}
              {isCurrent && (
                <div className="absolute top-3 right-3">
                  <Badge
                    variant="outline"
                    className="text-[10px] font-semibold px-2 py-0.5 border bg-emerald-50 text-emerald-700 border-emerald-200"
                  >
                    Saat Ini
                  </Badge>
                </div>
              )}

              <CardContent className="flex flex-col flex-1 p-5 pt-5">
                {/* Plan Icon & Name */}
                <div className="flex items-center gap-2.5 mb-1">
                  {getCardIcon(plan.id)}
                  <h3 className="text-lg font-semibold text-slate-900">
                    {plan.name}
                  </h3>
                </div>

                {/* Price */}
                <div className="mt-3 mb-5">
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-bold text-slate-900">
                      {formatCurrency(plan.price)}
                    </span>
                    <span className="text-sm text-slate-400">/bulan</span>
                  </div>
                </div>

                {/* Divider */}
                <div className="border-t border-slate-100 mb-4" />

                {/* Features */}
                <ul className="space-y-2.5 flex-1">
                  {plan.features.map((feature) => (
                    <li key={feature.text} className="flex items-start gap-2.5">
                      <Check className="size-4 text-emerald-500 mt-0.5 shrink-0" />
                      <span className="text-sm text-slate-600">
                        {feature.text}
                      </span>
                    </li>
                  ))}
                </ul>

                {/* Button */}
                <div className="mt-6">
                  {isCurrent ? (
                    <Button
                      variant="outline"
                      className="w-full cursor-not-allowed text-slate-400 border-slate-200 bg-slate-50"
                      disabled
                    >
                      Paket Aktif
                    </Button>
                  ) : isDowngrade ? (
                    <Button
                      variant="outline"
                      className="w-full text-slate-600 hover:text-slate-700 border-slate-300"
                      onClick={() =>
                        toast.info(
                          'Fitur downgrade akan segera tersedia!'
                        )
                      }
                    >
                      Downgrade
                    </Button>
                  ) : (
                    <Button
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
                      onClick={() =>
                        toast.info(
                          'Fitur upgrade akan segera tersedia!'
                        )
                      }
                    >
                      Upgrade
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* FAQ Section */}
      <div className="max-w-3xl mx-auto">
        <h2 className="text-lg font-semibold text-slate-900 text-center mb-5">
          Pertanyaan yang Sering Diajukan
        </h2>
        <Accordion type="single" collapsible className="w-full">
          {faqs.map((faq, index) => (
            <AccordionItem
              key={index}
              value={`faq-${index}`}
              className="border-slate-200"
            >
              <AccordionTrigger className="text-sm font-medium text-slate-700 hover:text-slate-900 hover:no-underline">
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="text-sm text-slate-500 leading-relaxed">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>

      {/* Contact Card */}
      <Card className="max-w-3xl mx-auto border-slate-200">
        <CardContent className="flex flex-col sm:flex-row items-center gap-4 p-6">
          <div className="flex items-center justify-center size-12 rounded-full bg-emerald-100 shrink-0">
            <MessageCircle className="size-5 text-emerald-600" />
          </div>
          <div className="text-center sm:text-left flex-1">
            <h3 className="text-sm font-semibold text-slate-900">
              Butuh bantuan?
            </h3>
            <p className="text-sm text-slate-500 mt-0.5">
              Tim kami siap membantu Anda memilih paket yang tepat untuk usaha
              Anda.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 text-slate-600"
              onClick={() => toast.info('Fitur ini akan segera tersedia!')}
            >
              <Phone className="size-3.5" />
              <span className="hidden sm:inline">Hubungi</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 text-slate-600"
              onClick={() => toast.info('Fitur ini akan segera tersedia!')}
            >
              <Mail className="size-3.5" />
              <span className="hidden sm:inline">Email</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}