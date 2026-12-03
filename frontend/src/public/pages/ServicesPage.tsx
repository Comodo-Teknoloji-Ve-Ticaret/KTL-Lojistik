import CheckCircle from '@mui/icons-material/CheckCircle'
import { Grid, Paper, Stack, Typography } from '@mui/material'
import type { Service } from '../../api/types'
import { ServiceCard } from '../components/Cards'
import { CtaBand } from '../components/CtaBand'
import { PageHeader } from '../components/PageHeader'
import { QuoteForm } from '../components/QuoteForm'
import { Reveal } from '../components/Reveal'
import { Eyebrow, Section } from '../components/Section'
import { useSite } from '../SiteContext'
import { brand } from '../theme'
import { usePublic } from '../usePublic'
import { useSeo } from '../useSeo'

export default function ServicesPage() {
  const site = useSite()
  const { data } = usePublic<Service[]>('/public/services')
  useSeo('Hizmetlerimiz', `${site.name} hizmetleri: ${site.services.map((s) => s.title).join(', ')}.`)
  return (
    <>
      <PageHeader title="Hizmetlerimiz" subtitle={site.get('home.servicesText')} crumbs={[{ label: 'Hizmetler' }]} />
      <Section tone="light">
        <Grid container spacing={3}>
          {(data ?? site.services).map((s, i) => (
            <Grid key={s.slug} size={{ xs: 12, sm: 6, md: 4 }}>
              <Reveal delay={(i % 3) * 80}>
                <ServiceCard s={s} index={i} />
              </Reveal>
            </Grid>
          ))}
        </Grid>
      </Section>

      <Section tone="white">
        <Grid container spacing={{ xs: 5, md: 10 }} sx={{ alignItems: 'center' }}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Eyebrow>Doğru çözüm</Eyebrow>
            <Typography variant="h2" sx={{ fontSize: { xs: '1.85rem', md: '2.5rem' }, mt: 2 }}>
              Hangi hizmetin size uygun olduğundan emin değil misiniz?
            </Typography>
            <Typography sx={{ mt: 2.5, color: brand.body, fontSize: { md: '1.125rem' } }}>
              Yükünüzü ve güzergâhınızı kısaca anlatın; uzman ekibimiz en ekonomik ve en hızlı taşıma modelini karşılaştırmalı olarak sunsun.
            </Typography>
            <Stack spacing={1.5} sx={{ mt: 3.5 }}>
              {['Komple ve parsiyel seçeneklerin karşılaştırmalı fiyatı', 'Teslim süresi ve rota önerisi', 'Sigorta ve evrak ihtiyacının netleştirilmesi'].map((t) => (
                <Stack key={t} direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
                  <CheckCircle sx={{ color: brand.gold }} />
                  <Typography sx={{ color: brand.heading, fontSize: '1.05rem' }}>{t}</Typography>
                </Stack>
              ))}
            </Stack>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Paper elevation={0} sx={{ p: { xs: 3, md: 4.5 }, borderRadius: 3, borderTop: `4px solid ${brand.gold}`, boxShadow: '0 24px 50px rgba(23,25,28,.1)' }}>
              <Typography variant="h3" sx={{ fontSize: '1.3rem', mb: 0.5 }}>
                Uzmanımız sizi arasın
              </Typography>
              <Typography sx={{ color: brand.muted, mb: 3, fontSize: 15 }}>{site.get('quote.responseTime', 'Hızlı dönüş')}</Typography>
              <QuoteForm variant="compact" type="Callback" />
            </Paper>
          </Grid>
        </Grid>
      </Section>
      <CtaBand />
    </>
  )
}
