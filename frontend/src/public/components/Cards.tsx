import ArrowForward from '@mui/icons-material/ArrowForward'
import { Box, Card, CardActionArea, Stack, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
import { mediaUrl } from '../../api/client'
import type { NavService, PostSummary } from '../../api/types'
import { fmtDate } from '../../shared/format'
import { Icon } from '../../shared/icons'
import { brand } from '../theme'

export function ServiceCard({ s, light }: { s: Pick<NavService, 'slug' | 'title' | 'summary' | 'icon' | 'imageId'>; light?: boolean }) {
  const img = mediaUrl(s.imageId)
  return (
    <Card
      elevation={0}
      sx={{
        height: '100%',
        borderRadius: 4,
        bgcolor: light ? '#fff' : brand.ink3,
        color: light ? brand.ink : brand.text,
        border: `1px solid ${light ? 'rgba(0,0,0,.06)' : brand.line}`,
        transition: 'transform .3s, box-shadow .3s, border-color .3s',
        '&:hover': { transform: 'translateY(-6px)', boxShadow: light ? '0 24px 50px rgba(27,30,33,.12)' : '0 24px 50px rgba(0,0,0,.4)', borderColor: brand.gold },
        '&:hover .arrow': { transform: 'translateX(4px)', color: brand.gold },
      }}
    >
      <CardActionArea component={RouterLink} to={`/hizmetler/${s.slug}`} sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}>
        {img && <Box component="img" src={img} alt={s.title} loading="lazy" sx={{ width: '100%', aspectRatio: '16/9', objectFit: 'cover' }} />}
        <Box sx={{ p: 3.5, flex: 1, display: 'flex', flexDirection: 'column' }}>
          {!img && (
            <Box sx={{ width: 56, height: 56, borderRadius: 3, display: 'grid', placeItems: 'center', mb: 2.5, background: brand.goldButton, color: brand.ink }}>
              <Icon name={s.icon} />
            </Box>
          )}
          <Typography variant="h3" sx={{ fontSize: '1.25rem' }}>
            {s.title}
          </Typography>
          <Typography sx={{ mt: 1.5, color: light ? '#5E5A52' : brand.muted, lineHeight: 1.7, flex: 1 }}>{s.summary}</Typography>
          <Stack direction="row" spacing={1} className="arrow" sx={{ mt: 2.5, alignItems: 'center', fontWeight: 700, color: light ? brand.goldDark : brand.goldLight, transition: 'all .3s' }}>
            <span>Detaylı bilgi</span>
            <ArrowForward fontSize="small" />
          </Stack>
        </Box>
      </CardActionArea>
    </Card>
  )
}

export function PostCard({ p, light }: { p: PostSummary; light?: boolean }) {
  const img = mediaUrl(p.coverId)
  return (
    <Card elevation={0} sx={{ height: '100%', borderRadius: 4, bgcolor: light ? '#fff' : brand.ink3, color: light ? brand.ink : brand.text, border: `1px solid ${light ? 'rgba(0,0,0,.06)' : brand.line}`, '&:hover h3': { color: brand.gold } }}>
      <CardActionArea component={RouterLink} to={`/blog/${p.slug}`} sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}>
        {img ? (
          <Box component="img" src={img} alt={p.title} loading="lazy" sx={{ width: '100%', aspectRatio: '16/9', objectFit: 'cover' }} />
        ) : (
          <Box sx={{ aspectRatio: '16/6', background: `linear-gradient(135deg, ${brand.ink3}, ${brand.ink})`, borderBottom: `2px solid ${brand.gold}`, display: 'grid', placeItems: 'center' }}>
            <Typography variant="overline" sx={{ color: brand.gold }}>
              {p.tags?.split(',')[0]?.trim() || 'Rehber'}
            </Typography>
          </Box>
        )}
        <Box sx={{ p: 3, flex: 1 }}>
          <Typography variant="caption" sx={{ color: light ? '#8A857B' : brand.muted }}>
            {fmtDate(p.publishedAt)}
          </Typography>
          <Typography variant="h3" sx={{ fontSize: '1.15rem', mt: 1, transition: 'color .2s' }}>
            {p.title}
          </Typography>
          <Typography sx={{ mt: 1.5, color: light ? '#5E5A52' : brand.muted, lineHeight: 1.7, fontSize: '.95rem' }}>{p.excerpt}</Typography>
        </Box>
      </CardActionArea>
    </Card>
  )
}
