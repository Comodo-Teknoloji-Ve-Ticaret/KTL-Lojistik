import { Box, Container, Stack, Typography, type SxProps, type Theme } from '@mui/material'
import type { ReactNode } from 'react'
import { brand } from '../theme'
import { Reveal } from './Reveal'

export type Tone = 'light' | 'white' | 'dark'

const BG: Record<Tone, string> = { light: brand.bg, white: brand.paper, dark: brand.ink }

export function Section({ tone = 'light', id, children, sx, py = { xs: 9, md: 14 } }: {
  tone?: Tone
  id?: string
  children: ReactNode
  sx?: SxProps<Theme>
  py?: object
}) {
  return (
    <Box
      component="section"
      id={id}
      sx={[{ bgcolor: BG[tone], color: tone === 'dark' ? brand.onDark : brand.heading, py, position: 'relative', overflow: 'hidden' }, ...(Array.isArray(sx) ? sx : [sx])]}
    >
      <Container>{children}</Container>
    </Box>
  )
}

export function Eyebrow({ children, dark }: { children: ReactNode; dark?: boolean }) {
  return (
    <Stack direction="row" spacing={1.2} sx={{ alignItems: 'center', color: dark ? brand.goldLight : brand.goldDeep }}>
      <Box sx={{ width: 8, height: 8, bgcolor: brand.gold, transform: 'rotate(45deg)' }} />
      <Typography variant="overline" sx={{ lineHeight: 1 }}>
        {children}
      </Typography>
    </Stack>
  )
}

/** Bölüm başlığı. split: başlık solda, açıklama sağda (kurumsal editoryal düzen). */
export function Heading({ overline, title, text, align = 'left', dark, split, as = 'h2', action }: {
  overline?: string
  title: string
  text?: string | null
  align?: 'center' | 'left'
  dark?: boolean
  split?: boolean
  as?: 'h1' | 'h2'
  action?: ReactNode
}) {
  const titleEl = (
    <Typography variant="h2" component={as} sx={{ fontSize: { xs: '1.85rem', md: '2.6rem' }, mt: overline ? 2 : 0, color: dark ? brand.onDark : brand.heading, maxWidth: 720, mx: align === 'center' ? 'auto' : 0 }}>
      {title}
    </Typography>
  )
  const textEl = text && (
    <Typography sx={{ color: dark ? brand.onDarkMuted : brand.body, fontSize: { md: '1.125rem' }, maxWidth: 620, mx: align === 'center' ? 'auto' : 0 }}>{text}</Typography>
  )
  return (
    <Reveal fill={false}>
      {split ? (
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={{ xs: 2, md: 8 }} sx={{ mb: { xs: 5, md: 8 }, alignItems: { md: 'flex-end' }, justifyContent: 'space-between' }}>
          <Box sx={{ flex: 1.1 }}>
            {overline && <Eyebrow dark={dark}>{overline}</Eyebrow>}
            {titleEl}
          </Box>
          <Box sx={{ flex: 1 }}>
            {textEl}
            {action && <Box sx={{ mt: 2.5 }}>{action}</Box>}
          </Box>
        </Stack>
      ) : (
        <Box sx={{ textAlign: align, mb: { xs: 5, md: 7 } }}>
          {overline && (
            <Box sx={{ display: 'flex', justifyContent: align === 'center' ? 'center' : 'flex-start' }}>
              <Eyebrow dark={dark}>{overline}</Eyebrow>
            </Box>
          )}
          {titleEl}
          {textEl && <Box sx={{ mt: 2 }}>{textEl}</Box>}
          {action && <Box sx={{ mt: 3 }}>{action}</Box>}
        </Box>
      )}
    </Reveal>
  )
}
