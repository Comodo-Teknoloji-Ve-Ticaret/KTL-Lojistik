import CheckCircle from '@mui/icons-material/CheckCircle'
import Phone from '@mui/icons-material/Phone'
import { Box, Button, Grid, Paper, Stack, Typography } from '@mui/material'
import { useParams } from 'react-router-dom'
import type { ServicePageData } from '../../api/types'
import { prettyPhone, telHref } from '../../shared/format'
import { Markdown } from '../../shared/Markdown'
import { ServiceCard } from '../components/Cards'
import { FaqList } from '../components/FaqList'
import { PageHeader } from '../components/PageHeader'
import { QuoteForm } from '../components/QuoteForm'
import { Heading, Section } from '../components/Section'
import { serviceImage } from '../images'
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
  const img = serviceImage(s)
  const highlights = (s.highlights ?? '').split('\n').map((h) => h.trim()).filter(Boolean)
  const phone = site.get('contact.phone')

  return (
    <>
      <PageHeader title={s.title} subtitle={s.summary} crumbs={[{ label: 'Hizmetler', to: '/hizmetler' }, { label: s.title }]} image={serviceImage(s)} />
      <Section tone="light" py={{ xs: 6, md: 10 }}>
        <Grid container spacing={{ xs: 5, md: 7 }}>
          <Grid size={{ xs: 12, md: 7.5 }}>
            <Box component="img" src={img} alt={s.title} sx={{ width: '100%', borderRadius: 3, mb: 4, aspectRatio: '16/9', objectFit: 'cover', display: 'block' }} />
            {highlights.length > 0 && (
              <Grid container spacing={1.5} sx={{ mb: 4 }}>
                {highlights.map((h) => (
                  <Grid key={h} size={{ xs: 12, sm: 6 }}>
                    <Stack direction="row" spacing={1.2} sx={{ p: 1.8, borderRadius: 2.5, bgcolor: '#fff', border: `1px solid ${brand.line}`, alignItems: 'center', height: '100%' }}>
                      <CheckCircle sx={{ color: brand.goldDark }} />
                      <Typography sx={{ fontFamily: 'Lexend', fontWeight: 500, fontSize: 15.5 }}>{h}</Typography>
                    </Stack>
                  </Grid>
                ))}
              </Grid>
            )}
            <Markdown text={s.body} sx={{ color: brand.body }} />
          </Grid>
          <Grid size={{ xs: 12, md: 4.5 }}>
            <Paper elevation={0} sx={{ position: { md: 'sticky' }, top: 100, p: { xs: 3, md: 4 }, borderRadius: 3, borderTop: `4px solid ${brand.gold}`, boxShadow: '0 24px 50px rgba(23,25,28,.1)' }}>
              <Typography variant="h3" sx={{ fontSize: '1.35rem' }}>
                {s.title} için teklif alın
              </Typography>
              <Typography sx={{ color: brand.muted, mt: 0.5, mb: 3, fontSize: 15 }}>{site.get('quote.responseTime', 'Hızlı dönüş')}</Typography>
              <QuoteForm variant="compact" defaults={{ serviceName: s.title }} />
              {phone && (
                <Button href={telHref(phone)} fullWidth startIcon={<Phone />} sx={{ mt: 2, color: brand.goldDeep }}>
                  Hemen arayın: {prettyPhone(phone)}
                </Button>
              )}
            </Paper>
          </Grid>
        </Grid>
      </Section>
      {data.faqs.length > 0 && (
        <Section tone="white" py={{ xs: 6, md: 10 }}>
          <Heading overline="SSS" title={`${s.title} hakkında sık sorulanlar`} align="center" />
          <Box sx={{ maxWidth: 860, mx: 'auto' }}>
            <FaqList faqs={data.faqs} />
          </Box>
        </Section>
      )}
      {data.related.length > 0 && (
        <Section tone="dark" py={{ xs: 6, md: 10 }}>
          <Heading overline="Diğer hizmetler" title="Bunlar da ilginizi çekebilir" dark />
          <Grid container spacing={3}>
            {data.related.map((r, i) => (
              <Grid key={r.slug} size={{ xs: 12, md: 4 }}>
                <ServiceCard s={r} index={i + 1} dark />
              </Grid>
            ))}
          </Grid>
        </Section>
      )}
    </>
  )
}
