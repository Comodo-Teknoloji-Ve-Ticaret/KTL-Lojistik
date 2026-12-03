import Article from '@mui/icons-material/Article'
import Dashboard from '@mui/icons-material/Dashboard'
import Description from '@mui/icons-material/Description'
import Help from '@mui/icons-material/Help'
import History from '@mui/icons-material/History'
import Inbox from '@mui/icons-material/Inbox'
import LocalShipping from '@mui/icons-material/LocalShipping'
import Logout from '@mui/icons-material/Logout'
import Menu from '@mui/icons-material/Menu'
import OpenInNew from '@mui/icons-material/OpenInNew'
import People from '@mui/icons-material/People'
import Person from '@mui/icons-material/Person'
import PhotoLibrary from '@mui/icons-material/PhotoLibrary'
import Settings from '@mui/icons-material/Settings'
import Slideshow from '@mui/icons-material/Slideshow'
import Star from '@mui/icons-material/Star'
import Store from '@mui/icons-material/Store'
import SwapHoriz from '@mui/icons-material/SwapHoriz'
import ViewQuilt from '@mui/icons-material/ViewQuilt'
import Work from '@mui/icons-material/Work'
import { AppBar, Box, Divider, Drawer, IconButton, List, ListItemButton, ListItemIcon, ListItemText, ListSubheader, Toolbar, Tooltip, Typography, useMediaQuery, useTheme } from '@mui/material'
import { useState, type ReactNode } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import type { Role } from '../api/types'
import { roleLabel } from '../api/types'
import { Logo } from '../shared/Logo'
import { useAuth } from './auth'
import { siteUrl } from './crud/resources'

const W = 260

interface Item {
  to: string
  label: string
  icon: ReactNode
  roles: Role[]
}
const ALL: Role[] = ['Admin', 'Editor', 'Sales']
const CONTENT: Role[] = ['Admin', 'Editor']
const GROUPS: { title: string; items: Item[] }[] = [
  { title: 'Genel', items: [{ to: '', label: 'Genel bakış', icon: <Dashboard />, roles: ALL }] },
  {
    title: 'Satış',
    items: [
      { to: 'talepler', label: 'Teklif talepleri', icon: <Inbox />, roles: ALL },
      { to: 'sevkiyatlar', label: 'Sevkiyat takibi', icon: <LocalShipping />, roles: ALL },
    ],
  },
  {
    title: 'Site içeriği',
    items: [
      { to: 'slaytlar', label: 'Ana sayfa slaytları', icon: <Slideshow />, roles: CONTENT },
      { to: 'hizmetler', label: 'Hizmetler', icon: <Work />, roles: CONTENT },
      { to: 'ana-sayfa', label: 'Ana sayfa bölümleri', icon: <ViewQuilt />, roles: CONTENT },
      { to: 'sss', label: 'SSS', icon: <Help />, roles: CONTENT },
      { to: 'blog', label: 'Blog', icon: <Article />, roles: CONTENT },
      { to: 'sayfalar', label: 'Sayfalar', icon: <Description />, roles: CONTENT },
      { to: 'referanslar', label: 'Yorumlar ve referanslar', icon: <Star />, roles: CONTENT },
      { to: 'subeler', label: 'Şubeler', icon: <Store />, roles: CONTENT },
      { to: 'medya', label: 'Medya kütüphanesi', icon: <PhotoLibrary />, roles: CONTENT },
    ],
  },
  {
    title: 'Yönetim',
    items: [
      { to: 'ayarlar', label: 'Site ayarları', icon: <Settings />, roles: CONTENT },
      { to: 'yonlendirmeler', label: 'Yönlendirmeler', icon: <SwapHoriz />, roles: ['Admin'] },
      { to: 'kullanicilar', label: 'Kullanıcılar', icon: <People />, roles: ['Admin'] },
      { to: 'kayitlar', label: 'İşlem kayıtları', icon: <History />, roles: ['Admin'] },
      { to: 'profil', label: 'Profilim ve güvenlik', icon: <Person />, roles: ALL },
    ],
  },
]

