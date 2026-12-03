import ArrowForward from '@mui/icons-material/ArrowForward'
import Phone from '@mui/icons-material/Phone'
import { Box, Button, Container, Grid, Stack, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
import { prettyPhone, telHref } from '../../shared/format'
import { IMG, pick } from '../images'
import { useSite } from '../SiteContext'
import { brand } from '../theme'
import { Eyebrow } from './Section'

/** Fotoğraflı tam genişlik teklif çağrısı. */
export function CtaBand() {
  const { get } = useSite()
  const img = pick(get('home.ctaImageId'), IMG.cta)
  const phone = get('contact.phone')
  return (
    <Box component="section" sx={{ position: 'relative', overflow: 'hidden', bgcolor: brand.ink, color: brand.onDark, py: { xs: 9, md: 13 } }}>
      <Box aria-hidden sx={{ position: 'absolute', inset: 0, backgroundImage: `url(${img})`, backgroundSize: 'cover', backgroundPosition: 'center' }} />
      <Box aria-hidden sx={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(23,25,28,.96) 0%, rgba(23,25,28,.85) 50%, rgba(23,25,28,.45) 100%)' }} />
      <Container sx={{ position: 'relative' }}>
        <Grid container spacing={5} sx={{ alignItems: 'center' }}>
          <Grid size={{ xs: 12, md: 7 }}>
            <Eyebrow dark>Ücretsiz teklif</Eyebrow>
            <Typography variant="h2" sx={{ fontSize: { xs: '1.9rem', md: '2.8rem' }, mt: 2 }}>
              {get('home.ctaTitle', 'Yükünüz için fiyatı hemen öğrenin')}
            </Typography>
            <Typography sx={{ mt: 2.5, color: brand.onDarkMuted, fontSize: { md: '1.15rem' }, maxWidth: 580 }}>{get('home.ctaText')}</Typography>
          </Grid>
          <Grid size={{ xs: 12, md: 5 }}>
            <Stack spacing={1.5} sx={{ maxWidth: 380, ml: { md: 'auto' } }}>
              <Button component={RouterLink} to="/teklif-al" variant="contained" size="large" endIcon={<ArrowForward />}>
                Teklif formunu doldurun
              </Button>
              {phone && (
                <Button href={telHref(phone)} variant="outlined" size="large" startIcon={<Phone />} sx={{ borderColor: 'rgba(255,255,255,.35)', color: '#fff', '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,.06)' } }}>
                  {prettyPhone(phone)}
                </Button>
              )}
              <Typography variant="body2" sx={{ color: brand.onDarkMuted, textAlign: 'center' }}>
                {get('quote.responseTime', 'Hızlı dönüş')}
              </Typography>
            </Stack>
          </Grid>
        </Grid>
      </Container>
    </Box>
  )
}
