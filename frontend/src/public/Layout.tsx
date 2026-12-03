import AccessTime from '@mui/icons-material/AccessTime'
import Close from '@mui/icons-material/Close'
import Email from '@mui/icons-material/Email'
import ExpandMore from '@mui/icons-material/ExpandMore'
import Facebook from '@mui/icons-material/Facebook'
import Instagram from '@mui/icons-material/Instagram'
import LinkedIn from '@mui/icons-material/LinkedIn'
import LocationOn from '@mui/icons-material/LocationOn'
import Menu from '@mui/icons-material/Menu'
import Phone from '@mui/icons-material/Phone'
import RequestQuote from '@mui/icons-material/RequestQuote'
import WhatsApp from '@mui/icons-material/WhatsApp'
import X from '@mui/icons-material/X'
import YouTube from '@mui/icons-material/YouTube'
import {
  AppBar, Box, Button, Collapse, Container, Divider, Drawer, Fab, Grid, IconButton, Link, List, ListItemButton, ListItemText, Paper,
  Popper, Stack, Toolbar, Tooltip, Typography, useScrollTrigger,
} from '@mui/material'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { NavLink, Outlet, Link as RouterLink, useLocation } from 'react-router-dom'
import { mediaUrl } from '../api/client'
import { DemoBanner } from '../demo/DemoBanner'
import { prettyPhone, telHref, waHref } from '../shared/format'
import { Icon } from '../shared/icons'
import { Logo } from '../shared/Logo'
import { CookieConsent, openCookieSettings } from './components/CookieConsent'
import { useSite } from './SiteContext'
import { brand } from './theme'
import { captureAttribution } from './tracking'

export function PublicLayout() {
  const { pathname } = useLocation()
  useEffect(() => {
    captureAttribution()
  }, [])
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [pathname])
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', bgcolor: brand.ink }}>
      <a href="#icerik" className="skip-link">
        İçeriğe geç
      </a>
      <DemoBanner />
      <Header />
      <Box component="main" id="icerik" sx={{ flex: 1, pt: "var(--demo-h, 0px)" }}>
        <Outlet />
      </Box>
      <Footer />
      <FloatingActions />
      <CookieConsent />
    </Box>
  )
}

const NAV = [
  { to: '/', label: 'Ana Sayfa', end: true },
  { to: '/hizmetler', label: 'Hizmetler', mega: true },
  { to: '/hakkimizda', label: 'Kurumsal' },
  { to: '/kargo-takip', label: 'Kargo Takip' },
  { to: '/blog', label: 'Blog' },
  { to: '/iletisim', label: 'İletişim' },
]

