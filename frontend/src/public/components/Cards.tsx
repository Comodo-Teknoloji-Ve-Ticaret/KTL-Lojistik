import ArrowOutward from '@mui/icons-material/ArrowOutward'
import { Box, Card, CardActionArea, Stack, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
import { mediaUrl } from '../../api/client'
import type { NavService, PostSummary } from '../../api/types'
import { fmtDate } from '../../shared/format'
import { Icon } from '../../shared/icons'
import { IMG, serviceImage } from '../images'
import { brand } from '../theme'

/** Fotoğraflı hizmet kartı: görsel + numara + simge + başlık + özet. */
export function ServiceCard({ s, index = 0, dark }: { s: Pick<NavService, 'slug' | 'title' | 'summary' | 'icon' | 'imageId'>; index?: number; dark?: boolean }) {
  return (
    <Card
      elevation={0}
      sx={{
        height: '100%',
        borderRadius: 3,
        bgcolor: dark ? brand.ink2 : brand.paper,
        color: dark ? brand.onDark : brand.heading,
        border: `1px solid ${dark ? brand.lineDark : brand.line}`,
        transition: 'transform .25s ease, box-shadow .25s ease',
        '&:hover': { transform: 'translateY(-4px)', boxShadow: '0 24px 48px rgba(23,25,28,.12)' },
        '&:hover img': { transform: 'scale(1.05)' },
        '&:hover .go': { bgcolor: brand.gold, color: brand.ink },
      }}
    >
      <CardActionArea component={RouterLink} to={`/hizmetler/${s.slug}`} sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}>
        <Box sx={{ position: 'relative' }}>
        <Box sx={{ position: 'relative', overflow: 'hidden', aspectRatio: '16/10', borderRadius: '12px 12px 0 0' }}>
          <Box component="img" src={serviceImage(s, index)} alt={s.title} loading="lazy" sx={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform .6s ease', display: 'block' }} />
          <Box sx={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, transparent 50%, rgba(23,25,28,.55))' }} />
          <Typography sx={{ position: 'absolute', left: 20, bottom: 14, fontFamily: 'Lexend', fontWeight: 600, fontSize: 14, color: '#fff', letterSpacing: '.1em' }}>
            {String(index + 1).padStart(2, '0')}
          </Typography>
        </Box>
          <Box sx={{ position: 'absolute', right: 18, bottom: -22, width: 52, height: 52, borderRadius: 2.5, display: 'grid', placeItems: 'center', bgcolor: brand.ink, color: brand.gold, boxShadow: '0 8px 20px rgba(0,0,0,.25)' }}>
            <Icon name={s.icon} />
          </Box>
        </Box>
        <Box sx={{ p: 3.5, pt: 4, flex: 1, display: 'flex', flexDirection: 'column' }}>
          <Typography variant="h3" sx={{ fontSize: '1.25rem' }}>
            {s.title}
          </Typography>
          <Typography sx={{ mt: 1.25, color: dark ? brand.onDarkMuted : brand.body, flex: 1, fontSize: '1rem' }}>{s.summary}</Typography>
          <Stack direction="row" spacing={1.2} sx={{ mt: 3, alignItems: 'center' }}>
            <Box className="go" sx={{ width: 36, height: 36, borderRadius: '50%', display: 'grid', placeItems: 'center', border: `1.5px solid ${brand.gold}`, color: dark ? brand.goldLight : brand.goldDeep, transition: 'all .25s' }}>
              <ArrowOutward fontSize="small" />
            </Box>
            <Typography sx={{ fontFamily: 'Lexend', fontWeight: 500, fontSize: 15, color: dark ? brand.goldLight : brand.goldDeep }}>Hizmeti incele</Typography>
          </Stack>
        </Box>
      </CardActionArea>
    </Card>
  )
}

export function PostCard({ p, index = 0 }: { p: PostSummary; index?: number }) {
  const img = mediaUrl(p.coverId) ?? IMG.blogs[index % IMG.blogs.length]
  return (
    <Card elevation={0} sx={{ height: '100%', borderRadius: 3, bgcolor: brand.paper, border: `1px solid ${brand.line}`, transition: 'box-shadow .25s', '&:hover': { boxShadow: '0 20px 40px rgba(23,25,28,.1)' }, '&:hover h3': { color: brand.goldDeep } }}>
      <CardActionArea component={RouterLink} to={`/blog/${p.slug}`} sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}>
        <Box component="img" src={img} alt={p.title} loading="lazy" sx={{ width: '100%', aspectRatio: '16/9', objectFit: 'cover', display: 'block' }} />
        <Box sx={{ p: 3, flex: 1 }}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', color: brand.muted, fontSize: 14 }}>
            <Typography component="span" sx={{ color: brand.goldDeep, fontFamily: 'Lexend', fontWeight: 500, fontSize: 13, textTransform: 'uppercase', letterSpacing: '.08em' }}>
              {p.tags?.split(',')[0]?.trim() || 'Rehber'}
            </Typography>
            <span>·</span>
            <time dateTime={p.publishedAt}>{fmtDate(p.publishedAt)}</time>
          </Stack>
          <Typography variant="h3" sx={{ fontSize: '1.2rem', mt: 1.5, transition: 'color .2s' }}>
            {p.title}
          </Typography>
          <Typography sx={{ mt: 1.25, color: brand.body, fontSize: '1rem' }}>{p.excerpt}</Typography>
        </Box>
      </CardActionArea>
    </Card>
  )
}

export function IconBadge({ name, dark, size = 52 }: { name?: string | null; dark?: boolean; size?: number }) {
  return (
    <Box sx={{ width: size, height: size, borderRadius: 2.5, display: 'grid', placeItems: 'center', bgcolor: dark ? 'rgba(201,164,92,.12)' : brand.goldSoft, color: dark ? brand.gold : brand.goldDeep, flexShrink: 0 }}>
      <Icon name={name} />
    </Box>
  )
}
