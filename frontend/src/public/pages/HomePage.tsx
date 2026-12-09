import ArrowForward from '@mui/icons-material/ArrowForward'
import CheckCircle from '@mui/icons-material/CheckCircle'
import FormatQuote from '@mui/icons-material/FormatQuote'
import Phone from '@mui/icons-material/Phone'
import Star from '@mui/icons-material/Star'
import { Box, Button, Container, Grid, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material'
import { useEffect, useState, type FormEvent } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { mediaUrl } from '../../api/client'
import type { HeroSlide, HomeData } from '../../api/types'
import { prettyPhone, telHref } from '../../shared/format'
import { Icon } from '../../shared/icons'
import { IconBadge, PostCard, ServiceCard } from '../components/Cards'
import { CtaBand } from '../components/CtaBand'
import { FaqList } from '../components/FaqList'
import { Reveal } from '../components/Reveal'
import { Eyebrow, Heading, Section } from '../components/Section'
import { IMG, pick } from '../images'
import { useSite } from '../SiteContext'
import { brand } from '../theme'
import { usePublic } from '../usePublic'
import { useSeo } from '../useSeo'

export default function HomePage() {
  const site = useSite()
  const { data } = usePublic<HomeData>('/public/home')
  useSeo(site.get('seo.defaultTitle', site.name), site.get('seo.defaultDescription'), { absolute: true })
  const g = site.get
  const features = data?.features ?? []

  return (
    <>
      <Hero slides={data?.slides ?? []} />

      {/* Rakamlar: hero'nun altına taşan beyaz kart */}
      {!!data?.stats.length && (
        <Box sx={{ bgcolor: brand.bg, position: 'relative', zIndex: 2 }}>
          <Container>
            <Paper elevation={0} sx={{ mt: { xs: -5, md: -8 }, borderRadius: 3, boxShadow: '0 30px 60px rgba(23,25,28,.12)', overflow: 'hidden' }}>
              <Grid container>
                {data.stats.map((s, i) => (
                  <Grid key={s.id} size={{ xs: 6, md: 12 / Math.min(data.stats.length, 4) }} sx={{ borderLeft: { md: i ? `1px solid ${brand.line}` : 0 }, borderTop: { xs: i > 1 ? `1px solid ${brand.line}` : 0, md: 0 }, borderRight: { xs: i % 2 === 0 ? `1px solid ${brand.line}` : 0, md: 0 } }}>
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ p: { xs: 2.5, md: 4 }, alignItems: { sm: 'center' } }}>
                      <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
                        <IconBadge name={s.icon} />
                      </Box>
                      <Box>
                        <Typography sx={{ fontFamily: 'Lexend', fontWeight: 600, fontSize: { xs: '1.8rem', md: '2.2rem' }, color: brand.heading, lineHeight: 1.1 }}>
                          <CountUp value={s.value} />
                          <Box component="span" sx={{ color: brand.goldDeep }}>
                            {s.suffix}
                          </Box>
                        </Typography>
                        <Typography sx={{ color: brand.muted, fontSize: { xs: 14, md: 15.5 }, lineHeight: 1.4 }}>{s.label}</Typography>
                      </Box>
                    </Stack>
                  </Grid>
                ))}
              </Grid>
            </Paper>
          </Container>
        </Box>
      )}

      {/* Araç filosu: KTL logolu araçlar */}
      <FleetSection />

      {/* Hizmetler */}
      <Section tone="light">
        <Heading
          split
          overline="Hizmetlerimiz"
          title={g('home.servicesTitle', 'Uçtan uca lojistik hizmetlerimiz')}
          text={g('home.servicesText')}
          action={
            <Button component={RouterLink} to="/hizmetler" endIcon={<ArrowForward />} sx={{ color: brand.goldDeep, px: 0 }}>
              Tüm hizmetler
            </Button>
          }
        />
        {/* Mobilde yatay kaydırmalı şerit, tablet/masaüstünde ızgara */}
        <Box
          sx={{
            display: { xs: 'flex', sm: 'grid' },
            gridTemplateColumns: { sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
            gap: { xs: 2, sm: 3 },
            overflowX: { xs: 'auto', sm: 'visible' },
            scrollSnapType: { xs: 'x mandatory', sm: 'none' },
            scrollPaddingInline: { xs: '16px', sm: 0 },
            mx: { xs: -2, sm: 0 },
            px: { xs: 2, sm: 0 },
            pb: { xs: 2, sm: 0 },
            scrollbarWidth: 'none',
            '&::-webkit-scrollbar': { display: 'none' },
          }}
        >
          {(data?.services ?? site.services).map((s, i) => (
            <Box key={s.slug} sx={{ flex: { xs: '0 0 84%', sm: 'initial' }, scrollSnapAlign: 'start' }}>
              <Reveal delay={(i % 3) * 80}>
                <ServiceCard s={s} index={i} />
              </Reveal>
            </Box>
          ))}
        </Box>
        <Typography variant="body2" sx={{ display: { xs: 'block', sm: 'none' }, color: brand.muted, textAlign: 'center', mt: 1 }}>
          Diğer hizmetler için kaydırın →
        </Typography>
      </Section>

      {/* Hakkımızda: fotoğraf kolajı + metin */}
      <Section tone="white">
        <Grid container spacing={{ xs: 6, md: 10 }} sx={{ alignItems: 'center' }}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Reveal>
              <Box sx={{ position: 'relative', pr: { xs: 4, md: 8 }, pb: { xs: 6, md: 8 } }}>
                <Box component="img" src={pick(g('home.aboutImageId'), IMG.about)} alt={g('home.aboutTitle', 'KTL Lojistik')} loading="lazy" sx={{ width: '100%', aspectRatio: '4/3.2', objectFit: 'cover', borderRadius: 3, display: 'block' }} />
                <Box component="img" src={IMG.about2} alt="" loading="lazy" sx={{ position: 'absolute', right: 0, bottom: 0, width: '46%', aspectRatio: '1', objectFit: 'cover', borderRadius: 3, border: '8px solid #fff', boxShadow: '0 20px 40px rgba(23,25,28,.18)' }} />
                <Paper elevation={0} sx={{ position: 'absolute', left: { xs: 12, md: -24 }, bottom: { xs: 24, md: 40 }, p: 2.5, borderRadius: 3, bgcolor: brand.ink, color: brand.onDark, maxWidth: 230, boxShadow: '0 20px 40px rgba(23,25,28,.3)' }}>
                  <Typography sx={{ fontFamily: 'Lexend', fontWeight: 600, fontSize: '1.05rem', color: brand.goldLight }}>{g('company.slogan', 'Güvenle taşıyoruz')}</Typography>
                  {g('company.foundedYear') && (
                    <Typography variant="body2" sx={{ color: brand.onDarkMuted, mt: 0.5 }}>
                      {g('company.foundedYear')}'den bu yana
                    </Typography>
                  )}
                </Paper>
              </Box>
            </Reveal>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Eyebrow>Kurumsal</Eyebrow>
            <Typography variant="h2" sx={{ fontSize: { xs: '1.85rem', md: '2.6rem' }, mt: 2 }}>
              {g('home.aboutTitle', 'Hakkımızda')}
            </Typography>
            <Typography sx={{ mt: 2.5, color: brand.body, fontSize: { md: '1.125rem' } }}>{g('home.aboutText')}</Typography>
            <Grid container spacing={2} sx={{ mt: 3 }}>
              {features.slice(0, 4).map((f) => (
                <Grid key={f.id} size={{ xs: 12, sm: 6 }}>
                  <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
                    <CheckCircle sx={{ color: brand.gold }} />
                    <Typography sx={{ fontFamily: 'Lexend', fontWeight: 500, fontSize: 15.5, color: brand.heading }}>{f.title}</Typography>
                  </Stack>
                </Grid>
              ))}
            </Grid>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mt: 5, alignItems: { sm: 'center' } }}>
              <Button component={RouterLink} to="/hakkimizda" variant="contained" color="secondary" size="large" endIcon={<ArrowForward />}>
                Bizi tanıyın
              </Button>
              {g('contact.phone') && (
                <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }} component="a" href={telHref(g('contact.phone'))} style={{ textDecoration: 'none' }}>
                  <Box sx={{ width: 48, height: 48, borderRadius: '50%', bgcolor: brand.goldSoft, color: brand.goldDeep, display: 'grid', placeItems: 'center' }}>
                    <Phone />
                  </Box>
                  <Box>
                    <Typography variant="body2" sx={{ color: brand.muted, lineHeight: 1.2 }}>
                      Hemen arayın
                    </Typography>
                    <Typography sx={{ fontFamily: 'Lexend', fontWeight: 600, color: brand.heading }}>{prettyPhone(g('contact.phone'))}</Typography>
                  </Box>
                </Stack>
              )}
            </Stack>
          </Grid>
        </Grid>
      </Section>

      {/* Neden biz: koyu bölüm, fotoğraf + madde ızgarası */}
      {features.length > 0 && (
        <Section tone="dark">
          <Grid container spacing={{ xs: 5, md: 8 }}>
            <Grid size={{ xs: 12, md: 4.5 }}>
              <Heading overline="Farkımız" title={g('home.featuresTitle', 'Neden biz?')} text={g('home.featuresText')} dark />
              <Box sx={{ position: 'relative', borderRadius: 3, overflow: 'hidden', mt: -2 }}>
                <FleetRotator images={IMG.fleet} alt="KTL Lojistik araç filosu" />
                <Box sx={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, transparent 40%, rgba(23,25,28,.85))' }} />
                <Button component={RouterLink} to="/teklif-al" variant="contained" sx={{ position: 'absolute', left: 20, bottom: 20 }} endIcon={<ArrowForward />}>
                  Teklif alın
                </Button>
              </Box>
            </Grid>
            <Grid size={{ xs: 12, md: 7.5 }}>
              <Grid container spacing={0} sx={{ border: `1px solid ${brand.lineDark}`, borderRadius: 3, overflow: 'hidden' }}>
                {features.map((f, i) => (
                  <Grid key={f.id} size={{ xs: 12, sm: 6 }} sx={{ borderRight: { sm: i % 2 === 0 ? `1px solid ${brand.lineDark}` : 0 }, borderBottom: i < features.length - (features.length % 2 === 0 ? 2 : 1) ? `1px solid ${brand.lineDark}` : 0 }}>
                    <Reveal delay={(i % 2) * 80}>
                      <Box sx={{ p: { xs: 3, md: 4 }, height: '100%', transition: 'background-color .25s', '&:hover': { bgcolor: 'rgba(201,164,92,.06)' } }}>
                        <IconBadge name={f.icon} dark />
                        <Typography variant="h3" sx={{ fontSize: '1.2rem', mt: 2.5, color: brand.onDark }}>
                          {f.title}
                        </Typography>
                        <Typography sx={{ mt: 1, color: brand.onDarkMuted, fontSize: '1rem' }}>{f.description}</Typography>
                      </Box>
                    </Reveal>
                  </Grid>
                ))}
              </Grid>
            </Grid>
          </Grid>
        </Section>
      )}

      {/* Süreç */}
      {!!data?.steps.length && (
        <Section tone="light">
          <Heading overline="Nasıl çalışıyoruz?" title={g('home.processTitle', 'Sorunsuz sevkiyat süreci')} align="center" />
          <Grid container spacing={3}>
            {data.steps.map((s, i) => (
              <Grid key={s.id} size={{ xs: 12, sm: 6, md: 12 / Math.min(data.steps.length, 4) }}>
                <Reveal delay={i * 100}>
                  <Paper elevation={0} sx={{ p: 4, height: '100%', borderRadius: 3, border: `1px solid ${brand.line}`, position: 'relative', overflow: 'hidden', transition: 'border-color .25s', '&:hover': { borderColor: brand.gold } }}>
                    <Typography aria-hidden sx={{ position: 'absolute', right: 16, top: 4, fontFamily: 'Lexend', fontWeight: 700, fontSize: '4.5rem', color: brand.goldSoft, lineHeight: 1 }}>
                      {i + 1}
                    </Typography>
                    <Box sx={{ position: 'relative' }}>
                      <Box sx={{ width: 56, height: 56, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: brand.ink, color: brand.gold }}>
                        <Icon name={s.icon} />
                      </Box>
                      <Typography variant="overline" sx={{ display: 'block', color: brand.goldDeep, mt: 2.5 }}>
                        Adım {i + 1}
                      </Typography>
                      <Typography variant="h3" sx={{ fontSize: '1.2rem', mt: 0.5 }}>
                        {s.title}
                      </Typography>
                      <Typography sx={{ mt: 1, color: brand.body, fontSize: '1rem' }}>{s.description}</Typography>
                    </Box>
                  </Paper>
                </Reveal>
              </Grid>
            ))}
          </Grid>
        </Section>
      )}

      {/* Yorumlar */}
      {!!data?.testimonials.length && (
        <Section tone="white">
          <Heading overline="Referanslar" title="Müşterilerimiz ne diyor?" align="center" />
          <Grid container spacing={3}>
            {data.testimonials.map((t, i) => (
              <Grid key={t.id} size={{ xs: 12, md: 4 }}>
                <Reveal delay={i * 90}>
                  <Paper elevation={0} sx={{ p: 4, height: '100%', borderRadius: 3, bgcolor: brand.bg }}>
                    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                      <Stack direction="row" aria-label={`${t.rating} / 5 puan`}>
                        {Array.from({ length: t.rating }).map((_, k) => (
                          <Star key={k} sx={{ color: brand.gold, fontSize: 20 }} />
                        ))}
                      </Stack>
                      <FormatQuote sx={{ fontSize: 40, color: brand.goldLight }} />
                    </Stack>
                    <Typography sx={{ mt: 2, color: brand.body }}>{t.text}</Typography>
                    <Stack direction="row" spacing={1.5} sx={{ mt: 3, alignItems: 'center' }}>
                      {t.imageId && <Box component="img" src={mediaUrl(t.imageId)} alt={t.name} loading="lazy" sx={{ width: 48, height: 48, borderRadius: '50%', objectFit: 'cover' }} />}
                      <Box>
                        <Typography sx={{ fontFamily: 'Lexend', fontWeight: 500, color: brand.heading }}>{t.name}</Typography>
                        <Typography variant="body2" sx={{ color: brand.muted }}>
                          {t.company}
                        </Typography>
                      </Box>
                    </Stack>
                  </Paper>
                </Reveal>
              </Grid>
            ))}
          </Grid>
        </Section>
      )}

      {/* Referans logoları */}
      {!!data?.clients.length && (
        <Box sx={{ bgcolor: brand.paper, py: 6, borderTop: `1px solid ${brand.line}` }}>
          <Container>
            <Typography variant="overline" sx={{ display: 'block', textAlign: 'center', color: brand.muted, mb: 3 }}>
              Bize güvenen firmalar
            </Typography>
            <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', justifyContent: 'center', gap: { xs: 4, md: 7 }, alignItems: 'center' }}>
              {data.clients.map((c) =>
                c.imageId ? (
                  <Box key={c.id} component={c.url ? 'a' : 'span'} href={c.url ?? undefined} target="_blank" rel="noopener nofollow">
                    <Box component="img" src={mediaUrl(c.imageId)} alt={c.name} loading="lazy" sx={{ height: 44, maxWidth: 150, objectFit: 'contain', filter: 'grayscale(1)', opacity: 0.6, transition: '.3s', '&:hover': { filter: 'none', opacity: 1 } }} />
                  </Box>
                ) : (
                  <Typography key={c.id} sx={{ fontFamily: 'Lexend', fontWeight: 600, color: brand.muted }}>
                    {c.name}
                  </Typography>
                ),
              )}
            </Stack>
          </Container>
        </Box>
      )}

      <CtaBand />

      {/* SSS */}
      {!!data?.faqs.length && (
        <Section tone="white">
          <Grid container spacing={{ xs: 4, md: 8 }}>
            <Grid size={{ xs: 12, md: 4.5 }}>
              <Eyebrow>Sıkça sorulanlar</Eyebrow>
              <Typography variant="h2" sx={{ fontSize: { xs: '1.85rem', md: '2.6rem' }, mt: 2 }}>
                Aklınıza takılanlar
              </Typography>
              <Typography sx={{ mt: 2, color: brand.body }}>Cevabını bulamadığınız bir soru varsa ekibimiz memnuniyetle yardımcı olur.</Typography>
              <Stack direction={{ xs: 'column', sm: 'row', md: 'column', lg: 'row' }} spacing={1.5} sx={{ mt: 4 }}>
                <Button component={RouterLink} to="/sss" variant="outlined" color="secondary" endIcon={<ArrowForward />}>
                  Tüm sorular
                </Button>
                <Button component={RouterLink} to="/iletisim" sx={{ color: brand.goldDeep }}>
                  Bize sorun
                </Button>
              </Stack>
            </Grid>
            <Grid size={{ xs: 12, md: 7.5 }}>
              <FaqList faqs={data.faqs} />
            </Grid>
          </Grid>
        </Section>
      )}

      {/* Blog */}
      {!!data?.posts.length && (
        <Section tone="light">
          <Heading
            split
            overline="Blog"
            title="Lojistik rehberi"
            text="Taşımacılık süreçlerinizi kolaylaştıracak pratik bilgiler ve güncel rehberler."
            action={
              <Button component={RouterLink} to="/blog" endIcon={<ArrowForward />} sx={{ color: brand.goldDeep, px: 0 }}>
                Tüm yazılar
              </Button>
            }
          />
          <Grid container spacing={3}>
            {data.posts.map((p, i) => (
              <Grid key={p.id} size={{ xs: 12, md: 4 }}>
                <Reveal delay={i * 80}>
                  <PostCard p={p} index={i} />
                </Reveal>
              </Grid>
            ))}
          </Grid>
        </Section>
      )}
    </>
  )
}

