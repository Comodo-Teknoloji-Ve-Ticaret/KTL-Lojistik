import AccessTime from '@mui/icons-material/AccessTime'
import Phone from '@mui/icons-material/Phone'
import Shield from '@mui/icons-material/Shield'
import Verified from '@mui/icons-material/Verified'
import WhatsApp from '@mui/icons-material/WhatsApp'
import { Box, Button, Grid, Paper, Stack, Typography } from '@mui/material'
import { useSearchParams } from 'react-router-dom'
import { prettyPhone, telHref, waHref } from '../../shared/format'
import { PageHeader } from '../components/PageHeader'
import { QuoteForm } from '../components/QuoteForm'
import { Section } from '../components/Section'
import { IMG } from '../images'
import { useSite } from '../SiteContext'
import { brand } from '../theme'
import { useSeo } from '../useSeo'

export default function QuotePage() {
  const site = useSite()
  const [q] = useSearchParams()
  const title = site.get('quote.title', 'Ücretsiz Teklif Alın')
  useSeo(title, site.get('quote.text'))
  const phone = site.get('contact.phone')
  const wa = site.get('contact.whatsapp')
  const service = q.get('hizmet') ?? ''
  return (
    <>
      <PageHeader title={title} subtitle={site.get('quote.text')} crumbs={[{ label: 'Teklif Al' }]} image={IMG.quote} />
      <Section tone="light" py={{ xs: 5, md: 9 }}>
        <Grid container spacing={{ xs: 4, md: 6 }}>
          <Grid size={{ xs: 12, md: 8 }}>
            <Paper elevation={0} sx={{ p: { xs: 3, md: 5 }, borderRadius: 3, borderTop: `4px solid ${brand.gold}`, boxShadow: '0 24px 50px rgba(23,25,28,.08)' }}>
              <QuoteForm
                variant="full"
                defaults={{
                  serviceName: site.services.some((s) => s.title === service) ? service : '',
                  origin: q.get('nereden') ?? '',
                  destination: q.get('nereye') ?? '',
                }}
              />
            </Paper>
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <Stack spacing={2}>
              {[
                { icon: <AccessTime />, t: 'Hızlı dönüş', d: site.get('quote.responseTime', 'Kısa sürede dönüş') },
                { icon: <Verified />, t: 'Ücretsiz ve bağlayıcı değil', d: 'Teklifi inceleyin, karar sizin.' },
                { icon: <Shield />, t: 'Bilgileriniz güvende', d: 'Verileriniz yalnızca teklif için kullanılır.' },
              ].map((x) => (
                <Stack key={x.t} direction="row" spacing={2} sx={{ p: 2.5, borderRadius: 3, bgcolor: '#fff', border: `1px solid ${brand.line}` }}>
                  <Box sx={{ color: brand.goldDark }}>{x.icon}</Box>
                  <Box>
                    <Typography sx={{ fontWeight: 700 }}>{x.t}</Typography>
                    <Typography variant="body2" sx={{ color: '#5E5A52' }}>{x.d}</Typography>
                  </Box>
                </Stack>
              ))}
              {(phone || wa) && (
                <Paper elevation={0} sx={{ p: 3, borderRadius: 3, bgcolor: brand.ink, color: brand.onDark }}>
                  <Typography sx={{ fontWeight: 700, mb: 2 }}>Form doldurmak istemiyor musunuz?</Typography>
                  <Stack spacing={1.2}>
                    {phone && <Button href={telHref(phone)} variant="contained" startIcon={<Phone />}>{prettyPhone(phone)}</Button>}
                    {wa && (
                      <Button href={waHref(wa, site.get('contact.whatsappMessage'))!} target="_blank" rel="noopener" variant="outlined" startIcon={<WhatsApp />} sx={{ color: '#25D366', borderColor: '#25D366' }}>
                        WhatsApp'tan yazın
                      </Button>
                    )}
                  </Stack>
                </Paper>
              )}
            </Stack>
          </Grid>
        </Grid>
      </Section>
    </>
  )
}
