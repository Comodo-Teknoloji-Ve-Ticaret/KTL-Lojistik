import ArrowBack from '@mui/icons-material/ArrowBack'
import ArrowForward from '@mui/icons-material/ArrowForward'
import CheckCircle from '@mui/icons-material/CheckCircle'
import Lock from '@mui/icons-material/Lock'
import MailOutline from '@mui/icons-material/MailOutline'
import WhatsApp from '@mui/icons-material/WhatsApp'
import { Alert, Box, Button, Checkbox, FormControlLabel, Grid, LinearProgress, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { useMemo, useRef, useState, type FormEvent } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { api, ApiError } from '../../api/client'
import type { LeadType } from '../../api/types'
import { waHref } from '../../shared/format'
import { useSite } from '../SiteContext'
import { brand } from '../theme'
import { attribution, trackConversion } from '../tracking'

interface Values {
  serviceName: string
  cargoType: string
  weight: string
  origin: string
  destination: string
  shipDate: string
  fullName: string
  company: string
  phone: string
  email: string
  message: string
  consent: boolean
  marketingConsent: boolean
  website: string
}

const CARGO = ['Genel kargo / paletli', 'Koli / parça yük', 'Makine / ekipman', 'Gıda', 'Tekstil', 'Mobilya', 'Yapı malzemesi', 'Kimyasal (ADR)', 'Diğer']

/**
 * Teklif formu. "full": 3 adımlı sihirbaz (teklif sayfası); "compact": tek ekran (hizmet sayfaları, ana sayfa).
 * Bot koruması: görünmez tuzak alanı + formun açık kalma süresi. KVKK onayı zorunlu, pazarlama izni ayrı ve isteğe bağlı.
 */
export function QuoteForm({ variant = 'full', defaults, type = 'Quote', onDone }: {
  variant?: 'full' | 'compact' | 'contact'
  defaults?: Partial<Values>
  type?: LeadType
  onDone?: () => void
}) {
  const site = useSite()
  const started = useRef(Date.now())
  const [step, setStep] = useState(0)
  const [v, setV] = useState<Values>({
    serviceName: '', cargoType: '', weight: '', origin: '', destination: '', shipDate: '', fullName: '', company: '',
    phone: '', email: '', message: '', consent: false, marketingConsent: false, website: '', ...defaults,
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<false | 'mail' | 'wa'>(false)
  const set = (k: keyof Values) => (e: { target: { value: string; checked?: boolean } }) =>
    setV((s) => ({ ...s, [k]: typeof s[k] === 'boolean' ? !!e.target.checked : e.target.value }))
  const services = useMemo(() => [...site.services.map((s) => s.title), 'Diğer / emin değilim'], [site.services])
  const kvkk = site.get('legal.kvkkPageSlug', 'kvkk-aydinlatma-metni')
  const isContact = variant === 'contact'
  const waNumber = site.get('contact.whatsapp')

  const payload = (via: 'mail' | 'wa') => ({
    type: isContact ? 'Contact' : type,
    ...v,
    message: via === 'wa' ? `[WhatsApp ile gönderildi] ${v.message}`.trim() : v.message,
    shipDate: v.shipDate || null,
    elapsedMs: Date.now() - started.current,
    ...attribution(),
  })

  /** Form bilgilerini okunur bir WhatsApp mesajına çevirir. */
  function waText() {
    const rows: [string, string][] = [
      ['Hizmet', v.serviceName], ['Yük türü', v.cargoType], ['Ağırlık / hacim', v.weight], ['Nereden', v.origin], ['Nereye', v.destination],
      ['Yükleme tarihi', v.shipDate], ['Ad Soyad', v.fullName], ['Firma', v.company], ['Telefon', v.phone], ['E-posta', v.email], ['Not', v.message],
    ]
    const head = isContact ? 'Merhaba, web sitenizden yazıyorum.' : 'Merhaba, web sitenizden fiyat teklifi almak istiyorum.'
    return [head, '', ...rows.filter(([, x]) => x.trim()).map(([k, x]) => `*${k}:* ${x.trim()}`)].join('\n')
  }

  /** WhatsApp ile gönder: sohbet hemen açılır (açılır pencere engellenmesin diye tıklama anında), talep panele de kaydedilir. */
  function sendWhatsApp() {
    if (!validate(['fullName', 'phone', 'email', 'consent', 'origin', 'message'])) return
    window.open(waHref(waNumber, waText())!, '_blank', 'noopener')
    api.post('/public/leads', payload('wa')).catch(() => {})
    trackConversion('generate_lead', { lead_type: isContact ? 'contact' : 'quote', service: v.serviceName, channel: 'whatsapp' })
    setDone('wa')
    onDone?.()
  }

  function validate(fields: (keyof Values)[]) {
    const e: Record<string, string> = {}
    for (const f of fields) {
      if (f === 'fullName' && v.fullName.trim().length < 3) e.fullName = 'Adınızı ve soyadınızı yazın.'
      if (f === 'phone' && !v.phone.trim() && !v.email.trim()) e.phone = 'Telefon veya e-posta girin.'
      if (f === 'phone' && v.phone.trim() && v.phone.replace(/\D/g, '').length < 10) e.phone = 'Telefon numarası eksik görünüyor.'
      if (f === 'email' && v.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) e.email = 'E-posta adresi geçersiz.'
      if (f === 'origin' && !isContact && variant !== 'full' && !v.origin.trim()) e.origin = 'Çıkış noktası gerekli.'
      if (f === 'consent' && !v.consent) e.consent = 'Devam etmek için onay gerekli.'
      if (f === 'message' && isContact && v.message.trim().length < 5) e.message = 'Mesajınızı yazın.'
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function submit(e?: FormEvent) {
    e?.preventDefault()
    if (!validate(['fullName', 'phone', 'email', 'consent', 'origin', 'message'])) return
    setBusy(true)
    setError(null)
    try {
      await api.post('/public/leads', payload('mail'))
      trackConversion('generate_lead', { lead_type: isContact ? 'contact' : 'quote', service: v.serviceName, channel: 'email' })
      setDone('mail')
      onDone?.()
    } catch (err) {
      const ae = err as ApiError
      setError(ae.message)
      if (ae.errors) setErrors(Object.fromEntries(Object.entries(ae.errors).map(([k, m]) => [k.charAt(0).toLowerCase() + k.slice(1), m[0]])))
    } finally {
      setBusy(false)
    }
  }

  if (done)
    return (
      <Box sx={{ textAlign: 'center', py: 4 }} role="status">
        <CheckCircle sx={{ fontSize: 64, color: 'success.main' }} />
        <Typography variant="h5" sx={{ mt: 2 }}>
          Teşekkürler, {v.fullName.split(' ')[0]}!
        </Typography>
        <Typography sx={{ mt: 1, color: 'text.secondary', maxWidth: 420, mx: 'auto' }}>
          {done === 'wa'
            ? 'WhatsApp sohbeti açıldı; mesajı göndermeniz yeterli. Talebiniz kayıt altına alındı, en kısa sürede dönüş yapacağız.'
            : site.get('quote.successText', 'Talebiniz bize ulaştı. En kısa sürede dönüş yapacağız.')}
        </Typography>
        {waNumber && (
          <Button
            sx={{ mt: 3 }}
            variant="outlined"
            startIcon={<WhatsApp />}
            href={done === 'wa' ? waHref(waNumber, waText())! : waHref(waNumber, `Merhaba, web sitenizden ${isContact ? 'mesaj' : 'teklif talebi'} gönderdim. Adım: ${v.fullName}`)!}
            target="_blank"
            rel="noopener"
          >
            {done === 'wa' ? 'WhatsApp açılmadıysa tıklayın' : "WhatsApp'tan hızlandırın"}
          </Button>
        )}
      </Box>
    )

  const field = (k: keyof Values, label: string, props: Record<string, unknown> = {}) => (
    <TextField
      label={label}
      name={k}
      value={v[k] as string}
      onChange={set(k)}
      error={!!errors[k]}
      helperText={errors[k]}
      {...props}
    />
  )

  const serviceField = field('serviceName', 'Hizmet', {
    select: true,
    children: services.map((s) => (
      <MenuItem key={s} value={s}>
        {s}
      </MenuItem>
    )),
  })

  const contactFields = (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, sm: 6 }}>{field('fullName', 'Ad Soyad *', { autoComplete: 'name' })}</Grid>
      <Grid size={{ xs: 12, sm: 6 }}>{field('company', 'Firma', { autoComplete: 'organization' })}</Grid>
      <Grid size={{ xs: 12, sm: 6 }}>{field('phone', 'Telefon *', { type: 'tel', autoComplete: 'tel', inputMode: 'tel', placeholder: '05xx xxx xx xx' })}</Grid>
      <Grid size={{ xs: 12, sm: 6 }}>{field('email', 'E-posta', { type: 'email', autoComplete: 'email' })}</Grid>
    </Grid>
  )

  const consents = (
    <Stack sx={{ mt: 1 }}>
      <FormControlLabel
        control={<Checkbox checked={v.consent} onChange={set('consent')} />}
        label={
          <Typography variant="body2" sx={{ color: errors.consent ? 'error.main' : 'text.secondary' }}>
            <RouterLink to={`/${kvkk}`} target="_blank" style={{ color: brand.goldDeep, fontWeight: 600 }}>
              KVKK Aydınlatma Metni
            </RouterLink>
            'ni okudum, talebim için iletişime geçilmesini onaylıyorum. *
          </Typography>
        }
      />
      <FormControlLabel
        control={<Checkbox checked={v.marketingConsent} onChange={set('marketingConsent')} />}
        label={<Typography variant="body2" sx={{ color: 'text.secondary' }}>Kampanya ve bilgilendirmelerden haberdar olmak istiyorum (isteğe bağlı).</Typography>}
      />
    </Stack>
  )

  // Bot tuzağı: ekran okuyucu ve klavyeden gizli.
  const honeypot = (
    <Box aria-hidden sx={{ position: 'absolute', left: -9999, width: 1, height: 1, overflow: 'hidden' }}>
      <input tabIndex={-1} autoComplete="off" name="website" value={v.website} onChange={set('website')} />
    </Box>
  )

  // İki gönderim yolu: e-posta (talep sunucuya kaydedilir, ekibe e-posta bildirimi gider) ve WhatsApp (hazır mesajla sohbet açılır).
  const submitButton = (label: string) => (
    <Stack direction={{ xs: 'column', sm: variant === 'full' ? 'row' : 'column' }} spacing={1.25} sx={{ width: variant === 'full' ? 'auto' : '100%' }}>
      <Button type="submit" variant="contained" size="large" disabled={busy} startIcon={<MailOutline />} fullWidth={variant !== 'full'}>
        {busy ? 'Gönderiliyor…' : label}
      </Button>
      {waNumber && (
        <Button
          type="button"
          variant="contained"
          size="large"
          disabled={busy}
          onClick={sendWhatsApp}
          startIcon={<WhatsApp />}
          fullWidth={variant !== 'full'}
          sx={{ bgcolor: '#1F8F4E', color: '#fff', backgroundImage: 'none', '&:hover': { bgcolor: '#187A42', backgroundImage: 'none' } }}
        >
          WhatsApp ile Gönder
        </Button>
      )}
    </Stack>
  )

  if (variant === 'compact' || isContact)
    return (
      <Box component="form" onSubmit={submit} noValidate sx={{ position: 'relative' }}>
        {honeypot}
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Stack spacing={2}>
          {field('fullName', 'Ad Soyad *', { autoComplete: 'name', size: 'small' })}
          {field('phone', 'Telefon *', { type: 'tel', autoComplete: 'tel', inputMode: 'tel', size: 'small' })}
          {isContact ? (
            <>
              {field('email', 'E-posta', { type: 'email', autoComplete: 'email', size: 'small' })}
              {field('message', 'Mesajınız *', { multiline: true, minRows: 4 })}
            </>
          ) : (
            <>
              <Stack direction="row" spacing={1.5}>
                {field('origin', 'Nereden *', { size: 'small' })}
                {field('destination', 'Nereye', { size: 'small' })}
              </Stack>
              {!defaults?.serviceName && serviceField}
              {field('message', 'Yük bilgisi (ör. 4 palet, 2 ton)', { size: 'small', multiline: true, minRows: 2 })}
            </>
          )}
        </Stack>
        {consents}
        <Box sx={{ mt: 2 }}>{submitButton('E-posta ile Gönder')}</Box>
        <Typography variant="caption" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 1.5, color: 'text.secondary' }}>
          <Lock sx={{ fontSize: 14 }} /> Bilgileriniz yalnızca teklif için kullanılır.
        </Typography>
      </Box>
    )

  // ---- 3 adımlı sihirbaz ----
  const steps = ['Yük bilgisi', 'Güzergâh', 'İletişim']
  const next = () => setStep((s) => Math.min(s + 1, 2))
  return (
    <Box component="form" onSubmit={(e) => (step < 2 ? (e.preventDefault(), next()) : submit(e))} noValidate sx={{ position: 'relative' }}>
      {honeypot}
      <Stack direction="row" spacing={1} sx={{ mb: 1 }}>
        {steps.map((s, i) => (
          <Typography key={s} variant="body2" sx={{ flex: 1, fontFamily: 'Lexend', fontWeight: 500, fontSize: 14, color: i <= step ? brand.goldDeep : 'text.secondary' }}>
            {i + 1}. {s}
          </Typography>
        ))}
      </Stack>
      <LinearProgress variant="determinate" value={((step + 1) / 3) * 100} sx={{ mb: 3.5, height: 6, borderRadius: 3, bgcolor: brand.goldSoft, '& .MuiLinearProgress-bar': { background: brand.goldButton } }} aria-label="Form ilerlemesi" />
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {step === 0 && (
        <Grid container spacing={2}>
          <Grid size={12}>{serviceField}</Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            {field('cargoType', 'Yük türü', {
              select: true,
              children: CARGO.map((c) => (
                <MenuItem key={c} value={c}>
                  {c}
                </MenuItem>
              )),
            })}
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>{field('weight', 'Ağırlık / hacim / palet', { placeholder: 'ör. 6 palet, 3.500 kg' })}</Grid>
          <Grid size={12}>{field('message', 'Eklemek istedikleriniz', { multiline: true, minRows: 3, placeholder: 'Ölçüler, özel koşullar (soğuk zincir, ADR, gabari dışı) vb.' })}</Grid>
        </Grid>
      )}
      {step === 1 && (
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6 }}>{field('origin', 'Çıkış (il / ülke)', { placeholder: 'ör. İstanbul, Hadımköy' })}</Grid>
          <Grid size={{ xs: 12, sm: 6 }}>{field('destination', 'Varış (il / ülke)', { placeholder: 'ör. Almanya, Köln' })}</Grid>
          <Grid size={{ xs: 12, sm: 6 }}>{field('shipDate', 'Planlanan yükleme tarihi', { type: 'date', slotProps: { inputLabel: { shrink: true } } })}</Grid>
        </Grid>
      )}
      {step === 2 && (
        <>
          {contactFields}
          {consents}
        </>
      )}

      <Stack direction="row" spacing={2} sx={{ mt: 3, justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Button onClick={() => setStep((s) => s - 1)} disabled={step === 0} startIcon={<ArrowBack />} color="inherit">
          Geri
        </Button>
        {step < 2 ? (
          <Button type="submit" variant="contained" endIcon={<ArrowForward />}>
            Devam
          </Button>
        ) : (
          submitButton('E-posta ile Gönder')
        )}
      </Stack>
    </Box>
  )
}
