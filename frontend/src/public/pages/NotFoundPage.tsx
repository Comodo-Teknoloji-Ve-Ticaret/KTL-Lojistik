import { Box, Button, CircularProgress, Container, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
import { RoadBackdrop } from '../components/RoadBackdrop'
import { brand } from '../theme'
import { useSeo } from '../useSeo'

export function NotFoundView() {
  useSeo('Sayfa bulunamadı')
  return (
    <Box sx={{ position: 'relative', minHeight: '80vh', display: 'grid', placeItems: 'center', textAlign: 'center' }}>
      <RoadBackdrop intensity={0.6} />
      <Container sx={{ position: 'relative' }}>
        <Typography sx={{ fontFamily: 'Montserrat', fontWeight: 800, fontSize: { xs: '5rem', md: '8rem' }, background: brand.goldGradient, WebkitBackgroundClip: 'text', color: 'transparent', lineHeight: 1 }}>404</Typography>
        <Typography variant="h1" sx={{ fontSize: '2rem', mt: 2 }}>Bu rota haritada yok</Typography>
        <Typography sx={{ color: brand.muted, mt: 2 }}>Aradığınız sayfa taşınmış veya kaldırılmış olabilir.</Typography>
        <Button component={RouterLink} to="/" variant="contained" sx={{ mt: 4 }}>Ana sayfaya dön</Button>
      </Container>
    </Box>
  )
}

export function Loading() {
  return (
    <Box sx={{ minHeight: '70vh', display: 'grid', placeItems: 'center' }} aria-busy="true">
      <CircularProgress />
    </Box>
  )
}

export default NotFoundView
