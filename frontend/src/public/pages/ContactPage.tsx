import AccessTime from '@mui/icons-material/AccessTime'
import Email from '@mui/icons-material/Email'
import LocationOn from '@mui/icons-material/LocationOn'
import Phone from '@mui/icons-material/Phone'
import WhatsApp from '@mui/icons-material/WhatsApp'
import { Box, Grid, Link, Paper, Stack, Typography } from '@mui/material'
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
            <Stack spacing={2}>
              {items.map((x) => (
                <Paper key={x.label} elevation={0} sx={{ p: 2.5, borderRadius: 3, bgcolor: '#fff', color: brand.ink, border: '1px solid rgba(0,0,0,.06)', display: 'flex', gap: 2, alignItems: 'center' }}>
                  <Box sx={{ width: 48, height: 48, borderRadius: 2.5, display: 'grid', placeItems: 'center', background: brand.goldButton, color: brand.ink, flexShrink: 0 }}>{x.icon}</Box>
                  <Box>
                    <Typography variant="caption" sx={{ color: '#8A857B' }}>{x.label}</Typography>
                    {x.href ? (
                      <Link href={x.href} target={x.href.startsWith('http') ? '_blank' : undefined} rel="noopener" sx={{ display: 'block', fontWeight: 700, color: brand.ink }}>{x.value}</Link>
                    ) : (
                      <Typography sx={{ fontWeight: 700 }}>{x.value}</Typography>
                    )}
                  </Box>
                </Paper>
              ))}
              {site.branches.map((b) => (
                <Paper key={b.id} elevation={0} sx={{ p: 2.5, borderRadius: 3, bgcolor: '#fff', color: brand.ink, border: '1px solid rgba(0,0,0,.06)' }}>
                  <Typography sx={{ fontWeight: 800 }}>{b.name}{b.isHeadquarters ? ' (Merkez)' : ''}</Typography>
                  {b.address && <Typography sx={{ color: '#5E5A52', mt: 0.5 }}>{b.address}</Typography>}
                  {b.phone && <Link href={telHref(b.phone)} sx={{ color: brand.goldDark, fontWeight: 700 }}>{prettyPhone(b.phone)}</Link>}
                  {b.workingHours && <Typography variant="body2" sx={{ color: '#8A857B' }}>{b.workingHours}</Typography>}
                </Paper>
              ))}
            </Stack>
          </Grid>
          <Grid size={{ xs: 12, md: 7 }}>
            <Paper elevation={0} sx={{ p: { xs: 3, md: 4.5 }, borderRadius: 3, borderTop: `4px solid ${brand.gold}`, boxShadow: '0 24px 50px rgba(23,25,28,.08)' }}>
              <Typography variant="h2" sx={{ fontSize: '1.6rem', mb: 3 }}>Bize yazın</Typography>
              <QuoteForm variant="contact" />
            </Paper>
          </Grid>
        </Grid>
        {mapQuery && (
          <Box sx={{ mt: 6, borderRadius: 4, overflow: 'hidden', border: '1px solid rgba(0,0,0,.08)', height: { xs: 300, md: 420 } }}>
            <iframe title={`${site.name} konum`} src={`https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&z=15&output=embed`} width="100%" height="100%" style={{ border: 0 }} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
          </Box>
        )}
      </Section>
    </>
  )
}
