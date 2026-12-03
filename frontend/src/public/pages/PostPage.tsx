import { Box, Chip, Grid, Stack, Typography } from '@mui/material'
import { useParams } from 'react-router-dom'
import { mediaUrl } from '../../api/client'
import type { PostPageData } from '../../api/types'
import { fmtDate } from '../../shared/format'
import { Markdown } from '../../shared/Markdown'
import { PostCard } from '../components/Cards'
import { CtaBand } from '../components/CtaBand'
import { PageHeader } from '../components/PageHeader'
import { Heading, Section } from '../components/Section'
import { usePublic } from '../usePublic'
import { useSeo } from '../useSeo'
import { Loading, NotFoundView } from './NotFoundPage'

export default function PostPage() {
  const { slug } = useParams()
  const { data, error, loading } = usePublic<PostPageData>(`/public/posts/${slug}`)
  const p = data?.post
  useSeo(p ? p.seoTitle || p.title : null, p?.seoDescription || p?.excerpt)
  if (loading) return <Loading />
  if (error || !p) return <NotFoundView />
  const img = mediaUrl(p.coverId)
  return (
    <>
      <PageHeader title={p.title} crumbs={[{ label: 'Blog', to: '/blog' }, { label: p.title }]}>
        <Stack direction="row" spacing={1} sx={{ mt: 3, flexWrap: 'wrap', alignItems: 'center' }} useFlexGap>
          <Typography sx={{ color: 'text.secondary', mr: 1 }}>
            <time dateTime={p.publishedAt}>{fmtDate(p.publishedAt)}</time>
            {p.author ? ` · ${p.author}` : ''}
          </Typography>
          {p.tags?.split(',').map((t) => t.trim()).filter(Boolean).map((t) => <Chip key={t} label={t} size="small" variant="outlined" />)}
        </Stack>
      </PageHeader>
      <Section tone="light" py={{ xs: 5, md: 9 }}>
        <Box component="article" sx={{ maxWidth: 800, mx: 'auto' }}>
          {img && <Box component="img" src={img} alt={p.title} sx={{ width: '100%', borderRadius: 4, mb: 4, aspectRatio: '16/9', objectFit: 'cover' }} />}
          {p.excerpt && <Typography sx={{ fontSize: '1.2rem', lineHeight: 1.8, color: '#3F3B35', mb: 3, fontWeight: 500 }}>{p.excerpt}</Typography>}
          <Markdown text={p.body} sx={{ color: '#3F3B35' }} />
        </Box>
      </Section>
      {data.related.length > 0 && (
        <Section tone="darker" py={{ xs: 6, md: 10 }}>
          <Heading title="Diğer yazılar" />
          <Grid container spacing={3}>
            {data.related.map((r) => <Grid key={r.id} size={{ xs: 12, md: 4 }}><PostCard p={r} /></Grid>)}
          </Grid>
        </Section>
      )}
      <CtaBand />
    </>
  )
}