function Header() {
  const site = useSite()
  const scrolled = useScrollTrigger({ disableHysteresis: true, threshold: 40 })
  const [open, setOpen] = useState(false)
  const [megaEl, setMegaEl] = useState<HTMLElement | null>(null)
  const closeTimer = useRef<number>(0)
  const { pathname } = useLocation()
  useEffect(() => {
    setOpen(false)
    setMegaEl(null)
  }, [pathname])
  const logo = mediaUrl(site.get('brand.logoId'))
  const phone = site.get('contact.phone')

  return (
    <>
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          bgcolor: scrolled ? 'rgba(27,30,33,.92)' : 'transparent',
          backdropFilter: scrolled ? 'saturate(160%) blur(14px)' : 'none',
          borderBottom: `1px solid ${scrolled ? brand.line : 'transparent'}`,
          transition: 'all .3s',
          top: 'var(--demo-h, 0px)',
        }}
      >
        <Box sx={{ display: { xs: 'none', md: scrolled ? 'none' : 'block' }, borderBottom: `1px solid ${brand.line}`, fontSize: 13, color: brand.muted }}>
          <Container sx={{ display: 'flex', gap: 3, py: 0.75, alignItems: 'center' }}>
            {site.get('contact.hours') && (
              <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                <AccessTime sx={{ fontSize: 16, color: brand.gold }} />
                <span>{site.get('contact.hours')}</span>
              </Stack>
            )}
            {site.get('contact.email') && (
              <Link href={`mailto:${site.get('contact.email')}`} color="inherit" sx={{ display: 'flex', gap: 0.75, alignItems: 'center' }}>
                <Email sx={{ fontSize: 16, color: brand.gold }} /> {site.get('contact.email')}
              </Link>
            )}
            <Box sx={{ flex: 1 }} />
            <Socials size="small" />
          </Container>
        </Box>
        <Container>
          <Toolbar disableGutters sx={{ minHeight: { xs: 68, md: scrolled ? 72 : 84 }, transition: 'min-height .3s', gap: 2 }}>
            <Box component={RouterLink} to="/" aria-label={`${site.name} ana sayfa`} sx={{ display: 'flex', mr: 'auto', textDecoration: 'none', color: 'inherit' }}>
              <Logo height={scrolled ? 40 : 48} src={logo} />
            </Box>
            <Stack component="nav" aria-label="Ana menü" direction="row" spacing={0.5} sx={{ display: { xs: 'none', lg: 'flex' } }}>
              {NAV.map((n) =>
                n.mega ? (
                  <Box
                    key={n.to}
                    onMouseEnter={(e) => {
                      clearTimeout(closeTimer.current)
                      setMegaEl(e.currentTarget)
                    }}
                    onMouseLeave={() => (closeTimer.current = window.setTimeout(() => setMegaEl(null), 160))}
                  >
                    <Button component={NavLink} to={n.to} color="inherit" endIcon={<ExpandMore />} sx={navSx}>
                      {n.label}
                    </Button>
                    <Popper open={!!megaEl} anchorEl={megaEl} placement="bottom-start" sx={{ zIndex: 1300 }}>
                      <Paper
                        onMouseEnter={() => clearTimeout(closeTimer.current)}
                        onMouseLeave={() => setMegaEl(null)}
                        sx={{ mt: 1, p: 2, width: 640, borderRadius: 3, border: `1px solid ${brand.line}`, bgcolor: brand.ink3, boxShadow: '0 30px 60px rgba(0,0,0,.5)' }}
                      >
                        <Grid container spacing={1}>
                          {site.services.map((s) => (
                            <Grid key={s.slug} size={6}>
                              <ListItemButton component={RouterLink} to={`/hizmetler/${s.slug}`} sx={{ borderRadius: 2, alignItems: 'flex-start', gap: 1.5 }}>
                                <Icon name={s.icon} sx={{ color: brand.gold, mt: 0.3 }} />
                                <ListItemText
                                  primary={s.title}
                                  secondary={s.summary}
                                  slotProps={{
                                    primary: { sx: { fontWeight: 700, fontSize: 14.5 } },
                                    secondary: { sx: { fontSize: 12.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' } },
                                  }}
                                />
                              </ListItemButton>
                            </Grid>
                          ))}
                        </Grid>
                      </Paper>
                    </Popper>
                  </Box>
                ) : (
                  <Button key={n.to} component={NavLink} to={n.to} end={n.end} color="inherit" sx={navSx}>
                    {n.label}
                  </Button>
                ),
              )}
            </Stack>
            {phone && (
              <Button href={telHref(phone)} color="inherit" startIcon={<Phone sx={{ color: brand.gold }} />} sx={{ display: { xs: 'none', xl: 'inline-flex' }, fontWeight: 700 }}>
                {prettyPhone(phone)}
              </Button>
            )}
            <Button component={RouterLink} to="/teklif-al" variant="contained" sx={{ display: { xs: 'none', sm: 'inline-flex' } }}>
              Teklif Al
            </Button>
            <IconButton onClick={() => setOpen(true)} sx={{ display: { lg: 'none' }, color: brand.text }} aria-label="Menüyü aç">
              <Menu />
            </IconButton>
          </Toolbar>
        </Container>
      </AppBar>
      <MobileMenu open={open} onClose={() => setOpen(false)} />
    </>
  )
}

const navSx = {
  fontWeight: 600,
  fontSize: 15,
  px: 1.6,
  color: brand.text,
  '&.active': { color: brand.goldLight },
  '&:hover': { color: brand.goldLight, bgcolor: 'transparent' },
}