const FLEET = [
  { img: IMG.fleet[0], name: 'Moto Kurye', spec: 'Evrak ve küçük paket', to: '/hizmetler/moto-kurye-hizmetleri' },
  { img: IMG.fleet[1], name: 'Fiat Doblo', spec: 'Hızlı şehir içi dağıtım', to: '/hizmetler/frigorifik-ve-standart-arac-hizmetleri' },
  { img: IMG.fleet[2], name: 'Ford Custom', spec: '15 m³ · frigorifik / standart', to: '/hizmetler/frigorifik-ve-standart-arac-hizmetleri' },
  { img: IMG.fleet[3], name: 'Fiat Ducato', spec: '17 m³ · frigorifik / standart', to: '/hizmetler/frigorifik-ve-standart-arac-hizmetleri' },
]

function FleetSection() {
  return (
    <Section tone="light">
      <Heading overline="Araç filomuz" title="Her yüke uygun KTL aracı" text="Moto kuryeden 17 m³ Ducato'ya; frigorifik (soğutmalı) ve standart kasa seçenekleriyle yükünüze en uygun aracı planlıyoruz." align="center" />
      <Grid container spacing={3}>
        {FLEET.map((f, i) => (
          <Grid key={f.name} size={{ xs: 12, sm: 6, md: 3 }}>
            <Reveal delay={i * 80}>
              <Paper component={RouterLink} to={f.to} elevation={0} sx={{ display: 'block', textDecoration: 'none', borderRadius: 3, overflow: 'hidden', border: `1px solid ${brand.line}`, transition: 'transform .25s, box-shadow .25s', '&:hover': { transform: 'translateY(-4px)', boxShadow: '0 24px 48px rgba(23,25,28,.14)' }, '&:hover img': { transform: 'scale(1.04)' } }}>
                <Box sx={{ overflow: 'hidden', aspectRatio: '16/10', bgcolor: brand.ink }}>
                  <Box component="img" src={f.img} alt={`KTL Lojistik ${f.name}`} loading="lazy" sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', transition: 'transform .6s ease' }} />
                </Box>
                <Box sx={{ p: 2.5 }}>
                  <Typography sx={{ fontFamily: 'Lexend', fontWeight: 600, fontSize: '1.1rem', color: brand.heading }}>{f.name}</Typography>
                  <Typography variant="body2" sx={{ color: brand.muted, mt: 0.5 }}>{f.spec}</Typography>
                </Box>
              </Paper>
            </Reveal>
          </Grid>
        ))}
      </Grid>
    </Section>
  )
}

