import { Box, Breadcrumbs, Container, Link, Typography } from '@mui/material'
import type { ReactNode } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { IMG, pick } from '../images'
import { brand } from '../theme'

/** İç sayfa başlığı: fotoğraflı koyu bant + kırıntı yolu + sayfanın tek h1'i. */
export function PageHeader({ title, subtitle, crumbs = [], imageId, image, children }: {
  title: string
  subtitle?: string | null
  crumbs?: { label: string; to?: string }[]
  imageId?: string | null
  image?: string
  children?: ReactNode
}) {
  const img = pick(imageId, image ?? IMG.page)
  return (
    <Box component="header" sx={{ position: 'relative', pt: { xs: 15, md: 20 }, pb: { xs: 7, md: 10 }, overflow: 'hidden', bgcolor: brand.ink, color: brand.onDark }}>
      <Box aria-hidden sx={{ position: 'absolute', inset: 0, backgroundImage: `url(${img})`, backgroundSize: 'cover', backgroundPosition: 'center' }} />
      <Box aria-hidden sx={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(23,25,28,.94) 0%, rgba(23,25,28,.82) 45%, rgba(23,25,28,.55) 100%)' }} />
      <Box aria-hidden sx={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 4, background: brand.goldButton }} />
      <Container sx={{ position: 'relative' }}>
        <Breadcrumbs sx={{ color: brand.onDarkMuted, mb: 2.5, fontSize: 15, '& .MuiBreadcrumbs-separator': { color: brand.gold } }} aria-label="Sayfa yolu">
          <Link component={RouterLink} to="/" sx={{ color: 'inherit' }}>
            Ana Sayfa
          </Link>
          {crumbs.map((c) =>
            c.to ? (
              <Link key={c.label} component={RouterLink} to={c.to} sx={{ color: 'inherit' }}>
                {c.label}
              </Link>
            ) : (
              <Typography key={c.label} sx={{ color: brand.goldLight, fontSize: 15 }}>
                {c.label}
              </Typography>
            ),
          )}
        </Breadcrumbs>
        <Typography variant="h1" sx={{ fontSize: { xs: '2.2rem', md: '3.4rem' }, maxWidth: 860 }}>
          {title}
        </Typography>
        {subtitle && <Typography sx={{ mt: 2.5, color: brand.onDarkMuted, fontSize: { md: '1.2rem' }, maxWidth: 700 }}>{subtitle}</Typography>}
        {children}
      </Container>
    </Box>
  )
}
