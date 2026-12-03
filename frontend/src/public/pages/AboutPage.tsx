import ArrowForward from '@mui/icons-material/ArrowForward'
import Flag from '@mui/icons-material/Flag'
import Diamond from '@mui/icons-material/Diamond'
import Groups from '@mui/icons-material/Groups'
import Visibility from '@mui/icons-material/Visibility'
import { Box, Button, Grid, Paper, Stack, Typography } from '@mui/material'
import type { ReactNode } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import type { HomeData, Page } from '../../api/types'
import { Markdown } from '../../shared/Markdown'
import { IconBadge } from '../components/Cards'
import { CtaBand } from '../components/CtaBand'
import { PageHeader } from '../components/PageHeader'
import { Reveal } from '../components/Reveal'
import { Eyebrow, Heading, Section } from '../components/Section'
import { IMG, pick } from '../images'
import { useSite } from '../SiteContext'
import { brand } from '../theme'
import { usePublic } from '../usePublic'

/** Markdown'ı "## Başlık" bölümlerine ayırır: ilk bölüm giriş metni, diğerleri kart olur. */
function sections(md: string | null) {
  const parts = (md ?? '').split(/^##\s+/m)
  const intro = parts[0].trim()
  return {
    intro,
    cards: parts.slice(1).map((p) => {
      const nl = p.indexOf('\n')
      return { title: (nl < 0 ? p : p.slice(0, nl)).trim(), body: nl < 0 ? '' : p.slice(nl + 1).trim() }
    }),
  }
}

const CARD_ICONS: [RegExp, ReactNode][] = [
  [/misyon/i, <Flag />],
  [/vizyon/i, <Visibility />],
  [/değer|deger/i, <Diamond />],
  [/biz kim|hakkımız|ekip/i, <Groups />],
]

/** Kurumsal (Hakkımızda) sayfası: metin panelden (Sayfalar → hakkimizda), rakamlar/maddeler ana sayfa içeriğinden. */
export default function AboutPage({ page }: { page: Page }) {
  const site = useSite()
  const g = site.get
  const { data: home } = usePublic<HomeData>('/public/home')
  const { intro, cards } = sections(page.body)
  const first = cards[0]
  const rest = intro ? cards : cards.slice(1)
  const lead = intro || first?.body || g('company.description')

  return (
    <>
      <PageHeader title={page.title} subtitle={page.subtitle} crumbs={[{ label: page.title }]} imageId={page.imageId} image={IMG.page} />

      {/* Giriş: kolaj + metin */}
      <Section tone="white">
        <Grid container spacing={{ xs: 6, md: 10 }} sx={{ alignItems: 'center' }}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Eyebrow>{intro ? 'Biz kimiz?' : first?.title ?? 'Biz kimiz?'}</Eyebrow>
            <Typography variant="h2" sx={{ fontSize: { xs: '1.9rem', md: '2.7rem' }, mt: 2 }}>
              {g('home.aboutTitle', g('company.slogan', site.name))}
            </Typography>
            <Markdown text={lead} sx={{ mt: 2.5, color: brand.body }} />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mt: 4 }}>
              <Button component={RouterLink} to="/teklif-al" variant="contained" size="large" endIcon={<ArrowForward />}>
                Teklif alın
              </Button>
              <Button component={RouterLink} to="/hizmetler" variant="outlined" color="secondary" size="large">
                Hizmetlerimiz
              </Button>
            </Stack>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Reveal>
              <Grid container spacing={2}>
                <Grid size={7}>
                  <Box component="img" src={pick(page.imageId, IMG.about)} alt={page.title} loading="lazy" sx={{ width: '100%', height: { xs: 260, md: 420 }, objectFit: 'cover', borderRadius: 3, display: 'block' }} />
                </Grid>
                <Grid size={5}>
                  <Stack spacing={2} sx={{ height: '100%' }}>
                    <Box component="img" src={IMG.heroes[1]} alt="" loading="lazy" sx={{ width: '100%', flex: 1, minHeight: 0, objectFit: 'cover', borderRadius: 3 }} />
                    <Paper elevation={0} sx={{ p: 2.5, borderRadius: 3, bgcolor: brand.ink, color: brand.onDark }}>
                      <Typography sx={{ fontFamily: 'Lexend', fontWeight: 600, fontSize: '1.6rem', color: brand.goldLight, lineHeight: 1.1 }}>
                        {g('company.foundedYear') || '7/24'}
                      </Typography>
                      <Typography variant="body2" sx={{ color: brand.onDarkMuted, mt: 0.5 }}>
                        {g('company.foundedYear') ? 'yılından bu yana' : 'ulaşılabilir operasyon ekibi'}
                      </Typography>
                    </Paper>
                  </Stack>
                </Grid>
              </Grid>
            </Reveal>
          </Grid>
        </Grid>
      </Section>

      {/* Rakamlar */}
      {!!home?.stats.length && (
        <Box sx={{ bgcolor: brand.ink, color: brand.onDark, py: { xs: 5, md: 6 } }}>
          <Grid container sx={{ maxWidth: 1200, mx: 'auto', px: 2 }}>
            {home.stats.map((s, i) => (
              <Grid key={s.id} size={{ xs: 6, md: 12 / Math.min(home.stats.length, 4) }} sx={{ textAlign: 'center', py: 2, borderLeft: { md: i ? `1px solid ${brand.lineDark}` : 0 } }}>
                <Typography sx={{ fontFamily: 'Lexend', fontWeight: 600, fontSize: { xs: '2rem', md: '2.6rem' }, color: '#fff', lineHeight: 1.1 }}>
                  {s.value}
                  <Box component="span" sx={{ color: brand.gold }}>
                    {s.suffix}
                  </Box>
                </Typography>
                <Typography sx={{ color: brand.onDarkMuted, fontSize: 15 }}>{s.label}</Typography>
              </Grid>
            ))}
          </Grid>
        </Box>
      )}

      {/* Misyon / Vizyon / Değerler: panelde yazılan bölümler */}
      {rest.length > 0 && (
        <Section tone="light">
          <Heading overline="Kurumsal" title="Bizi biz yapan ilkeler" align="center" />
          <Grid container spacing={3}>
            {rest.map((c, i) => (
              <Grid key={c.title} size={{ xs: 12, md: rest.length === 2 ? 6 : 4 }}>
                <Reveal delay={i * 90}>
                  <Paper elevation={0} sx={{ p: { xs: 3.5, md: 4.5 }, height: '100%', borderRadius: 3, border: `1px solid ${brand.line}`, borderTop: `4px solid ${brand.gold}` }}>
                    <Box sx={{ width: 52, height: 52, borderRadius: 2.5, display: 'grid', placeItems: 'center', bgcolor: brand.goldSoft, color: brand.goldDeep }}>
                      {CARD_ICONS.find(([re]) => re.test(c.title))?.[1] ?? <Diamond />}
                    </Box>
                    <Typography variant="h3" sx={{ fontSize: '1.35rem', mt: 2.5 }}>
                      {c.title}
                    </Typography>
                    <Markdown text={c.body} sx={{ mt: 1.5, color: brand.body, fontSize: '1rem', '& p': { mb: 1 } }} />
                  </Paper>
                </Reveal>
              </Grid>
            ))}
          </Grid>
        </Section>
      )}

      {/* Neden biz */}
      {!!home?.features.length && (
        <Section tone="white">
          <Heading split overline="Farkımız" title={g('home.featuresTitle', 'Neden biz?')} text={g('home.featuresText')} />
          <Grid container spacing={3}>
            {home.features.map((f, i) => (
              <Grid key={f.id} size={{ xs: 12, sm: 6, md: 4 }}>
                <Reveal delay={(i % 3) * 80}>
                  <Stack direction="row" spacing={2.25} sx={{ p: 3, height: '100%', borderRadius: 3, bgcolor: brand.bg }}>
                    <IconBadge name={f.icon} />
                    <Box>
                      <Typography variant="h3" sx={{ fontSize: '1.1rem' }}>
                        {f.title}
                      </Typography>
                      <Typography sx={{ mt: 0.75, color: brand.body, fontSize: '0.98rem' }}>{f.description}</Typography>
                    </Box>
                  </Stack>
                </Reveal>
              </Grid>
            ))}
          </Grid>
        </Section>
      )}

      <CtaBand />
    </>
  )
}
