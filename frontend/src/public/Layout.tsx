import AccessTime from '@mui/icons-material/AccessTime'
import ArrowForward from '@mui/icons-material/ArrowForward'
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
import { Logo } from '../shared/Logo'
import { IconBadge } from './components/Cards'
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
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', bgcolor: brand.bg }}>
      <a href="#icerik" className="skip-link">
        İçeriğe geç
      </a>
      <DemoBanner />
      <Header />
      <Box component="main" id="icerik" sx={{ flex: 1, pt: 'var(--demo-h, 0px)' }}>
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
  const scrolled = useScrollTrigger({ disableHysteresis: true, threshold: 30 })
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
          top: 'var(--demo-h, 0px)',
          bgcolor: scrolled ? 'rgba(23,25,28,.97)' : 'transparent',
          backdropFilter: scrolled ? 'blur(12px)' : 'none',
          boxShadow: scrolled ? '0 8px 30px rgba(0,0,0,.18)' : 'none',
          borderBottom: `1px solid ${scrolled ? 'transparent' : 'rgba(255,255,255,.1)'}`,
          transition: 'background-color .3s, box-shadow .3s',
          color: brand.onDark,
        }}
      >
        <Box sx={{ display: { xs: 'none', md: scrolled ? 'none' : 'block' }, borderBottom: '1px solid rgba(255,255,255,.1)', fontSize: 14, color: brand.onDarkMuted }}>
          <Container sx={{ display: 'flex', gap: 3.5, py: 1, alignItems: 'center' }}>
            {site.get('contact.hours') && <TopItem icon={<AccessTime />}>{site.get('contact.hours')}</TopItem>}
            {site.get('contact.email') && (
              <TopItem icon={<Email />} href={`mailto:${site.get('contact.email')}`}>
                {site.get('contact.email')}
              </TopItem>
            )}
            {phone && (
              <TopItem icon={<Phone />} href={telHref(phone)}>
                {prettyPhone(phone)}
              </TopItem>
            )}
            <Box sx={{ flex: 1 }} />
            <Socials size="small" />
          </Container>
        </Box>
        <Container>
          <Toolbar disableGutters sx={{ minHeight: { xs: 70, md: scrolled ? 72 : 86 }, transition: 'min-height .3s', gap: 1.5 }}>
            <Box component={RouterLink} to="/" aria-label={`${site.name} ana sayfa`} sx={{ display: 'flex', mr: 'auto', textDecoration: 'none', color: 'inherit' }}>
              <Logo height={scrolled ? 42 : 50} src={logo} />
            </Box>
            <Stack component="nav" aria-label="Ana menü" direction="row" spacing={0.25} sx={{ display: { xs: 'none', lg: 'flex' } }}>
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
                    <Button component={NavLink} to={n.to} color="inherit" endIcon={<ExpandMore />} sx={navSx} aria-haspopup="true" aria-expanded={!!megaEl}>
                      {n.label}
                    </Button>
                    <Popper open={!!megaEl} anchorEl={megaEl} placement="bottom-start" sx={{ zIndex: 1300 }}>
                      <Paper
                        onMouseEnter={() => clearTimeout(closeTimer.current)}
                        onMouseLeave={() => setMegaEl(null)}
                        sx={{ mt: 1.5, p: 1.5, width: 680, borderRadius: 3, boxShadow: '0 30px 60px rgba(23,25,28,.22)', borderTop: `3px solid ${brand.gold}` }}
                      >
                        <Grid container spacing={0.5}>
                          {site.services.map((s) => (
                            <Grid key={s.slug} size={6}>
                              <ListItemButton component={RouterLink} to={`/hizmetler/${s.slug}`} sx={{ borderRadius: 2, alignItems: 'flex-start', gap: 1.75, py: 1.5, '&:hover': { bgcolor: brand.goldSoft } }}>
                                <IconBadge name={s.icon} size={42} />
                                <ListItemText
                                  primary={s.title}
                                  secondary={s.summary}
                                  slotProps={{
                                    primary: { sx: { fontFamily: 'Lexend', fontWeight: 500, fontSize: 15, color: brand.heading } },
                                    secondary: { sx: { fontSize: 13.5, color: brand.muted, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' } },
                                  }}
                                />
                              </ListItemButton>
                            </Grid>
                          ))}
                        </Grid>
                        <Divider sx={{ my: 1 }} />
                        <Stack direction="row" sx={{ px: 1.5, py: 0.5, justifyContent: 'space-between', alignItems: 'center' }}>
                          <Typography variant="body2" sx={{ color: brand.muted }}>
                            Yükünüze uygun çözümü birlikte belirleyelim.
                          </Typography>
                          <Button component={RouterLink} to="/teklif-al" size="small" endIcon={<ArrowForward />} sx={{ color: brand.goldDeep }}>
                            Teklif al
                          </Button>
                        </Stack>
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
            <Button component={RouterLink} to="/teklif-al" variant="contained" sx={{ display: { xs: 'none', sm: 'inline-flex' }, ml: 1.5 }} endIcon={<ArrowForward />}>
              Teklif Al
            </Button>
            <IconButton onClick={() => setOpen(true)} sx={{ display: { lg: 'none' }, color: 'inherit', width: 48, height: 48 }} aria-label="Menüyü aç">
              <Menu />
            </IconButton>
          </Toolbar>
        </Container>
      </AppBar>
      <MobileMenu open={open} onClose={() => setOpen(false)} />
    </>
  )
}

