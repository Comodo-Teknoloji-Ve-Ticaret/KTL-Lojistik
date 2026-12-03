import { Grid } from '@mui/material'
import type { Service } from '../../api/types'
import { ServiceCard } from '../components/Cards'
import { CtaBand } from '../components/CtaBand'
import { PageHeader } from '../components/PageHeader'
import { Reveal } from '../components/Reveal'
import { Section } from '../components/Section'
import { useSite } from '../SiteContext'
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
              <Reveal delay={(i % 3) * 90}>
                <ServiceCard s={s} index={i} />
              </Reveal>
            </Grid>
          ))}
        </Grid>
      </Section>
      <CtaBand />
    </>
  )
}