/** Sayısal değerler ekrana girince sayarak artar ("7/24" gibi metinler olduğu gibi kalır). */
/** Sayıyı sayarak gösterir. Sayının önündeki/arkasındaki işaret korunur: Türkçede yüzde önce yazılır (%99), "81", "500+" gibi. */
function CountUp({ value }: { value: string }) {
  const m = /^(\D*)(\d+)(\D*)$/.exec(value)
  const target = m ? parseInt(m[2], 10) : null
  const [pre, post] = m ? [m[1], m[3]] : ['', '']
  const [n, setN] = useState(value)
  useEffect(() => {
    if (target === null || matchMedia('(prefers-reduced-motion: reduce)').matches) return setN(value)
    const start = performance.now()
    let raf = 0
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 1400)
      setN(pre + Math.round(target * (1 - Math.pow(1 - p, 3))).toLocaleString('tr-TR') + post)
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, value, pre, post])
  return <>{n}</>
}

function Hero({ slides }: { slides: HeroSlide[] }) {
  const site = useSite()
  const [i, setI] = useState(0)
  const list = slides.length
    ? slides
    : [{ id: 'x', title: site.get('company.slogan', site.name), subtitle: site.get('company.description'), eyebrow: null, ctaText: 'Ücretsiz Teklif Al', ctaUrl: '/teklif-al', cta2Text: 'Hizmetlerimiz', cta2Url: '/hizmetler', imageId: null } as HeroSlide]
  useEffect(() => {
    if (list.length < 2) return
    const t = setInterval(() => setI((x) => (x + 1) % list.length), 7000)
    return () => clearInterval(t)
  }, [list.length])
  const cur = i % list.length
  const s = list[cur]
  const trust = ['7/24 hizmet', 'Frigorifik ve standart araç', 'Şeffaf fiyat']

  return (
    <Box component="section" aria-label="Öne çıkan" sx={{ position: 'relative', minHeight: { md: 'min(100vh, 900px)' }, display: 'flex', alignItems: 'center', pt: { xs: 15, md: 19 }, pb: { xs: 10, md: 14 }, overflow: 'hidden', bgcolor: brand.ink, color: brand.onDark }}>
      {list.map((sl, k) => (
        <Box key={sl.id} aria-hidden sx={{ position: 'absolute', inset: 0, opacity: k === cur ? 1 : 0, transition: 'opacity 1.2s ease' }}>
          <Box
            component="img"
            src={pick(sl.imageId, IMG.heroes[k % IMG.heroes.length])}
            alt=""
            fetchPriority={k === 0 ? 'high' : 'low'}
            decoding="async"
            sx={{ position: 'absolute', top: 0, bottom: 0, right: 0, left: { xs: 0, md: '38%' }, width: { xs: '100%', md: '62%' }, height: '100%', objectFit: 'cover', objectPosition: sl.imageId ? 'center' : { xs: IMG.heroFocusMobile[k % IMG.heroFocusMobile.length], md: IMG.heroFocus[k % IMG.heroFocus.length] }, transform: k === cur ? 'scale(1.03)' : 'scale(1)', transformOrigin: 'center', transition: 'transform 8s ease-out' }}
          />
        </Box>
      ))}
      <Box aria-hidden sx={{ position: 'absolute', inset: 0, background: { xs: 'linear-gradient(90deg, rgba(17,19,22,.92) 0%, rgba(17,19,22,.7) 60%, rgba(17,19,22,.45) 100%)', md: 'linear-gradient(90deg, #111316 0%, #111316 38%, rgba(17,19,22,.55) 47%, rgba(17,19,22,0) 62%)' } }} />
      <Box aria-hidden sx={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(17,19,22,.55) 0%, transparent 25%, transparent 75%, rgba(17,19,22,.6) 100%)' }} />
      <Container sx={{ position: 'relative' }}>
        <Grid container spacing={{ xs: 6, md: 6 }} sx={{ alignItems: 'center' }}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Box key={s.id} sx={{ animation: 'ktlRise .8s cubic-bezier(.2,.7,.2,1) both', '@keyframes ktlRise': { from: { transform: 'translateY(16px)' }, to: { transform: 'none' } } }}>
              {s.eyebrow && (
                <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.25, px: 1.75, py: 0.75, borderRadius: 99, bgcolor: 'rgba(201,164,92,.14)', border: '1px solid rgba(201,164,92,.35)', color: brand.goldLight, fontFamily: 'Lexend', fontSize: 13.5, letterSpacing: '.04em' }}>
                  <Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: brand.gold }} />
                  {s.eyebrow}
                </Box>
              )}
              <Typography variant="h1" sx={{ fontSize: { xs: '2.5rem', sm: '3.2rem', md: '3.6rem' }, mt: 3, maxWidth: 620 }}>
                {s.title}
              </Typography>
              {s.subtitle && <Typography sx={{ mt: 3, fontSize: { xs: '1.1rem', md: '1.3rem' }, color: 'rgba(243,241,236,.82)', maxWidth: 600 }}>{s.subtitle}</Typography>}
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mt: 5 }}>
                {s.ctaText && s.ctaUrl && <CtaButton to={s.ctaUrl} label={s.ctaText} primary />}
                {s.cta2Text && s.cta2Url && <CtaButton to={s.cta2Url} label={s.cta2Text} />}
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 1.25, sm: 3 }} sx={{ mt: 5 }}>
                {trust.map((t) => (
                  <Stack key={t} direction="row" spacing={1} sx={{ alignItems: 'center', color: 'rgba(243,241,236,.9)', fontSize: 15.5 }}>
                    <CheckCircle sx={{ color: brand.gold, fontSize: 20 }} />
                    <span>{t}</span>
                  </Stack>
                ))}
              </Stack>
            </Box>
            {list.length > 1 && (
              <Stack direction="row" spacing={1} sx={{ mt: 6 }} role="tablist" aria-label="Slaytlar">
                {list.map((sl, k) => (
                  <Box
                    key={sl.id}
                    component="button"
                    role="tab"
                    aria-selected={k === cur}
                    aria-label={`Slayt ${k + 1}`}
                    onClick={() => setI(k)}
                    sx={{ width: k === cur ? 44 : 18, height: 4, border: 0, p: 0, my: 2, borderRadius: 2, cursor: 'pointer', bgcolor: k === cur ? brand.gold : 'rgba(255,255,255,.35)', transition: 'all .4s', '&:focus-visible': { outline: `2px solid ${brand.gold}`, outlineOffset: 4 } }}
                  />
                ))}
              </Stack>
            )}
          </Grid>
        </Grid>
        <Box sx={{ mt: { xs: 6, md: 7 } }}>
          <QuickPanel />
        </Box>
      </Container>
    </Box>
  )
}