function TopItem({ icon, href, children }: { icon: ReactNode; href?: string; children: ReactNode }) {
  const inner = (
    <Stack direction="row" spacing={0.9} sx={{ alignItems: 'center', '& svg': { fontSize: 17, color: brand.gold } }}>
      {icon}
      <span>{children}</span>
    </Stack>
  )
  return href ? (
    <Link href={href} sx={{ color: 'inherit', '&:hover': { color: '#fff' } }} underline="none">
      {inner}
    </Link>
  ) : (
    inner
  )
}

const navSx = {
  fontFamily: 'Lexend',
  fontWeight: 400,
  fontSize: 15.5,
  px: 1.75,
  color: 'rgba(255,255,255,.88)',
  position: 'relative',
  '&::after': { content: '""', position: 'absolute', left: 14, right: 14, bottom: 6, height: 2, bgcolor: brand.gold, transform: 'scaleX(0)', transition: 'transform .25s' },
  '&.active, &:hover': { color: '#fff', bgcolor: 'transparent' },
  '&.active::after, &:hover::after': { transform: 'scaleX(1)' },
}

function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const site = useSite()
  const [services, setServices] = useState(false)
  const phone = site.get('contact.phone')
  const item = { borderRadius: 2, color: brand.onDark, '&.active': { color: brand.goldLight } }
  return (
    <Drawer anchor="right" open={open} onClose={onClose} slotProps={{ paper: { sx: { width: 'min(90vw, 380px)', bgcolor: brand.ink, color: brand.onDark, display: 'flex' } } }}>
      <Stack direction="row" sx={{ p: 2, alignItems: 'center', justifyContent: 'space-between' }}>
        <Logo height={42} src={mediaUrl(site.get('brand.logoId'))} />
        <IconButton onClick={onClose} aria-label="Menüyü kapat" sx={{ color: brand.onDark, width: 48, height: 48 }}>
          <Close />
        </IconButton>
      </Stack>
      <Divider sx={{ borderColor: brand.lineDark }} />
      <List component="nav" aria-label="Mobil menü" sx={{ px: 1, flex: 1, overflowY: 'auto' }}>
        {NAV.map((n) =>
          n.mega ? (
            <Box key={n.to}>
              <ListItemButton onClick={() => setServices((s) => !s)} sx={item} aria-expanded={services}>
                <ListItemText primary={n.label} slotProps={{ primary: { sx: { fontFamily: 'Lexend', fontSize: 17 } } }} />
                <ExpandMore sx={{ transform: services ? 'rotate(180deg)' : 'none', transition: '.2s' }} />
              </ListItemButton>
              <Collapse in={services}>
                <List disablePadding>
                  {[{ slug: '', title: 'Tüm hizmetler' }, ...site.services].map((s) => (
                    <ListItemButton key={s.slug} component={RouterLink} to={s.slug ? `/hizmetler/${s.slug}` : '/hizmetler'} onClick={onClose} sx={{ ...item, pl: 4, color: brand.onDarkMuted }}>
                      <ListItemText primary={s.title} />
                    </ListItemButton>
                  ))}
                </List>
              </Collapse>
            </Box>
          ) : (
            <ListItemButton key={n.to} component={NavLink} to={n.to} end={n.end} onClick={onClose} sx={item}>
              <ListItemText primary={n.label} slotProps={{ primary: { sx: { fontFamily: 'Lexend', fontSize: 17 } } }} />
            </ListItemButton>
          ),
        )}
        <ListItemButton component={RouterLink} to="/sss" onClick={onClose} sx={item}>
          <ListItemText primary="Sıkça Sorulan Sorular" slotProps={{ primary: { sx: { fontFamily: 'Lexend', fontSize: 17 } } }} />
        </ListItemButton>
      </List>
      <Stack spacing={1.25} sx={{ p: 2 }}>
        <Button component={RouterLink} to="/teklif-al" onClick={onClose} variant="contained" fullWidth size="large">
          Ücretsiz Teklif Al
        </Button>
        {phone && (
          <Button href={telHref(phone)} variant="outlined" fullWidth startIcon={<Phone />} sx={{ color: '#fff', borderColor: 'rgba(255,255,255,.3)' }}>
            {prettyPhone(phone)}
          </Button>
        )}
      </Stack>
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
    <Stack direction="row" spacing={size ? 0 : 1}>
      {list.map(([k, icon, label]) => (
        <IconButton
          key={k}
          href={get(k)}
          target="_blank"
          rel="noopener noreferrer me"
          aria-label={label}
          size="small"
          sx={size ? { color: brand.onDarkMuted, fontSize: 18, '&:hover': { color: brand.gold } } : { color: brand.onDark, fontSize: 20, width: 42, height: 42, border: `1px solid ${brand.lineDark}`, '&:hover': { color: brand.ink, bgcolor: brand.gold, borderColor: brand.gold } }}
        >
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
  const address = g('contact.address') || hq?.address
  return (
    <Box component="footer" sx={{ bgcolor: brand.ink, color: brand.onDarkMuted, pb: { xs: 12, md: 4 } }}>
      <Box sx={{ borderBottom: `1px solid ${brand.lineDark}` }}>
        <Container sx={{ py: { xs: 5, md: 6 } }}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} sx={{ alignItems: { md: 'center' }, justifyContent: 'space-between' }}>
            <Box>
              <Typography sx={{ fontFamily: 'Lexend', fontWeight: 600, fontSize: { xs: '1.4rem', md: '1.75rem' }, color: brand.onDark }}>Yükünüz için hemen fiyat alın.</Typography>
              <Typography sx={{ mt: 0.5 }}>{g('quote.responseTime', 'Ücretsiz ve bağlayıcı değildir.')}</Typography>
            </Box>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <Button component={RouterLink} to="/teklif-al" variant="contained" size="large" endIcon={<ArrowForward />}>
                Teklif Al
              </Button>
              {g('contact.whatsapp') && (
                <Button href={waHref(g('contact.whatsapp'), g('contact.whatsappMessage'))!} target="_blank" rel="noopener" variant="outlined" size="large" startIcon={<WhatsApp />} sx={{ color: '#fff', borderColor: 'rgba(255,255,255,.3)' }}>
                  WhatsApp
                </Button>
              )}
            </Stack>
          </Stack>
        </Container>
      </Box>
      <Container sx={{ pt: { xs: 7, md: 9 } }}>
        <Grid container spacing={5}>
          <Grid size={{ xs: 12, md: 4 }}>
            <Logo height={60} src={mediaUrl(g('brand.logoId'))} />
            <Typography sx={{ mt: 3, maxWidth: 360, fontSize: '1rem' }}>{g('company.description')}</Typography>
            <Box sx={{ mt: 3 }}>
              <Socials />
            </Box>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <FooterTitle>Hizmetlerimiz</FooterTitle>
            <Stack spacing={1.4}>
              {site.services.map((s) => (
                <FooterLink key={s.slug} to={`/hizmetler/${s.slug}`}>
                  {s.title}
                </FooterLink>
              ))}
            </Stack>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 2 }}>
            <FooterTitle>Kurumsal</FooterTitle>
            <Stack spacing={1.4}>
              {site.pages.filter((p) => p.showInFooter).map((p) => (
                <FooterLink key={p.slug} to={`/${p.slug}`}>
                  {p.title}
                </FooterLink>
              ))}
              <FooterLink to="/blog">Blog</FooterLink>
              <FooterLink to="/sss">Sıkça Sorulanlar</FooterLink>
              <FooterLink to="/kargo-takip">Kargo Takip</FooterLink>
            </Stack>
          </Grid>
          <Grid size={{ xs: 12, md: 3 }}>
            <FooterTitle>İletişim</FooterTitle>
            <Stack component="address" spacing={1.75} sx={{ fontStyle: 'normal', '& svg': { color: brand.gold, fontSize: 20, mt: '3px', flexShrink: 0 } }}>
              {address && (
                <Stack direction="row" spacing={1.5}>
                  <LocationOn />
                  <span>{address}</span>
                </Stack>
              )}
              {g('contact.phone') && (
                <Link href={telHref(g('contact.phone'))} underline="none" sx={{ color: brand.onDark, display: 'flex', gap: 1.5, fontFamily: 'Lexend', fontSize: 17, '&:hover': { color: brand.goldLight } }}>
                  <Phone /> {prettyPhone(g('contact.phone'))}
                </Link>
              )}
              {g('contact.email') && (
                <Link href={`mailto:${g('contact.email')}`} underline="none" sx={{ color: 'inherit', display: 'flex', gap: 1.5, '&:hover': { color: brand.goldLight } }}>
                  <Email /> {g('contact.email')}
                </Link>
              )}
              {g('contact.hours') && (
                <Stack direction="row" spacing={1.5}>
                  <AccessTime />
                  <span>{g('contact.hours')}</span>
                </Stack>
              )}
            </Stack>
          </Grid>
        </Grid>
        <Divider sx={{ my: 5, borderColor: brand.lineDark }} />
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ justifyContent: 'space-between', fontSize: 14 }}>
          <span>
            © {year} {g('company.legalName', site.name)}. Tüm hakları saklıdır.
          </span>
          <Link component="button" onClick={openCookieSettings} sx={{ fontSize: 14, color: 'inherit' }}>
            Çerez tercihleri
          </Link>
        </Stack>
      </Container>
    </Box>
  )
}

