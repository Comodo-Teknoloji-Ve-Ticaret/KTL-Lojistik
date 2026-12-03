import AccessTime from '@mui/icons-material/AccessTime'
import Email from '@mui/icons-material/Email'
import LocationOn from '@mui/icons-material/LocationOn'
import Phone from '@mui/icons-material/Phone'
import WhatsApp from '@mui/icons-material/WhatsApp'
import ArrowForward from '@mui/icons-material/ArrowForward'
import { Box, Button, Grid, Link, Paper, Stack, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
import type { ReactNode } from 'react'
import { prettyPhone, telHref, waHref } from '../../shared/format'
import { PageHeader } from '../components/PageHeader'
import { QuoteForm } from '../components/QuoteForm'
import { Section } from '../components/Section'
import { useSite } from '../SiteContext'
import { brand } from '../theme'
import { useSeo } from '../useSeo'
import { IMG } from '../images'

export default function ContactPage() {
  const site = useSite()
  const g = site.get
  useSeo('İletişim', `${site.name} iletişim bilgileri, adres ve çalışma saatleri.`)
  const lat = g('geo.latitude')
  const lng = g('geo.longitude')
  const mapQuery = lat && lng ? `${lat},${lng}` : g('contact.address') ? `${g('contact.address')} ${g('contact.city')}` : ''
  const items: { icon: ReactNode; label: string; value: string; href?: string }[] = [
    { icon: <Phone />, label: 'Telefon', value: prettyPhone(g('contact.phone')), href: telHref(g('contact.phone')) },
    { icon: <WhatsApp />, label: 'WhatsApp', value: prettyPhone(g('contact.whatsapp')), href: waHref(g('contact.whatsapp'), g('contact.whatsappMessage')) },
    { icon: <Email />, label: 'E-posta', value: g('contact.email'), href: g('contact.email') ? `mailto:${g('contact.email')}` : undefined },
    { icon: <LocationOn />, label: 'Adres', value: g('contact.address'), href: g('contact.mapUrl') || undefined },
    { icon: <AccessTime />, label: 'Çalışma saatleri', value: g('contact.hours') },
  ].filter((x) => x.value)

  return (
    <>
      <PageHeader title="İletişim" subtitle="Teklif, sevkiyat ve iş birliği için bize ulaşın. Ekibimiz en kısa sürede dönüş yapar." crumbs={[{ label: 'İletişim' }]} image={IMG.contact} />
      <Section tone="light" py={{ xs: 5, md: 9 }}>
        <Grid container spacing={{ xs: 4, md: 6 }}>
          <Grid size={{ xs: 12, md: 5 }}>
            <Paper elevation={0} sx={{ position: 'relative', overflow: 'hidden', borderRadius: 3, bgcolor: brand.ink, color: brand.onDark, p: { xs: 3, md: 4 } }}>
              <Box aria-hidden sx={{ position: 'absolute', inset: 0, backgroundImage: `url(${IMG.cta})`, backgroundSize: 'cover', backgroundPosition: 'center', opacity: 0.18 }} />
              <Box sx={{ position: 'relative' }}>
                <Typography variant="overline" sx={{ color: brand.goldLight }}>Hızlı iletişim</Typography>
                <Typography variant="h2" sx={{ fontSize: '1.6rem', mt: 1 }}>Size nasıl yardımcı olabiliriz?</Typography>
                <Typography sx={{ color: brand.onDarkMuted, mt: 1.5, fontSize: '1rem' }}>Teklif, sevkiyat durumu veya iş birliği için ekibimize doğrudan ulaşın.</Typography>
                <Stack spacing={1.5} sx={{ mt: 3 }}>
                  {items.map((x) => (
                    <Stack key={x.label} direction="row" spacing={2} sx={{ alignItems: 'center', p: 1.75, borderRadius: 2, bgcolor: 'rgba(255,255,255,.05)', border: `1px solid ${brand.lineDark}` }}>
                      <Box sx={{ width: 44, height: 44, borderRadius: 2, display: 'grid', placeItems: 'center', background: brand.goldButton, color: brand.ink, flexShrink: 0 }}>{x.icon}</Box>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="caption" sx={{ color: brand.onDarkMuted }}>{x.label}</Typography>
                        {x.href ? (
                          <Link href={x.href} target={x.href.startsWith('http') ? '_blank' : undefined} rel="noopener" underline="hover" sx={{ display: 'block', fontFamily: 'Lexend', fontWeight: 500, color: '#fff', wordBreak: 'break-word' }}>{x.value}</Link>
                        ) : (
                          <Typography sx={{ fontFamily: 'Lexend', fontWeight: 500, color: '#fff' }}>{x.value}</Typography>
                        )}
                      </Box>
                    </Stack>
                  ))}
                </Stack>
                <Button component={RouterLink} to="/teklif-al" variant="contained" fullWidth size="large" sx={{ mt: 3 }} endIcon={<ArrowForward />}>
                  Fiyat teklifi alın
                </Button>
              </Box>
            </Paper>
            {site.branches.map((b) => (
              <Paper key={b.id} elevation={0} sx={{ mt: 2, p: 2.5, borderRadius: 3, border: `1px solid ${brand.line}` }}>
                <Typography sx={{ fontFamily: 'Lexend', fontWeight: 600 }}>{b.name}{b.isHeadquarters ? ' (Merkez)' : ''}</Typography>
                {b.address && <Typography sx={{ color: brand.body, mt: 0.5, fontSize: '1rem' }}>{b.address}</Typography>}
                {b.phone && <Link href={telHref(b.phone)} sx={{ fontWeight: 600 }}>{prettyPhone(b.phone)}</Link>}
                {b.workingHours && <Typography variant="body2" sx={{ color: brand.muted }}>{b.workingHours}</Typography>}
              </Paper>
            ))}
          </Grid>
          <Grid size={{ xs: 12, md: 7 }}>
            <Paper elevation={0} sx={{ p: { xs: 3, md: 4.5 }, borderRadius: 3, borderTop: `4px solid ${brand.gold}`, boxShadow: '0 24px 50px rgba(23,25,28,.08)' }}>
              <Typography variant="h2" sx={{ fontSize: '1.6rem', mb: 3 }}>Bize yazın</Typography>
              <QuoteForm variant="contact" />
            </Paper>
          </Grid>
        </Grid>
        {mapQuery && (
          <Box sx={{ mt: 6, borderRadius: 3, overflow: 'hidden', border: `1px solid ${brand.line}`, height: { xs: 300, md: 420 } }}>
            <iframe title={`${site.name} konum`} src={`https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&z=15&output=embed`} width="100%" height="100%" style={{ border: 0 }} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
          </Box>
        )}
      </Section>
    </>
  )
}
