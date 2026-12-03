import ArrowForward from '@mui/icons-material/ArrowForward'
import CheckCircle from '@mui/icons-material/CheckCircle'
import FormatQuote from '@mui/icons-material/FormatQuote'
import GpsFixed from '@mui/icons-material/GpsFixed'
import Star from '@mui/icons-material/Star'
import { Box, Button, Container, Grid, InputAdornment, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material'
import { useEffect, useState, type FormEvent } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { mediaUrl } from '../../api/client'
import type { HomeData, HeroSlide } from '../../api/types'
import { Icon } from '../../shared/icons'
import { PostCard, ServiceCard } from '../components/Cards'
import { CtaBand } from '../components/CtaBand'
import { FaqList } from '../components/FaqList'
import { Reveal } from '../components/Reveal'
import { RoadBackdrop } from '../components/RoadBackdrop'
import { Heading, Section } from '../components/Section'
import { useSite } from '../SiteContext'
import { brand } from '../theme'
import { usePublic } from '../usePublic'
import { useSeo } from '../useSeo'

export default function HomePage() {
  const site = useSite()
  const { data } = usePublic<HomeData>('/public/home')
  useSeo(site.get('seo.defaultTitle', site.name), site.get('seo.defaultDescription'), { absolute: true })
  const g = site.get
  const aboutImg = mediaUrl(g('home.aboutImageId'))

  return (
    <>
      <Hero slides={data?.slides ?? []} />

      {!!data?.stats.length && (
        <Box sx={{ bgcolor: '#16191B', borderBlock: `1px solid ${brand.line}` }}>
          <Container>
            <Grid container>
              {data.stats.map((s, i) => (
                <Grid key={s.id} size={{ xs: 6, md: 12 / Math.min(data.stats.length, 4) }}>
                  <Reveal delay={i * 80}>
                    <Stack sx={{ py: { xs: 3.5, md: 5 }, px: 2, alignItems: 'center', textAlign: 'center', borderLeft: { md: i ? `1px solid ${brand.line}` : 0 } }}>
                      <Typography sx={{ fontFamily: 'Montserrat', fontWeight: 800, fontSize: { xs: '2.1rem', md: '2.8rem' }, background: brand.goldGradient, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', lineHeight: 1.1 }}>
                        <CountUp value={s.value} />
                        {s.suffix}
                      </Typography>
                      <Typography sx={{ color: brand.muted, mt: 0.5, fontSize: { xs: 13, md: 15 } }}>{s.label}</Typography>
                    </Stack>
                  </Reveal>
                </Grid>
              ))}
            </Grid>
          </Container>
        </Box>
      )}

      <Section tone="light" id="hizmetler">
        <Heading overline="Hizmetlerimiz" title={g('home.servicesTitle', 'Hizmetlerimiz')} text={g('home.servicesText')} light />
        <Grid container spacing={3}>
          {(data?.services ?? site.services).map((s, i) => (
            <Grid key={s.slug} size={{ xs: 12, sm: 6, md: 4 }}>
              <Reveal delay={(i % 3) * 90}>
                <ServiceCard s={s} light />
              </Reveal>
            </Grid>
          ))}
        </Grid>
        <Box sx={{ textAlign: 'center', mt: 6 }}>
          <Button component={RouterLink} to="/hizmetler" variant="outlined" endIcon={<ArrowForward />} sx={{ color: brand.ink, borderColor: 'rgba(0,0,0,.25)' }}>
            Tüm hizmetler
          </Button>
        </Box>
      </Section>

      <Section>
        <Grid container spacing={{ xs: 5, md: 8 }} sx={{ alignItems: 'center' }}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Reveal>
              <Box sx={{ position: 'relative', borderRadius: 5, overflow: 'hidden', aspectRatio: '4/3.4', border: `1px solid ${brand.line}` }}>
                {aboutImg ? (
                  <Box component="img" src={aboutImg} alt={g('home.aboutTitle')} loading="lazy" sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <>
                    <RoadBackdrop />
                    <Stack sx={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
                      <Icon name="LocalShipping" sx={{ fontSize: 120, color: brand.gold, opacity: 0.9 }} />
                    </Stack>
                  </>
                )}
                <Paper sx={{ position: 'absolute', left: 20, bottom: 20, px: 2.5, py: 2, borderRadius: 3, bgcolor: 'rgba(27,30,33,.9)', border: `1px solid ${brand.line}`, backdropFilter: 'blur(6px)' }}>
                  <Typography sx={{ fontWeight: 800, fontFamily: 'Montserrat', color: brand.goldLight }}>{g('company.slogan')}</Typography>
                </Paper>
              </Box>
            </Reveal>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Heading align="left" overline="Kurumsal" title={g('home.aboutTitle', 'Hakkımızda')} text={g('home.aboutText')} />
            <Stack spacing={1.6} sx={{ mt: -3 }}>
              {(data?.features ?? []).slice(0, 4).map((f) => (
                <Stack key={f.id} direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                  <CheckCircle sx={{ color: brand.gold }} />
                  <Typography sx={{ fontWeight: 600 }}>{f.title}</Typography>
                </Stack>
              ))}
            </Stack>
            <Stack direction="row" spacing={2} sx={{ mt: 4 }}>
              <Button component={RouterLink} to="/hakkimizda" variant="outlined" sx={{ borderColor: brand.line, color: brand.text }}>
                Bizi tanıyın
              </Button>
              <Button component={RouterLink} to="/teklif-al" variant="contained">
                Teklif Al
              </Button>
            </Stack>
          </Grid>
        </Grid>
      </Section>

      {!!data?.features.length && (
        <Section tone="darker">
          <Heading overline="Farkımız" title={g('home.featuresTitle', 'Neden biz?')} text={g('home.featuresText')} />
          <Grid container spacing={3}>
            {data.features.map((f, i) => (
              <Grid key={f.id} size={{ xs: 12, sm: 6, md: 4 }}>
                <Reveal delay={(i % 3) * 90}>
                  <Box sx={{ p: 4, height: '100%', borderRadius: 4, border: `1px solid ${brand.line}`, bgcolor: 'rgba(255,255,255,.02)', transition: '.3s', '&:hover': { borderColor: brand.gold, bgcolor: 'rgba(201,164,92,.05)' } }}>
                    <Icon name={f.icon} sx={{ fontSize: 40, color: brand.gold }} />
                    <Typography variant="h3" sx={{ fontSize: '1.2rem', mt: 2 }}>
                      {f.title}
                    </Typography>
                    <Typography sx={{ mt: 1.2, color: brand.muted, lineHeight: 1.75 }}>{f.description}</Typography>
                  </Box>
                </Reveal>
              </Grid>
            ))}
          </Grid>
        </Section>
      )}

      {!!data?.steps.length && (
        <Section>
          <Heading overline="Süreç" title={g('home.processTitle', 'Nasıl çalışıyoruz?')} />
          <Grid container spacing={3} sx={{ position: 'relative' }}>
            <Box aria-hidden sx={{ display: { xs: 'none', md: 'block' }, position: 'absolute', top: 36, left: '12%', right: '12%', height: '2px', background: `repeating-linear-gradient(90deg, ${brand.gold} 0 14px, transparent 14px 26px)`, opacity: 0.5 }} />
            {data.steps.map((s, i) => (
              <Grid key={s.id} size={{ xs: 12, sm: 6, md: 12 / Math.min(data.steps.length, 4) }}>
                <Reveal delay={i * 120}>
                  <Stack sx={{ alignItems: 'center', textAlign: 'center', position: 'relative' }}>
                    <Box sx={{ width: 74, height: 74, borderRadius: '50%', display: 'grid', placeItems: 'center', background: brand.goldButton, color: brand.ink, boxShadow: `0 0 0 8px ${brand.ink}, 0 0 0 9px ${brand.line}` }}>
                      <Icon name={s.icon} sx={{ fontSize: 32 }} />
                    </Box>
                    <Typography variant="overline" sx={{ color: brand.gold, mt: 2 }}>
                      Adım {i + 1}
                    </Typography>
                    <Typography variant="h3" sx={{ fontSize: '1.15rem' }}>
                      {s.title}
                    </Typography>
                    <Typography sx={{ mt: 1, color: brand.muted, lineHeight: 1.7, maxWidth: 280 }}>{s.description}</Typography>
                  </Stack>
                </Reveal>
              </Grid>
            ))}
          </Grid>
        </Section>
      )}

      {!!data?.testimonials.length && (
        <Section tone="light">
          <Heading overline="Referanslar" title="Müşterilerimiz ne diyor?" light />
          <Grid container spacing={3}>
            {data.testimonials.map((t, i) => (
              <Grid key={t.id} size={{ xs: 12, md: 4 }}>
                <Reveal delay={i * 90}>
                  <Paper elevation={0} sx={{ p: 4, height: '100%', borderRadius: 4, bgcolor: '#fff', color: brand.ink, border: '1px solid rgba(0,0,0,.06)' }}>
                    <FormatQuote sx={{ fontSize: 44, color: brand.gold }} />
                    <Stack direction="row" sx={{ my: 1 }} aria-label={`${t.rating} / 5 puan`}>
                      {Array.from({ length: t.rating }).map((_, k) => (
                        <Star key={k} sx={{ color: brand.gold, fontSize: 20 }} />
                      ))}
                    </Stack>
                    <Typography sx={{ lineHeight: 1.8, color: '#3F3B35' }}>{t.text}</Typography>
                    <Stack direction="row" spacing={1.5} sx={{ mt: 3, alignItems: 'center' }}>
                      {t.imageId && <Box component="img" src={mediaUrl(t.imageId)} alt={t.name} loading="lazy" sx={{ width: 48, height: 48, borderRadius: '50%', objectFit: 'cover' }} />}
                      <Box>
                        <Typography sx={{ fontWeight: 700 }}>{t.name}</Typography>
                        <Typography variant="body2" sx={{ color: '#8A857B' }}>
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

      {!!data?.clients.length && (
        <Box sx={{ bgcolor: brand.ink, py: 6, borderTop: `1px solid ${brand.line}` }}>
          <Container>
            <Typography variant="overline" sx={{ display: 'block', textAlign: 'center', color: brand.muted, mb: 3 }}>
              Bize güvenen firmalar
            </Typography>
            <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', justifyContent: 'center', gap: { xs: 3, md: 6 }, alignItems: 'center' }}>
              {data.clients.map((c) =>
                c.imageId ? (
                  <Box key={c.id} component={c.url ? 'a' : 'span'} href={c.url ?? undefined} target="_blank" rel="noopener nofollow">
                    <Box component="img" src={mediaUrl(c.imageId)} alt={c.name} loading="lazy" sx={{ height: 44, maxWidth: 150, objectFit: 'contain', filter: 'grayscale(1) brightness(1.6)', opacity: 0.7, transition: '.3s', '&:hover': { filter: 'none', opacity: 1 } }} />
                  </Box>
                ) : (
                  <Typography key={c.id} sx={{ fontWeight: 800, fontFamily: 'Montserrat', color: brand.muted }}>
                    {c.name}
                  </Typography>
                ),
              )}
            </Stack>
          </Container>
        </Box>
      )}

      <CtaBand />

      {!!data?.faqs.length && (
        <Section tone="light">
          <Grid container spacing={6}>
            <Grid size={{ xs: 12, md: 4 }}>
              <Heading align="left" overline="SSS" title="Sıkça sorulan sorular" text="Aklınıza takılan başka bir soru varsa bizi arayın; ekibimiz memnuniyetle yanıtlar." light />
              <Button component={RouterLink} to="/sss" variant="outlined" endIcon={<ArrowForward />} sx={{ color: brand.ink, borderColor: 'rgba(0,0,0,.25)', mt: -2 }}>
                Tüm sorular
              </Button>
            </Grid>
            <Grid size={{ xs: 12, md: 8 }}>
              <FaqList faqs={data.faqs} light />
            </Grid>
          </Grid>
        </Section>
      )}

      {!!data?.posts.length && (
        <Section>
          <Heading overline="Blog" title="Lojistik rehberi" text="Taşımacılık süreçlerinizi kolaylaştıracak pratik bilgiler." />
          <Grid container spacing={3}>
            {data.posts.map((p, i) => (
              <Grid key={p.id} size={{ xs: 12, md: 4 }}>
                <Reveal delay={i * 90}>
                  <PostCard p={p} />
                </Reveal>
              </Grid>
            ))}
          </Grid>
        </Section>
      )}
    </>
  )
}

/** Sayısal değerler ekrana girince sayarak artar ("7/24" gibi metinler olduğu gibi kalır). */
function CountUp({ value }: { value: string }) {
  const target = /^\d+$/.test(value) ? parseInt(value, 10) : null
  const [n, setN] = useState(target === null ? value : '0')
  useEffect(() => {
    if (target === null || matchMedia('(prefers-reduced-motion: reduce)').matches) return setN(value)
    const start = performance.now()
    let raf = 0
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 1400)
      setN(Math.round(target * (1 - Math.pow(1 - p, 3))).toLocaleString('tr-TR'))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, value])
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
  const s = list[i % list.length]

  return (
    <Box component="section" aria-label="Öne çıkan" sx={{ position: 'relative', minHeight: { xs: 'auto', md: '100vh' }, display: 'flex', alignItems: 'center', pt: { xs: 14, md: 16 }, pb: { xs: 8, md: 10 }, overflow: 'hidden' }}>
      {list.map((sl, k) => {
        const img = mediaUrl(sl.imageId)
        return (
          <Box key={sl.id} aria-hidden sx={{ position: 'absolute', inset: 0, opacity: k === i % list.length ? 1 : 0, transition: 'opacity 1.2s ease' }}>
            {img ? (
              <>
                <Box component="img" src={img} alt="" fetchPriority={k === 0 ? 'high' : 'low'} sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transform: k === i % list.length ? 'scale(1.06)' : 'scale(1)', transition: 'transform 8s ease' }} />
                <Box sx={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(20,22,24,.95) 0%, rgba(20,22,24,.75) 45%, rgba(20,22,24,.35) 100%)' }} />
              </>
            ) : (
              <RoadBackdrop />
            )}
          </Box>
        )
      })}
      <Container sx={{ position: 'relative' }}>
        <Grid container spacing={{ xs: 5, md: 6 }} sx={{ alignItems: 'center' }}>
          <Grid size={{ xs: 12, md: 7 }}>
            <Box key={s.id} sx={{ animation: 'ktlFade .9s ease both', '@keyframes ktlFade': { from: { transform: 'translateY(14px)' }, to: { transform: 'none' } } }}>
              {s.eyebrow && (
                <Typography variant="overline" sx={{ color: brand.gold, display: 'inline-flex', alignItems: 'center', gap: 1.5 }}>
                  <Box component="span" sx={{ width: 34, height: '2px', bgcolor: 'currentColor' }} />
                  {s.eyebrow}
                </Typography>
              )}
              <Typography variant="h1" sx={{ fontSize: { xs: '2.4rem', sm: '3.1rem', md: '4rem' }, mt: 1.5 }}>
                {s.title}
              </Typography>
              {s.subtitle && <Typography sx={{ mt: 3, fontSize: { xs: '1.05rem', md: '1.25rem' }, color: brand.muted, lineHeight: 1.7, maxWidth: 620 }}>{s.subtitle}</Typography>}
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mt: 4.5 }}>
                {s.ctaText && s.ctaUrl && <CtaButton to={s.ctaUrl} label={s.ctaText} primary />}
                {s.cta2Text && s.cta2Url && <CtaButton to={s.cta2Url} label={s.cta2Text} />}
              </Stack>
              {list.length > 1 && (
                <Stack direction="row" spacing={1} sx={{ mt: 5 }} role="tablist" aria-label="Slaytlar">
                  {list.map((sl, k) => (
                    <Box
                      key={sl.id}
                      component="button"
                      role="tab"
                      aria-selected={k === i % list.length}
                      aria-label={`Slayt ${k + 1}`}
                      onClick={() => setI(k)}
                      sx={{ width: k === i % list.length ? 40 : 14, height: 6, border: 0, p: 0, borderRadius: 3, cursor: 'pointer', bgcolor: k === i % list.length ? brand.gold : 'rgba(255,255,255,.25)', transition: '.4s' }}
                    />
                  ))}
                </Stack>
              )}
            </Box>
          </Grid>
          <Grid size={{ xs: 12, md: 5 }}>
            <QuickPanel />
          </Grid>
        </Grid>
      </Container>
    </Box>
  )
}

function CtaButton({ to, label, primary }: { to: string; label: string; primary?: boolean }) {
  const external = /^https?:/.test(to)
  const common = primary ? { variant: 'contained' as const, endIcon: <ArrowForward /> } : { variant: 'outlined' as const, sx: { borderColor: 'rgba(255,255,255,.3)', color: brand.text } }
  return external ? (
    <Button href={to} target="_blank" rel="noopener" size="large" {...common}>
      {label}
    </Button>
  ) : (
    <Button component={RouterLink} to={to} size="large" {...common}>
      {label}
    </Button>
  )
}

/** Hero'daki hızlı panel: teklif başlat veya takip kodu sorgula (iki ana dönüşüm yolu ilk ekranda). */
function QuickPanel() {
  const site = useSite()
  const nav = useNavigate()
  const [tab, setTab] = useState<'quote' | 'track'>('quote')
  const [service, setService] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [code, setCode] = useState('')
  const go = (e: FormEvent) => {
    e.preventDefault()
    if (tab === 'track') nav(`/kargo-takip?kod=${encodeURIComponent(code.trim())}`)
    else nav(`/teklif-al?${new URLSearchParams({ hizmet: service, nereden: from, nereye: to })}`)
  }
  return (
    <Box>
      <Paper component="form" onSubmit={go} sx={{ p: { xs: 3, md: 4 }, borderRadius: 5, bgcolor: 'rgba(33,37,41,.86)', backdropFilter: 'blur(14px)', border: `1px solid ${brand.line}`, boxShadow: '0 40px 80px rgba(0,0,0,.45)' }}>
        <Stack direction="row" sx={{ mb: 3, p: 0.5, borderRadius: 99, bgcolor: 'rgba(0,0,0,.25)' }}>
          {(['quote', 'track'] as const).map((t) => (
            <Button key={t} type="button" onClick={() => setTab(t)} sx={{ flex: 1, borderRadius: 99, minHeight: 40, color: tab === t ? brand.ink : brand.text, background: tab === t ? brand.goldButton : 'transparent', '&:hover': { background: tab === t ? brand.goldButton : 'rgba(255,255,255,.05)' } }}>
              {t === 'quote' ? 'Hızlı Teklif' : 'Kargo Takip'}
            </Button>
          ))}
        </Stack>
        {tab === 'quote' ? (
          <Stack spacing={2}>
            <TextField select label="Hizmet" value={service} onChange={(e) => setService(e.target.value)}>
              {site.services.map((s) => (
                <MenuItem key={s.slug} value={s.title}>
                  {s.title}
                </MenuItem>
              ))}
            </TextField>
            <Stack direction="row" spacing={1.5}>
              <TextField label="Nereden" value={from} onChange={(e) => setFrom(e.target.value)} />
              <TextField label="Nereye" value={to} onChange={(e) => setTo(e.target.value)} />
            </Stack>
            <Button type="submit" variant="contained" size="large" endIcon={<ArrowForward />}>
              Fiyat Al
            </Button>
            <Typography variant="caption" sx={{ color: brand.muted, textAlign: 'center' }}>
              {site.get('quote.responseTime', 'Ücretsiz ve bağlayıcı değildir')}
            </Typography>
          </Stack>
        ) : (
          <Stack spacing={2}>
            <TextField
              label="Takip kodu"
              placeholder="ör. KTLAB12CD34"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              slotProps={{ input: { startAdornment: <InputAdornment position="start"><GpsFixed sx={{ color: brand.gold }} /></InputAdornment> } }}
            />
            <Button type="submit" variant="contained" size="large" disabled={code.trim().length < 6}>
              Sorgula
            </Button>
            <Typography variant="caption" sx={{ color: brand.muted, textAlign: 'center' }}>
              Takip kodu sevkiyat başladığında size iletilir.
            </Typography>
          </Stack>
        )}
      </Paper>
    </Box>
  )
}