const FooterTitle = ({ children }: { children: ReactNode }) => (
  <Typography component="h2" sx={{ fontFamily: 'Lexend', fontWeight: 500, fontSize: 16, mb: 2.5, color: brand.onDark, display: 'flex', alignItems: 'center', gap: 1.25, '&::before': { content: '""', width: 16, height: 2, bgcolor: brand.gold } }}>
    {children}
  </Typography>
)
const FooterLink = ({ to, children }: { to: string; children: ReactNode }) => (
  <Link component={RouterLink} to={to} underline="none" sx={{ color: brand.onDarkMuted, fontSize: 15.5, transition: 'color .2s', '&:hover': { color: brand.goldLight } }}>
    {children}
  </Link>
)

/** Mobilde alt sabit çubuk (Ara / WhatsApp / Teklif), masaüstünde WhatsApp düğmesi. */
function FloatingActions() {
  const { get } = useSite()
  const phone = get('contact.phone')
  const waLink = waHref(get('contact.whatsapp'), get('contact.whatsappMessage'))
  return (
    <>
      {waLink && (
        <Tooltip title="WhatsApp'tan yazın" placement="left">
          <Fab href={waLink} target="_blank" rel="noopener" aria-label="WhatsApp ile iletişime geçin" sx={{ display: { xs: 'none', md: 'flex' }, position: 'fixed', right: 24, bottom: 24, bgcolor: '#25D366', color: '#fff', '&:hover': { bgcolor: '#1EBE5A' }, zIndex: 1200 }}>
            <WhatsApp />
          </Fab>
        </Tooltip>
      )}
      <Paper
        elevation={0}
        sx={{ display: { xs: 'flex', md: 'none' }, position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 1200, bgcolor: brand.ink, borderTop: `1px solid ${brand.lineDark}`, pb: 'env(safe-area-inset-bottom)', borderRadius: 0 }}
      >
        {phone && (
          <Button href={telHref(phone)} sx={barBtn} startIcon={<Phone />}>
            Ara
          </Button>
        )}
        {waLink && (
          <Button href={waLink} target="_blank" rel="noopener" sx={{ ...barBtn, color: '#4ADE80' }} startIcon={<WhatsApp />}>
            WhatsApp
          </Button>
        )}
        <Button component={RouterLink} to="/teklif-al" sx={{ ...barBtn, background: brand.goldButton, color: brand.ink }} startIcon={<RequestQuote />}>
          Teklif Al
        </Button>
      </Paper>
    </>
  )
}

const barBtn = { flex: 1, py: 1.6, borderRadius: 0, color: brand.onDark, minHeight: 58 }
