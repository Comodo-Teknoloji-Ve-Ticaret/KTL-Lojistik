import { Box, Container, Typography, type SxProps, type Theme } from '@mui/material'
import type { ReactNode } from 'react'
import { brand } from '../theme'
import { Reveal } from './Reveal'

type Tone = 'dark' | 'darker' | 'light'

export function Section({ tone = 'dark', id, children, sx, py = { xs: 8, md: 12 } }: {
  tone?: Tone
  id?: string
  children: ReactNode
  sx?: SxProps<Theme>
  py?: object
}) {
  const bg = tone === 'light' ? brand.paper : tone === 'darker' ? '#16191B' : brand.ink
  return (
    <Box
      component="section"
      id={id}
      sx={[
        { bgcolor: bg, py, position: 'relative', overflow: 'hidden' },
        tone === 'light' && { color: brand.ink, '--muted': '#5E5A52' },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <Container>{children}</Container>
    </Box>
  )
}

export function Heading({ overline, title, text, align = 'center', light, as = 'h2' }: {
  overline?: string
  title: string
  text?: string | null
  align?: 'center' | 'left'
  light?: boolean
  as?: 'h1' | 'h2'
}) {
  return (
    <Reveal>
      <Box sx={{ textAlign: align, maxWidth: align === 'center' ? 760 : 'none', mx: align === 'center' ? 'auto' : 0, mb: { xs: 5, md: 7 } }}>
        {overline && (
          <Typography variant="overline" sx={{ color: light ? brand.goldDark : brand.gold, display: 'inline-flex', alignItems: 'center', gap: 1.5 }}>
            <Box component="span" sx={{ width: 28, height: '2px', bgcolor: 'currentColor', display: 'inline-block' }} />
            {overline}
          </Typography>
        )}
        <Typography variant="h2" component={as} sx={{ fontSize: { xs: '1.9rem', md: '2.7rem' }, mt: 1, color: light ? brand.ink : brand.text }}>
          {title}
        </Typography>
        {text && (
          <Typography sx={{ mt: 2, fontSize: { md: '1.1rem' }, color: light ? '#5E5A52' : brand.muted, lineHeight: 1.7 }}>{text}</Typography>
        )}
      </Box>
    </Reveal>
  )
}