function CtaButton({ to, label, primary }: { to: string; label: string; primary?: boolean }) {
  const external = /^https?:/.test(to)
  const props = primary
    ? { variant: 'contained' as const, endIcon: <ArrowForward /> }
    : { variant: 'outlined' as const, sx: { borderColor: 'rgba(255,255,255,.4)', color: '#fff', '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,.08)' } } }
  return external ? (
    <Button href={to} target="_blank" rel="noopener" size="large" {...props}>
      {label}
    </Button>
  ) : (
    <Button component={RouterLink} to={to} size="large" {...props}>
      {label}
    </Button>
  )
}

/** Hero'daki beyaz kart: ilk ekranda ücretsiz teklif başlatır (hizmet + güzergâh → teklif sayfası). */
function QuickPanel() {
  const site = useSite()
  const nav = useNavigate()
  const [service, setService] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const go = (e: FormEvent) => {
    e.preventDefault()
    nav(`/teklif-al?${new URLSearchParams({ hizmet: service, nereden: from, nereye: to })}`)
  }
  return (
    <Paper component="form" onSubmit={go} elevation={0} sx={{ borderRadius: 3, overflow: 'hidden', boxShadow: '0 30px 60px rgba(0,0,0,.35)', color: brand.heading, borderTop: `4px solid ${brand.gold}` }}>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ p: { xs: 3, md: 3 }, alignItems: { md: 'center' } }}>
        <Box sx={{ flex: { md: '0 0 210px' } }}>
          <Typography variant="overline" sx={{ color: brand.goldDeep, lineHeight: 1.6 }}>
            Ücretsiz teklif al
          </Typography>
          <Typography sx={{ fontFamily: 'Lexend', fontWeight: 600, fontSize: '1.15rem', lineHeight: 1.3 }}>Yükünüz için fiyat alın</Typography>
        </Box>
        <TextField select label="Hizmet" value={service} onChange={(e) => setService(e.target.value)} sx={{ flex: { md: 1.4 } }}>
          {site.services.map((s) => (
            <MenuItem key={s.slug} value={s.title}>
              {s.title}
            </MenuItem>
          ))}
        </TextField>
        <Stack direction="row" spacing={2} sx={{ flex: { md: 2 } }}>
          <TextField label="Nereden" value={from} onChange={(e) => setFrom(e.target.value)} fullWidth />
          <TextField label="Nereye" value={to} onChange={(e) => setTo(e.target.value)} fullWidth />
        </Stack>
        <Box sx={{ flex: { md: '0 0 auto' } }}>
          <Button type="submit" variant="contained" size="large" endIcon={<ArrowForward />} fullWidth sx={{ py: 1.75, whiteSpace: 'nowrap' }}>
            Ücretsiz Teklif Al
          </Button>
          <Typography variant="caption" sx={{ display: 'block', color: brand.muted, textAlign: 'center', mt: 0.75 }}>
            {site.get('quote.responseTime', 'Ücretsiz ve bağlayıcı değildir')}
          </Typography>
        </Box>
      </Stack>
    </Paper>
  )
}

/** Araç fotoğrafları 2 saniyede bir yumuşak geçişle değişir (hareket azaltma tercihinde sabit kalır). */
function FleetRotator({ images, alt }: { images: string[]; alt: string }) {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (images.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => setI((x) => (x + 1) % images.length), 2000)
    return () => clearInterval(t)
  }, [images.length])
  return (
    <>
      {images.map((src, k) => (
        <Box
          key={src}
          component="img"
          src={src}
          alt={k === i ? alt : ''}
          aria-hidden={k !== i}
          loading="lazy"
          sx={{ position: k ? 'absolute' : 'relative', inset: 0, width: '100%', height: '100%', aspectRatio: '4/3', objectFit: 'cover', display: 'block', opacity: k === i ? 1 : 0, transition: 'opacity .6s ease' }}
        />
      ))}
    </>
  )
}
