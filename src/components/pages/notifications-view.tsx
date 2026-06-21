'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  Bell,
  CheckCheck,
  PackageX,
  CalendarClock,
  HandCoins,
  Ticket,
  Info,
  AlertTriangle,
} from 'lucide-react'

import { useAppStore } from '@/store/app-store'
import type { AppNotification, PageView } from '@/lib/types'
import { formatDate } from '@/lib/format'

import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'

const TYPE_ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  low_stock: PackageX,
  expiry: CalendarClock,
  debt_due: HandCoins,
  voucher_expiring: Ticket,
}

const SEVERITY_STYLE: Record<string, string> = {
  critical: 'border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-950/30',
  warning: 'border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30',
  info: 'border-slate-200 dark:border-slate-800',
}

export function NotificationsView() {
  const { business, navigate } = useAppStore()
  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState<AppNotification[]>([])
  const [marking, setMarking] = useState(false)

  const fetchNotifs = useCallback(async () => {
    if (!business?.id) return
    setLoading(true)
    try {
      const res = await fetch(`/api/notifications?businessId=${business.id}`)
      if (!res.ok) throw new Error('Gagal memuat notifikasi')
      const json = await res.json()
      setItems(json.data ?? [])
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Terjadi kesalahan')
    } finally {
      setLoading(false)
    }
  }, [business?.id])

  useEffect(() => {
    fetchNotifs()
  }, [fetchNotifs])

  async function handleMarkAll() {
    if (!business?.id) return
    setMarking(true)
    try {
      const res = await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ businessId: business.id, all: true }),
      })
      if (!res.ok) throw new Error('Gagal menandai')
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Terjadi kesalahan')
    } finally {
      setMarking(false)
    }
  }

  function handleClick(n: AppNotification) {
    if (!n.isRead && business) {
      fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ businessId: business.id, id: n.id }),
      }).catch(() => undefined)
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)))
    }
    if (n.link) {
      navigate(n.link as PageView)
    }
  }

  const unread = items.filter((n) => !n.isRead).length

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-20 w-full" />
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Bell className="h-6 w-6 text-emerald-600" />
            Notifikasi
            {unread > 0 && (
              <Badge className="bg-red-100 text-red-700 border-0 dark:bg-red-900/40 dark:text-red-400">
                {unread} baru
              </Badge>
            )}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Peringatan stok, kadaluarsa, jatuh tempo piutang, dan voucher
          </p>
        </div>
        {unread > 0 && (
          <Button variant="outline" onClick={handleMarkAll} disabled={marking} className="gap-2">
            <CheckCheck className="h-4 w-4" />
            Tandai Semua Dibaca
          </Button>
        )}
      </div>

      {items.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-2 p-12">
            <Bell className="h-10 w-10 text-muted-foreground/30" />
            <p className="text-sm text-muted-foreground">Tidak ada notifikasi</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {items.map((n) => {
            const Icon = TYPE_ICON[n.type] ?? Info
            const sevIcon = n.severity === 'critical' ? AlertTriangle : n.severity === 'warning' ? AlertTriangle : null
            return (
              <Card
                key={n.id}
                className={`cursor-pointer transition-shadow hover:shadow-md ${SEVERITY_STYLE[n.severity] ?? ''} ${!n.isRead ? 'ring-1 ring-emerald-300 dark:ring-emerald-800' : 'opacity-70'}`}
                onClick={() => handleClick(n)}
              >
                <CardContent className="flex items-start gap-3 p-4">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-background/60">
                    <Icon className={`h-4 w-4 ${n.severity === 'critical' ? 'text-red-600' : n.severity === 'warning' ? 'text-amber-600' : 'text-slate-500'}`} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold">{n.title}</p>
                      {!n.isRead && <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500 mt-1.5" />}
                    </div>
                    <p className="text-sm text-muted-foreground">{n.message}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{formatDate(n.createdAt)}</p>
                  </div>
                  {sevIcon && <Badge variant="outline" className={`shrink-0 ${n.severity === 'critical' ? 'border-red-300 text-red-700' : 'border-amber-300 text-amber-700'}`}>
                    {n.severity === 'critical' ? 'Urgent' : 'Peringatan'}
                  </Badge>}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
