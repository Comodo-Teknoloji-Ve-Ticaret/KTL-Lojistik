import CheckCircle from '@mui/icons-material/CheckCircle'
import Phone from '@mui/icons-material/Phone'
import { Box, Button, Grid, Paper, Stack, Typography } from '@mui/material'
import { useParams } from 'react-router-dom'
import { mediaUrl } from '../../api/client'
import type { ServicePageData } from '../../api/types'
import { prettyPhone, telHref } from '../../shared/format'
import { Markdown } from '../../shared/Markdown'
import { ServiceCard } from '../components/Cards'
import { FaqList } from '../components/FaqList'
import { PageHeader } from '../components/PageHeader'
import { QuoteForm } from '../components/QuoteForm'
import { Heading, Section } from '../components/Section'
import { useSite } from '../SiteContext'
import { brand } from '../theme'
import { usePublic } from '../usePublic'
import { useSeo } from '../useSeo'
import { Loading, NotFoundView } from './NotFoundPage'

export default function ServicePage() {
  const { slug } = useParams()
  const site = useSite()
  const { data, error, loading } = usePublic<ServicePageData>(`/public/services/${slug}`)
  const s = data?.service
  useSeo(s ? s.seoTitle || s.title : null, s?.seoDescription || s?.summary)
  if (loading) return <Loading />
  if (error || !s) return <NotFoundView />
  const img = mediaUrl(s.imageId)
  const highlights = (s.highlights ?? '').split('\n').map((h) => h.trim()).filter(Boolean)
  const phone = site.get('contact.phone')

  return (
    <>
      <PageHeader title={s.title} subtitle={s.summary} crumbs={[{ label: 'Hizmetler', to: '/hizmetler' }, { label: s.title }]} imageId={s.imageId} />
      <Section tone="light" py={{ xs: 6, md: 10 }}>
        <Grid container spacing={{ xs: 5, md: 7 }}>
          <Grid size={{ xs: 12, md: 7.5 }}>
            {img && <Box component="img" src={img} alt={s.title} sx={{ width: '100%', borderRadius: 4, mb: 4, aspectRatio: '16/9', objectFit: 'cover' }} />}
            {highlights.length > 0 && (
              <Grid container spacing={1.5} sx={{ mb: 4 }}>
                {highlights.map((h) => (
                  <Grid key={h} size={{ xs: 12, sm: 6 }}>
                    <Stack direction="row" spacing={1.2} sx={{ p: 1.8, borderRadius: 3, bgcolor: '#fff', border: '1px solid rgba(0,0,0,.06)', alignItems: 'center', height: '100%' }}>
                      <CheckCircle sx={{ color: brand.goldDark }} />
                      <Typography sx={{ fontWeight: 600 }}>{h}</Typography>
                    </Stack>
                  </Grid>
                ))}
              </Grid>
            )}
            <Markdown text={s.body} sx={{ color: '#3F3B35' }} />
          </Grid>
          <Grid size={{ xs: 12, md: 4.5 }}>
            <Paper elevation={0} sx={{ position: { md: 'sticky' }, top: 100, p: { xs: 3, md: 4 }, borderRadius: 4, bgcolor: brand.ink, color: brand.text, border: `1px solid ${brand.line}` }}>
              <Typography variant="h3" sx={{ fontSize: '1.35rem' }}>
                {s.title} için teklif alın
              </Typography>
              <Typography sx={{ color: brand.muted, mt: 1, mb: 3, fontSize: 15 }}>{site.get('quote.responseTime', 'Hızlı dönüş')}</Typography>
              <QuoteForm variant="compact" defaults={{ serviceName: s.title }} />
              {phone && (
                <Button href={telHref(phone)} fullWidth startIcon={<Phone />} sx={{ mt: 2, color: brand.goldLight }}>
                  Hemen arayın: {prettyPhone(phone)}
                </Button>
              )}
            </Paper>
          </Grid>
        </Grid>
      </Section>
      {data.faqs.length > 0 && (
        <Section py={{ xs: 6, md: 10 }}>
          <Heading overline="SSS" title={`${s.title} hakkında sık sorulanlar`} />
          <Box sx={{ maxWidth: 860, mx: 'auto' }}>
            <FaqList faqs={data.faqs} />
          </Box>
        </Section>
      )}
      {data.related.length > 0 && (
        <Section tone="darker" py={{ xs: 6, md: 10 }}>
          <Heading overline="Diğer hizmetler" title="Bunlar da ilginizi çekebilir" />
          <Grid container spacing={3}>
            {data.related.map((r) => (
              <Grid key={r.slug} size={{ xs: 12, md: 4 }}>
                <ServiceCard s={r} />
              </Grid>
            ))}
          </Grid>
        </Section>
      )}
    </>
  )
}
