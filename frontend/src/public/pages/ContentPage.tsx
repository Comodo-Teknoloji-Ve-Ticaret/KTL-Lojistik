import { Box } from '@mui/material'
import { useParams } from 'react-router-dom'
import { mediaUrl } from '../../api/client'
import type { Page } from '../../api/types'
import { Markdown } from '../../shared/Markdown'
import { PageHeader } from '../components/PageHeader'
import { Section } from '../components/Section'
import { usePublic } from '../usePublic'
import { useSeo } from '../useSeo'
import AboutPage from './AboutPage'
import { Loading, NotFoundView } from './NotFoundPage'

/** Panelden yönetilen sabit sayfalar: Hakkımızda, KVKK, Çerez Politikası ve yeni eklenenler. */
export default function ContentPage({ slug: fixed }: { slug?: string }) {
  const params = useParams()
  const slug = fixed ?? params.slug
  const { data: p, error, loading } = usePublic<Page>(`/public/pages/${slug}`)
  useSeo(p ? p.seoTitle || p.title : null, p?.seoDescription || p?.subtitle)
  if (loading) return <Loading />
  if (error || !p) return <NotFoundView />
  if (slug === 'hakkimizda') return <AboutPage page={p} />
  const img = mediaUrl(p.imageId)
  return (
    <>
      <PageHeader title={p.title} subtitle={p.subtitle} crumbs={[{ label: p.title }]} imageId={p.imageId} />
      <Section tone="light" py={{ xs: 5, md: 9 }}>
        <Box sx={{ maxWidth: 860, mx: 'auto' }}>
          {img && <Box component="img" src={img} alt={p.title} sx={{ width: '100%', borderRadius: 4, mb: 4, aspectRatio: '16/9', objectFit: 'cover' }} />}
          <Markdown text={p.body} sx={{ color: '#3F434A' }} />
        </Box>
      </Section>
    </>
  )
}
