import { Box, Chip, Stack } from '@mui/material'
import { useMemo, useState } from 'react'
import type { Faq } from '../../api/types'
import { CtaBand } from '../components/CtaBand'
import { FaqList } from '../components/FaqList'
import { PageHeader } from '../components/PageHeader'
import { Section } from '../components/Section'
import { useSite } from '../SiteContext'
import { usePublic } from '../usePublic'
import { useSeo } from '../useSeo'
import { Loading } from './NotFoundPage'

export default function FaqPage() {
  const site = useSite()
  const { data, loading } = usePublic<Faq[]>('/public/faqs')
  useSeo('Sıkça Sorulan Sorular', `${site.name} hakkında merak edilenler: fiyatlandırma, sigorta, takip, uluslararası taşıma ve daha fazlası.`)
  const [cat, setCat] = useState<string | null>(null)
  const cats = useMemo(() => [...new Set((data ?? []).map((f) => f.category).filter(Boolean))] as string[], [data])
  const list = (data ?? []).filter((f) => !cat || f.category === cat)
  return (
    <>
      <PageHeader title="Sıkça Sorulan Sorular" subtitle="Taşıma süreçleri, fiyatlandırma ve takip hakkında en çok merak edilenler." crumbs={[{ label: 'SSS' }]} />
      <Section tone="light" py={{ xs: 5, md: 9 }}>
        <Box sx={{ maxWidth: 860, mx: 'auto' }}>
          {cats.length > 1 && (
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', mb: 3 }}>
              <Chip label="Tümü" onClick={() => setCat(null)} color={cat ? 'default' : 'primary'} />
              {cats.map((c) => <Chip key={c} label={c} onClick={() => setCat(c)} color={cat === c ? 'primary' : 'default'} sx={{ color: cat === c ? undefined : '#1B1E21' }} />)}
            </Stack>
          )}
          {loading ? <Loading /> : <FaqList faqs={list} light />}
        </Box>
      </Section>
      <CtaBand />
    </>
  )
}