export function titleFor(path: string) {
  const seg = path.replace(/^\/yonetim\/?/, '').split('/')[0]
  for (const g of GROUPS) for (const i of g.items) if (i.to === seg) return i.label
  return 'Yönetim paneli'
}

export function AdminLayout() {
  const { user, logout, can } = useAuth()
  const theme = useTheme()
  const desktop = useMediaQuery(theme.breakpoints.up('md'))
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()

  const nav = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: '#1B1E21', color: '#E9E6DF' }}>
      <Box sx={{ p: 2.5, display: 'flex', justifyContent: 'center' }}>
        <Logo height={48} />
      </Box>
      <Divider sx={{ borderColor: 'rgba(201,164,92,.2)' }} />
      <Box sx={{ flex: 1, overflowY: 'auto' }}>
        {GROUPS.map((g) => {
          const items = g.items.filter((i) => can(...i.roles))
          if (!items.length) return null
          return (
            <List key={g.title} dense subheader={<ListSubheader sx={{ bgcolor: 'transparent', color: '#8E8A82', fontSize: 11, letterSpacing: '.12em', textTransform: 'uppercase', lineHeight: '32px', mt: 1 }}>{g.title}</ListSubheader>}>
              {items.map((i) => (
                <ListItemButton
                  key={i.to}
                  component={NavLink}
                  to={i.to}
                  end={i.to === ''}
                  onClick={() => setOpen(false)}
                  sx={{ mx: 1, borderRadius: 2, color: '#CFCAC0', '& .MuiListItemIcon-root': { color: '#8E8A82', minWidth: 38 }, '&.active': { bgcolor: 'rgba(201,164,92,.14)', color: '#E3C98F', '& .MuiListItemIcon-root': { color: '#C9A45C' } } }}
                >
                  <ListItemIcon>{i.icon}</ListItemIcon>
                  <ListItemText primary={i.label} slotProps={{ primary: { sx: { fontSize: 14, fontWeight: 500 } } }} />
                </ListItemButton>
              ))}
            </List>
          )
        })}
      </Box>
      <Divider sx={{ borderColor: 'rgba(201,164,92,.2)' }} />
      <Box sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
            {user?.fullName}
          </Typography>
          <Typography variant="caption" sx={{ color: '#8E8A82' }}>
            {user && roleLabel[user.role]}
          </Typography>
        </Box>
        <Tooltip title="Çıkış yap">
          <IconButton onClick={() => logout()} sx={{ color: '#CFCAC0' }} aria-label="Çıkış yap">
            <Logout />
          </IconButton>
        </Tooltip>
      </Box>
    </Box>
  )

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <Drawer variant={desktop ? 'permanent' : 'temporary'} open={desktop || open} onClose={() => setOpen(false)} sx={{ width: { md: W }, flexShrink: 0, '& .MuiDrawer-paper': { width: W, border: 0 } }}>
        {nav}
      </Drawer>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <AppBar position="sticky" color="inherit" sx={{ borderBottom: '1px solid #E7E2D8', bgcolor: 'rgba(255,255,255,.9)', backdropFilter: 'blur(8px)' }} elevation={0}>
          <Toolbar>
            {!desktop && (
              <IconButton edge="start" onClick={() => setOpen(true)} sx={{ mr: 1 }} aria-label="Menü">
                <Menu />
              </IconButton>
            )}
            <Typography variant="h6" sx={{ flex: 1, fontSize: 18 }} noWrap>
              {titleFor(pathname)}
            </Typography>
            <Tooltip title="Siteyi yeni sekmede aç">
              <IconButton href={siteUrl('/')} target="_blank" aria-label="Siteyi aç">
                <OpenInNew />
              </IconButton>
            </Tooltip>
          </Toolbar>
        </AppBar>
        <Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 1400, mx: 'auto' }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  )
}
