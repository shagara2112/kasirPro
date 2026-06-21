'use client'

import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { toast } from 'sonner'
import { Loader2, Store, ShoppingBag } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { useAppStore } from '@/store/app-store'
import type { User, Business } from '@/lib/types'

/**
 * Route target after Google OAuth completes. Determines whether the user is new
 * (needs a business name) or returning, then populates the zustand store.
 */
export function GoogleCallbackPage() {
  const searchParams = useSearchParams()
  const callbackError = searchParams.get('error')
  const { login, navigate } = useAppStore()
  const initialized = useRef(false)

  const [loading, setLoading] = useState(true)
  const [needsRegistration, setNeedsRegistration] = useState(false)
  const [googleUser, setGoogleUser] = useState<{ name: string; email: string } | null>(null)
  const [businessName, setBusinessName] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (initialized.current) return
    initialized.current = true

    async function bootstrap() {
      if (callbackError) {
        toast.error('Gagal masuk dengan Google: ' + callbackError)
        navigate('login')
        return
      }
      try {
        const res = await fetch('/api/auth/me')
        if (!res.ok) throw new Error('Sesi tidak ditemukan')
        const data = await res.json()
        if (!data.authenticated) {
          toast.error('Sesi Google berakhir. Silakan coba lagi.')
          navigate('login')
          return
        }
        if (data.needsRegistration || !data.business) {
          setGoogleUser({ name: data.user.name, email: data.user.email })
          setNeedsRegistration(true)
          setLoading(false)
          return
        }
        // Returning user: populate store and go to dashboard
        login(data.user as User, data.business as Business)
        navigate('dashboard')
        toast.success(`Selamat datang, ${data.user.name}!`)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Gagal memuat sesi')
        navigate('login')
      } finally {
        setLoading(false)
      }
    }
    bootstrap()
  }, [callbackError, login, navigate])

  async function handleCompleteRegistration(e: React.FormEvent) {
    e.preventDefault()
    if (!businessName.trim()) {
      toast.error('Nama usaha wajib diisi')
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch('/api/auth/complete-google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ businessName: businessName.trim() }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Gagal menyelesaikan pendaftaran')
      login(data.user as User, data.business as Business)
      navigate('dashboard')
      toast.success('Pendaftaran berhasil! Selamat datang di KasirPro.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Terjadi kesalahan')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading || (!needsRegistration && !callbackError)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-gradient-to-br from-emerald-600 via-emerald-700 to-emerald-900">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-2xl">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        </div>
        <p className="text-white/90 text-sm">Menyelesaikan masuk Google...</p>
      </div>
    )
  }

  if (needsRegistration) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-600 via-emerald-700 to-emerald-900 p-4">
        <Card className="relative w-full max-w-md shadow-2xl border-0">
          <CardHeader className="text-center pb-2">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-lg shadow-emerald-600/30">
              <Store className="size-8" />
            </div>
            <CardTitle className="text-2xl font-bold text-gray-900">Lengkapi Pendaftaran</CardTitle>
            <CardDescription className="text-sm text-gray-500">
              Halo {googleUser?.name}, masukkan nama usaha untuk mulai
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCompleteRegistration} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="g-business-name">Nama Usaha</Label>
                <Input
                  id="g-business-name"
                  type="text"
                  placeholder="Contoh: Toko Sejahtera"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  autoFocus
                  disabled={submitting}
                />
              </div>
              <Button
                type="submit"
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white h-10 font-medium gap-2"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Memproses...
                  </>
                ) : (
                  <>
                    <ShoppingBag className="size-4" />
                    Mulai Bisnis Saya
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    )
  }

  return null
}
