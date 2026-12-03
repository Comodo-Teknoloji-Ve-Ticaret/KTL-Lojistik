/** Satış raporları için kaynak bilgisi: ziyaretçinin ilk geldiği sayfa, yönlendiren site ve UTM etiketleri (oturum boyunca). */
const KEY = 'ktl:src'

export interface Attribution {
  utmSource?: string
  utmMedium?: string
  utmCampaign?: string
  referrer?: string
  landingPage?: string
}

export function captureAttribution() {
  try {
    if (sessionStorage.getItem(KEY)) return
    const q = new URLSearchParams(location.search)
    const ref = document.referrer && !document.referrer.startsWith(location.origin) ? document.referrer : undefined
    const a: Attribution = {
      utmSource: q.get('utm_source') ?? (q.get('gclid') ? 'google-ads' : undefined) ?? undefined,
      utmMedium: q.get('utm_medium') ?? undefined,
      utmCampaign: q.get('utm_campaign') ?? undefined,
      referrer: ref,
      landingPage: location.pathname + location.search,
    }
    sessionStorage.setItem(KEY, JSON.stringify(a))
  } catch {
    /* gizli sekme vb. */
  }
}

export function attribution(): Attribution {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? '{}') as Attribution
  } catch {
    return {}
  }
}

/** Analitik onayı verildiyse dönüşüm olayı gönder (Google Ads/GA4 ve Meta). */
export function trackConversion(name: string, params?: Record<string, unknown>) {
  const w = window as unknown as { gtag?: (...a: unknown[]) => void; fbq?: (...a: unknown[]) => void; dataLayer?: unknown[] }
  w.gtag?.('event', name, params)
  w.dataLayer?.push({ event: name, ...params })
  if (name === 'generate_lead') w.fbq?.('track', 'Lead')
}
