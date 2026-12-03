import { Box, Breadcrumbs, Container, Link, Typography } from '@mui/material'
import type { ReactNode } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { mediaUrl } from '../../api/client'
import { brand } from '../theme'
import { RoadBackdrop } from './RoadBackdrop'

/** İç sayfa başlığı: kırıntı yolu + başlık (sayfanın tek h1'i). */
export function PageHeader({ title, subtitle, crumbs = [], imageId, children }: {
  title: string
  subtitle?: string | null
  crumbs?: { label: string; to?: string }[]
  imageId?: string | null
  children?: ReactNode
}) {
  const img = mediaUrl(imageId)
  return (
    <Box component="header" sx={{ position: 'relative', pt: { xs: 14, md: 18 }, pb: { xs: 6, md: 9 }, overflow: 'hidden' }}>
      {img ? (
        <Box aria-hidden sx={{ position: 'absolute', inset: 0, backgroundImage: `linear-gradient(90deg, rgba(27,30,33,.94) 0%, rgba(27,30,33,.72) 100%), url(${img})`, backgroundSize: 'cover', backgroundPosition: 'center' }} />
      ) : (
        <RoadBackdrop intensity={0.8} />
      )}
      <Container sx={{ position: 'relative' }}>
        <Breadcrumbs sx={{ color: brand.muted, mb: 2, fontSize: 14 }} aria-label="Sayfa yolu">
          <Link component={RouterLink} to="/" color="inherit">
            Ana Sayfa
          </Link>
          {crumbs.map((c) =>
            c.to ? (
              <Link key={c.label} component={RouterLink} to={c.to} color="inherit">
                {c.label}
              </Link>
            ) : (
              <Typography key={c.label} sx={{ color: brand.goldLight, fontSize: 14 }}>
                {c.label}
              </Typography>
            ),
          )}
        </Breadcrumbs>
        <Typography variant="h1" sx={{ fontSize: { xs: '2.1rem', md: '3.2rem' }, maxWidth: 900 }}>
          {title}
        </Typography>
        {subtitle && <Typography sx={{ mt: 2, color: brand.muted, fontSize: { md: '1.15rem' }, maxWidth: 760, lineHeight: 1.7 }}>{subtitle}</Typography>}
        {children}
      </Container>
    </Box>
  )
}
