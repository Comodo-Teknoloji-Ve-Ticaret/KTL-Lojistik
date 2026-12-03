import { Button, Paper, Stack, Typography } from '@mui/material'
import { useEffect, useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { useSite } from '../SiteContext'
import { brand } from '../theme'

const KEY = 'ktl:consent'
type Choice = 'all' | 'necessary'

/** KVKK uyumlu çerez bildirimi: analitik (GA4/GTM/Meta Pixel) yalnız "Kabul et" sonrası yüklenir. */
export function CookieConsent() {
  const { get } = useSite()
  const [choice, setChoice] = useState<Choice | null>(() => {
    try {
      return localStorage.getItem(KEY) as Choice | null
    } catch {
      return 'necessary'
    }
  })
  const ga = get('analytics.gaId')
  const gtm = get('analytics.gtmId')
  const pixel = get('analytics.metaPixelId')
  const hasAnalytics = !!(ga || gtm || pixel)

  useEffect(() => {
    if (choice === 'all') loadAnalytics(ga, gtm, pixel)
  }, [choice, ga, gtm, pixel])

  useEffect(() => {
    const open = () => setChoice(null)
    window.addEventListener('ktl:cookies', open)
    return () => window.removeEventListener('ktl:cookies', open)
  }, [])

  if (choice || !hasAnalytics) return null
  const decide = (c: Choice) => {
    try {
      localStorage.setItem(KEY, c)
    } catch {
      /* yoksay */
    }
    setChoice(c)
  }
  return (
    <Paper
      role="dialog"
      aria-label="Çerez tercihleri"
      elevation={12}
      sx={{ position: 'fixed', zIndex: 1400, left: 16, right: 16, bottom: { xs: 84, md: 16 }, maxWidth: 560, p: 2.5, borderRadius: 3, border: `1px solid ${brand.line}`, bgcolor: '#fff', boxShadow: '0 20px 50px rgba(23,25,28,.2)' }}
    >
      <Typography variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.7 }}>
        {get('legal.cookieText')}{' '}
        <RouterLink to="/cerez-politikasi" style={{ color: brand.goldDeep, fontWeight: 600 }}>
          Çerez Politikası
        </RouterLink>
      </Typography>
      <Stack direction="row" spacing={1} sx={{ mt: 2, justifyContent: 'flex-end' }}>
        <Button size="small" color="inherit" onClick={() => decide('necessary')}>
          Yalnız zorunlu
        </Button>
        <Button size="small" variant="contained" onClick={() => decide('all')}>
          Kabul et
        </Button>
      </Stack>
    </Paper>
  )
}

let loaded = false
function loadAnalytics(ga: string, gtm: string, pixel: string) {
  if (loaded) return
  loaded = true
  const w = window as unknown as Record<string, unknown> & { dataLayer: unknown[] }
  w.dataLayer = w.dataLayer || []
  const add = (src: string) => {
    const s = document.createElement('script')
    s.async = true
    s.src = src
    document.head.appendChild(s)
  }
  if (gtm) {
    w.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' })
    add(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtm)}`)
  }
  if (ga) {
    // gtag kurulumu satır içi betik yerine burada (CSP: inline script yasak).
    w.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      w.dataLayer.push(arguments)
    }
    const gtag = w.gtag as (...a: unknown[]) => void
    gtag('js', new Date())
    gtag('config', ga, { anonymize_ip: true })
    add(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga)}`)
  }
  if (pixel) {
    const q: unknown[] = []
    const fbq = Object.assign((...a: unknown[]) => q.push(a), { queue: q, loaded: true, version: '2.0', push: (...a: unknown[]) => q.push(a) })
    w.fbq = fbq
    w._fbq = fbq
    fbq('init', pixel)
    fbq('track', 'PageView')
    add('https://connect.facebook.net/en_US/fbevents.js')
  }
}

export function openCookieSettings() {
  window.dispatchEvent(new Event('ktl:cookies'))
}

