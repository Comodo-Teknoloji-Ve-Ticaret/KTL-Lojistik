import { Button, Grid, Stack } from '@mui/material'
import { Link as RouterLink, useSearchParams } from 'react-router-dom'
import type { Paged, PostSummary } from '../../api/types'
import { PostCard } from '../components/Cards'
import { PageHeader } from '../components/PageHeader'
import { Reveal } from '../components/Reveal'
import { Section } from '../components/Section'
import { usePublic } from '../usePublic'
import { useSeo } from '../useSeo'
import { IMG } from '../images'
import { Loading } from './NotFoundPage'

export default function BlogPage() {
  const [q] = useSearchParams()
  const page = Math.max(1, Number(q.get('sayfa')) || 1)
  const { data, loading } = usePublic<Paged<PostSummary>>(`/public/posts?page=${page}`)
  useSeo(page > 1 ? `Blog – Sayfa ${page}` : 'Blog: Lojistik Rehberi ve İpuçları', 'Taşımacılık, depolama ve dış ticaret lojistiği üzerine rehberler, ipuçları ve güncel bilgiler.')
  return (
    <>
      <PageHeader title="Blog" subtitle="Taşımacılık, depolama ve dış ticaret lojistiği üzerine rehberler ve ipuçları." crumbs={[{ label: 'Blog' }]} image={IMG.blog} />
      <Section tone="light">
        {loading ? <Loading /> : (
          <Grid container spacing={3}>
            {data?.items.map((p, i) => (
              <Grid key={p.id} size={{ xs: 12, sm: 6, md: 4 }}>
                <Reveal delay={(i % 3) * 90}><PostCard p={p} index={i} /></Reveal>
              </Grid>
            ))}
          </Grid>
        )}
        {data && (
          <Stack direction="row" spacing={2} sx={{ justifyContent: 'center', mt: 6 }}>
            {page > 1 && <Button component={RouterLink} to={page === 2 ? '/blog' : `/blog?sayfa=${page - 1}`} variant="outlined" sx={{ color: '#1B1E21' }}>Daha yeni yazılar</Button>}
            {page * data.pageSize < data.total && <Button component={RouterLink} to={`/blog?sayfa=${page + 1}`} variant="outlined" sx={{ color: '#1B1E21' }}>Daha eski yazılar</Button>}
          </Stack>
        )}
      </Section>
    </>
  )
}
