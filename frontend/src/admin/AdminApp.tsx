import { Box, CircularProgress, CssBaseline, Tab, Tabs, ThemeProvider } from '@mui/material'
import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { api } from '../api/client'
import type { Role, Service } from '../api/types'
import { AuthProvider, useAuth } from './auth'
import { CrudPage } from './crud/CrudPage'
import * as R from './crud/resources'
import { AdminLayout } from './Layout'
import { MediaLibrary } from './media'
import { adminTheme } from './theme'
import { ConfirmProvider, NotifierProvider } from './ui'

const LoginPage = lazy(() => import('./pages/LoginPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const LeadsPage = lazy(() => import('./pages/LeadsPage'))
const ShipmentsPage = lazy(() => import('./pages/ShipmentsPage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))
const UsersPage = lazy(() => import('./pages/UsersPage'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))
const AuditPage = lazy(() => import('./pages/AuditPage'))

export default function AdminApp() {
  useEffect(() => {
    // Panel arama motorlarına kapalı.
    const m = document.createElement('meta')
    m.name = 'robots'
    m.content = 'noindex, nofollow'
    document.head.appendChild(m)
    document.title = 'Yönetim Paneli | KTL Lojistik'
    return () => m.remove()
  }, [])
  return (
    <ThemeProvider theme={adminTheme}>
      <CssBaseline />
      <NotifierProvider>
        <ConfirmProvider>
          <AuthProvider>
            <Suspense fallback={<Spinner />}>
              <Gate />
            </Suspense>
          </AuthProvider>
        </ConfirmProvider>
      </NotifierProvider>
    </ThemeProvider>
  )
}

const Spinner = () => (
  <Box sx={{ minHeight: '60vh', display: 'grid', placeItems: 'center' }}>
    <CircularProgress />
  </Box>
)

function Gate() {
  const { user, ready } = useAuth()
  if (!ready) return <Spinner />
  if (!user)
    return (
      <Routes>
        <Route path="*" element={<LoginPage />} />
      </Routes>
    )
  if (user.mustChangePassword)
    return (
      <Box sx={{ p: 3 }}>
        <ProfilePage forced />
      </Box>
    )
  const only = (roles: Role[], el: ReactNode) => (roles.includes(user.role) ? el : <Navigate to="/yonetim" replace />)
  const content: Role[] = ['Admin', 'Editor']
  return (
    <Routes>
      <Route element={<AdminLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="talepler" element={<LeadsPage />} />
        <Route path="sevkiyatlar" element={<ShipmentsPage />} />
        <Route path="slaytlar" element={only(content, <CrudPage def={R.slides} />)} />
        <Route path="hizmetler" element={only(content, <CrudPage def={R.services} />)} />
        <Route path="ana-sayfa" element={only(content, <Tabbed tabs={[['Rakamlar', <CrudPage def={R.stats} />], ['Neden biz?', <CrudPage def={R.features} />], ['Çalışma adımları', <CrudPage def={R.steps} />]]} />)} />
        <Route path="sss" element={only(content, <FaqWithServices />)} />
        <Route path="blog" element={only(content, <CrudPage def={R.posts} />)} />
        <Route path="sayfalar" element={only(content, <CrudPage def={R.pages} />)} />
        <Route path="referanslar" element={only(content, <Tabbed tabs={[['Müşteri yorumları', <CrudPage def={R.testimonials} />], ['Referans logoları', <CrudPage def={R.clients} />]]} />)} />
        <Route path="subeler" element={only(content, <CrudPage def={R.branches} />)} />
        <Route path="medya" element={only(content, <MediaLibrary />)} />
        <Route path="ayarlar" element={only(content, <SettingsPage />)} />
        <Route path="yonlendirmeler" element={only(['Admin'], <CrudPage def={R.redirects} />)} />
        <Route path="kullanicilar" element={only(['Admin'], <UsersPage />)} />
        <Route path="kayitlar" element={only(['Admin'], <AuditPage />)} />
        <Route path="profil" element={<ProfilePage />} />
        <Route path="*" element={<Navigate to="/yonetim" replace />} />
      </Route>
    </Routes>
  )
}

function Tabbed({ tabs }: { tabs: [string, ReactNode][] }) {
  const [i, setI] = useState(0)
  return (
    <Box>
      <Tabs value={i} onChange={(_, v) => setI(v)} sx={{ mb: 2 }} variant="scrollable">
        {tabs.map(([t]) => (
          <Tab key={t} label={t} />
        ))}
      </Tabs>
      <Box key={i}>{tabs[i][1]}</Box>
    </Box>
  )
}

/** SSS formundaki "ilgili hizmet" listesi için hizmetleri önceden yükler. */
function FaqWithServices() {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    api.get<Service[]>('/admin/services').then((s) => R.setServiceOptions(s)).finally(() => setReady(true))
  }, [])
  return ready ? <CrudPage def={R.faqs} /> : <Spinner />
}