function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const site = useSite()
  const [services, setServices] = useState(false)
  return (
    <Drawer anchor="right" open={open} onClose={onClose} slotProps={{ paper: { sx: { width: 'min(88vw, 380px)', bgcolor: brand.ink, borderLeft: `1px solid ${brand.line}` } } }}>
      <Stack direction="row" sx={{ p: 2, alignItems: 'center', justifyContent: 'space-between' }}>
        <Logo height={40} src={mediaUrl(site.get('brand.logoId'))} />
        <IconButton onClick={onClose} aria-label="Menüyü kapat">
          <Close />
        </IconButton>
      </Stack>
      <Divider />
      <List component="nav" aria-label="Mobil menü" sx={{ px: 1 }}>
        {NAV.map((n) =>
          n.mega ? (
            <Box key={n.to}>
              <ListItemButton onClick={() => setServices((s) => !s)} sx={{ borderRadius: 2 }}>
                <ListItemText primary={n.label} slotProps={{ primary: { sx: { fontWeight: 700 } } }} />
                <ExpandMore sx={{ transform: services ? 'rotate(180deg)' : 'none', transition: '.2s' }} />
              </ListItemButton>
              <Collapse in={services}>
                <List disablePadding>
                  <ListItemButton component={RouterLink} to="/hizmetler" onClick={onClose} sx={{ pl: 4, borderRadius: 2 }}>
                    <ListItemText primary="Tüm hizmetler" />
                  </ListItemButton>
                  {site.services.map((s) => (
                    <ListItemButton key={s.slug} component={RouterLink} to={`/hizmetler/${s.slug}`} onClick={onClose} sx={{ pl: 4, borderRadius: 2, gap: 1.5 }}>
                      <Icon name={s.icon} sx={{ color: brand.gold, fontSize: 20 }} />
                      <ListItemText primary={s.title} />
                    </ListItemButton>
                  ))}
                </List>
              </Collapse>
            </Box>
          ) : (
            <ListItemButton key={n.to} component={NavLink} to={n.to} end={n.end} onClick={onClose} sx={{ borderRadius: 2, '&.active': { color: brand.goldLight } }}>
              <ListItemText primary={n.label} slotProps={{ primary: { sx: { fontWeight: 700 } } }} />
            </ListItemButton>
          ),
        )}
        <ListItemButton component={RouterLink} to="/sss" onClick={onClose} sx={{ borderRadius: 2 }}>
          <ListItemText primary="Sıkça Sorulan Sorular" slotProps={{ primary: { sx: { fontWeight: 700 } } }} />
        </ListItemButton>
      </List>
      <Box sx={{ p: 2, mt: 'auto' }}>
        <Button component={RouterLink} to="/teklif-al" onClick={onClose} variant="contained" fullWidth size="large">
          Ücretsiz Teklif Al
        </Button>
        <Box sx={{ mt: 2, display: 'flex', justifyContent: 'center' }}>
          <Socials />
        </Box>
      </Box>
    </Drawer>
  )
}

function Socials({ size }: { size?: 'small' }) {
  const { get } = useSite()
  const items: [string, ReactNode, string][] = [
    ['social.instagram', <Instagram fontSize="inherit" />, 'Instagram'],
    ['social.linkedin', <LinkedIn fontSize="inherit" />, 'LinkedIn'],
    ['social.facebook', <Facebook fontSize="inherit" />, 'Facebook'],
    ['social.x', <X fontSize="inherit" />, 'X'],
    ['social.youtube', <YouTube fontSize="inherit" />, 'YouTube'],
  ]
  const list = items.filter(([k]) => get(k))
  if (!list.length) return null
  return (
    <Stack direction="row" spacing={0.5}>
      {list.map(([k, icon, label]) => (
        <IconButton key={k} href={get(k)} target="_blank" rel="noopener noreferrer me" aria-label={label} size="small" sx={{ color: brand.muted, fontSize: size ? 18 : 22, '&:hover': { color: brand.gold } }}>
          {icon}
        </IconButton>
      ))}
    </Stack>
  )
}

