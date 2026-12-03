import ArrowForward from '@mui/icons-material/ArrowForward'
import { Box, Button, CircularProgress, Stack, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { Section } from '../components/Section'
import { brand } from '../theme'
import { useSeo } from '../useSeo'

export function NotFoundView() {
  useSeo('Sayfa bulunamadı')
  return (
    <>
      <PageHeader title="Bu rota haritada yok" subtitle="Aradığınız sayfa taşınmış veya kaldırılmış olabilir." crumbs={[{ label: '404' }]} />
      <Section tone="light" py={{ xs: 7, md: 10 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ justifyContent: 'center' }}>
          <Button component={RouterLink} to="/" variant="contained" color="secondary" size="large">Ana sayfaya dön</Button>
          <Button component={RouterLink} to="/hizmetler" size="large" sx={{ color: brand.goldDeep }} endIcon={<ArrowForward />}>Hizmetlerimiz</Button>
          <Button component={RouterLink} to="/teklif-al" variant="contained" size="large">Teklif al</Button>
        </Stack>
        <Typography sx={{ textAlign: 'center', mt: 3, color: brand.muted }}>Hata kodu: 404</Typography>
      </Section>
    </>
  )
}

export function Loading() {
  return (
    <Box sx={{ minHeight: '70vh', display: 'grid', placeItems: 'center' }} aria-busy="true">
      <CircularProgress sx={{ color: brand.goldDeep }} />
    </Box>
  )
}

export default NotFoundView
