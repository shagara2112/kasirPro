'use client'

import { Shield, Info, Database, Bell } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

export function AdminSettingsView() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Pengaturan Platform</h2>
        <p className="text-sm text-gray-500 mt-1">Konfigurasi sistem POS Pintar secara keseluruhan</p>
      </div>

      {/* System Info */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Info className="size-5 text-violet-600" />
            Informasi Sistem
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-lg bg-gray-50 p-3">
              <p className="text-xs text-gray-500">Versi Aplikasi</p>
              <p className="text-sm font-semibold text-gray-900 mt-0.5">1.0.0</p>
            </div>
            <div className="rounded-lg bg-gray-50 p-3">
              <p className="text-xs text-gray-500">Framework</p>
              <p className="text-sm font-semibold text-gray-900 mt-0.5">Next.js 16 + Prisma</p>
            </div>
            <div className="rounded-lg bg-gray-50 p-3">
              <p className="text-xs text-gray-500">Database</p>
              <p className="text-sm font-semibold text-gray-900 mt-0.5">SQLite</p>
            </div>
            <div className="rounded-lg bg-gray-50 p-3">
              <p className="text-xs text-gray-500">Model Database</p>
              <p className="text-sm font-semibold text-gray-900 mt-0.5">18 Models</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Maintenance */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Database className="size-5 text-violet-600" />
            Maintenance
          </CardTitle>
          <CardDescription>Kelola database dan performa sistem</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between p-3 rounded-lg bg-gray-50">
            <div>
              <p className="text-sm font-medium text-gray-900">Backup Database</p>
              <p className="text-xs text-gray-500">Unduh backup lengkap database</p>
            </div>
            <Badge variant="secondary" className="bg-emerald-50 text-emerald-700">Aktif</Badge>
          </div>
          <div className="flex items-center justify-between p-3 rounded-lg bg-gray-50">
            <div>
              <p className="text-sm font-medium text-gray-900">Mode Maintenance</p>
              <p className="text-xs text-gray-500">Nonaktifkan sementara akses bisnis</p>
            </div>
            <Badge variant="secondary" className="bg-gray-100 text-gray-600">Nonaktif</Badge>
          </div>
        </CardContent>
      </Card>

      {/* Notifications */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Bell className="size-5 text-violet-600" />
            Notifikasi Platform
          </CardTitle>
          <CardDescription>Kirim notifikasi ke semua bisnis</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between p-3 rounded-lg border-2 border-dashed border-gray-200">
            <div className="flex items-center gap-3">
              <Shield className="size-5 text-gray-400" />
              <div>
                <p className="text-sm font-medium text-gray-900">Broadcast Message</p>
                <p className="text-xs text-gray-500">Kirim pengumuman ke seluruh pengguna bisnis</p>
              </div>
            </div>
            <Badge variant="outline">Segera Hadir</Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}