function Footer() {
  const site = useSite()
  const g = site.get
  const year = new Date().getFullYear()
  const hq = site.branches[0]
  return (
    <Box component="footer" sx={{ bgcolor: '#141618', borderTop: `1px solid ${brand.line}`, pt: { xs: 8, md: 10 }, pb: { xs: 12, md: 4 } }}>
      <Container>
        <Grid container spacing={5}>
          <Grid size={{ xs: 12, md: 4 }}>
            <Logo height={56} src={mediaUrl(g('brand.logoId'))} />
            <Typography sx={{ mt: 3, color: brand.muted, lineHeight: 1.8, maxWidth: 360 }}>{g('company.description')}</Typography>
            <Box sx={{ mt: 2 }}>
              <Socials />
            </Box>
          </Grid>
          <Grid size={{ xs: 6, md: 3 }}>
            <FooterTitle>Hizmetlerimiz</FooterTitle>
            <Stack spacing={1.2}>
              {site.services.map((s) => (
                <FooterLink key={s.slug} to={`/hizmetler/${s.slug}`}>
                  {s.title}
                </FooterLink>
              ))}
            </Stack>
          </Grid>
          <Grid size={{ xs: 6, md: 2 }}>
            <FooterTitle>Kurumsal</FooterTitle>
            <Stack spacing={1.2}>
              {site.pages.filter((p) => p.showInFooter).map((p) => (
                <FooterLink key={p.slug} to={`/${p.slug}`}>
                  {p.title}
                </FooterLink>
              ))}
              <FooterLink to="/blog">Blog</FooterLink>
              <FooterLink to="/sss">SSS</FooterLink>
              <FooterLink to="/kargo-takip">Kargo Takip</FooterLink>
            </Stack>
          </Grid>
          <Grid size={{ xs: 12, md: 3 }}>
            <FooterTitle>İletişim</FooterTitle>
            <Stack component="address" spacing={1.6} sx={{ fontStyle: 'normal', color: brand.muted }}>
              {(g('contact.address') || hq?.address) && (
                <Stack direction="row" spacing={1.2}>
                  <LocationOn sx={{ color: brand.gold, fontSize: 20, mt: 0.3 }} />
                  <span>{g('contact.address') || hq?.address}</span>
                </Stack>
              )}
              {g('contact.phone') && (
                <Link href={telHref(g('contact.phone'))} color="inherit" sx={{ display: 'flex', gap: 1.2 }}>
                  <Phone sx={{ color: brand.gold, fontSize: 20 }} /> {prettyPhone(g('contact.phone'))}
                </Link>
              )}
              {g('contact.email') && (
                <Link href={`mailto:${g('contact.email')}`} color="inherit" sx={{ display: 'flex', gap: 1.2 }}>
                  <Email sx={{ color: brand.gold, fontSize: 20 }} /> {g('contact.email')}
                </Link>
              )}
              {g('contact.hours') && (
                <Stack direction="row" spacing={1.2}>
                  <AccessTime sx={{ color: brand.gold, fontSize: 20 }} />
                  <span>{g('contact.hours')}</span>
                </Stack>
              )}
              <Button component={RouterLink} to="/teklif-al" variant="contained" sx={{ alignSelf: 'flex-start', mt: 1 }}>
                Teklif Al
              </Button>
            </Stack>
          </Grid>
        </Grid>
        <Divider sx={{ my: 5 }} />
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ justifyContent: 'space-between', color: brand.muted, fontSize: 14 }}>
          <span>
            © {year} {g('company.legalName', site.name)}. Tüm hakları saklıdır.
          </span>
          <Stack direction="row" spacing={2}>
            <Link component="button" color="inherit" onClick={openCookieSettings} sx={{ fontSize: 14 }}>
              Çerez tercihleri
            </Link>
          </Stack>
        </Stack>
      </Container>
    </Box>
  )
}

const FooterTitle = ({ children }: { children: ReactNode }) => (
  <Typography component="h2" sx={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 16, mb: 2.5, color: brand.text }}>
    {children}
  </Typography>
)
const FooterLink = ({ to, children }: { to: string; children: ReactNode }) => (
  <Link component={RouterLink} to={to} sx={{ color: brand.muted, fontSize: 15, '&:hover': { color: brand.goldLight } }}>
    {children}
  </Link>
)

/** Mobilde alt sabit çubuk (Ara / WhatsApp / Teklif), masaüstünde WhatsApp düğmesi: dönüşüm için her an bir tık uzakta. */
function FloatingActions() {
  const { get } = useSite()
  const phone = get('contact.phone')
  const wa = get('contact.whatsapp')
  const waLink = waHref(wa, get('contact.whatsappMessage'))
  return (
    <>
      {waLink && (
        <Tooltip title="WhatsApp'tan yazın" placement="left">
          <Fab
            href={waLink}
            target="_blank"
            rel="noopener"
            aria-label="WhatsApp ile iletişime geçin"
            sx={{ display: { xs: 'none', md: 'flex' }, position: 'fixed', right: 24, bottom: 24, bgcolor: '#25D366', color: '#fff', '&:hover': { bgcolor: '#1EBE5A' }, zIndex: 1200 }}
          >
            <WhatsApp />
          </Fab>
        </Tooltip>
      )}
      <Paper
        elevation={0}
        sx={{
          display: { xs: 'flex', md: 'none' },
          position: 'fixed',
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 1200,
          bgcolor: 'rgba(20,22,24,.96)',
          backdropFilter: 'blur(10px)',
          borderTop: `1px solid ${brand.line}`,
          pb: 'env(safe-area-inset-bottom)',
          borderRadius: 0,
        }}
      >
        {phone && (
          <Button href={telHref(phone)} sx={barBtn} startIcon={<Phone />}>
            Ara
          </Button>
        )}
        {waLink && (
          <Button href={waLink} target="_blank" rel="noopener" sx={{ ...barBtn, color: '#25D366' }} startIcon={<WhatsApp />}>
            WhatsApp
          </Button>
        )}
        <Button component={RouterLink} to="/teklif-al" sx={{ ...barBtn, background: brand.goldButton, color: brand.ink, borderRadius: 0 }} startIcon={<RequestQuote />}>
          Teklif Al
        </Button>
      </Paper>
    </>
  )
}

const barBtn = { flex: 1, py: 1.6, borderRadius: 0, color: brand.text, fontWeight: 700, minHeight: 56 }
