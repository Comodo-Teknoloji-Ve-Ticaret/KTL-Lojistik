import Save from '@mui/icons-material/Save'
import { Alert, Box, Button, Card, CardContent, FormControlLabel, Grid, LinearProgress, Stack, Switch, Tab, Tabs, TextField, Typography } from '@mui/material'
import { useEffect, useState } from 'react'
import { api, ApiError } from '../../api/client'
import { useAuth } from '../auth'
import { MediaField } from '../media'
import { useLoad, useNotify } from '../ui'

type Kind = 'text' | 'long' | 'media' | 'bool'
interface F { key: string; label: string; kind?: Kind; help?: string; half?: boolean }
interface S { title: string; help?: string; fields: F[] }

const SECTIONS: { tab: string; sections: S[] }[] = [
  {
    tab: 'Firma ve iletişim',
    sections: [
      {
        title: 'Firma',
        fields: [
          { key: 'company.name', label: 'Marka adı', half: true },
          { key: 'company.legalName', label: 'Ticari unvan', half: true, help: 'Footer ve yasal metinlerde.' },
          { key: 'company.slogan', label: 'Slogan' },
          { key: 'company.description', label: 'Kısa tanıtım', kind: 'long', help: 'Footer, arama motoru ve yapay zekâ özetlerinde kullanılır. 2-3 cümle.' },
          { key: 'company.foundedYear', label: 'Kuruluş yılı', half: true },
          { key: 'company.taxOffice', label: 'Vergi dairesi', half: true },
          { key: 'company.taxNumber', label: 'Vergi no (sitede gösterilmez)', half: true },
        ],
      },
      {
        title: 'Logo',
        help: 'Boş bırakırsanız kartvizitteki KTL logosu kullanılır. Yüklenecek logo şeffaf PNG/WebP olmalı, koyu zemine uygun (açık renk) olmalı.',
        fields: [{ key: 'brand.logoId', label: 'Logo (koyu zemin için)', kind: 'media' }],
      },
      {
        title: 'İletişim',
        help: 'Telefon ve adres; site, Google ve yapay zekâ asistanlarında birebir aynı görünmeli (yerel SEO).',
        fields: [
          { key: 'contact.phone', label: 'Telefon', half: true, help: 'ör. 0212 123 45 67' },
          { key: 'contact.phone2', label: 'İkinci telefon', half: true },
          { key: 'contact.whatsapp', label: 'WhatsApp numarası', half: true, help: 'ör. 0532 123 45 67' },
          { key: 'contact.email', label: 'E-posta', half: true },
          { key: 'contact.whatsappMessage', label: 'WhatsApp hazır mesajı' },
          { key: 'contact.address', label: 'Açık adres', kind: 'long' },
          { key: 'contact.district', label: 'İlçe', half: true },
          { key: 'contact.city', label: 'İl', half: true },
          { key: 'contact.postalCode', label: 'Posta kodu', half: true },
          { key: 'contact.hours', label: 'Çalışma saatleri', half: true },
          { key: 'contact.mapUrl', label: 'Google Haritalar bağlantısı', help: 'İşletme profilinizin paylaş bağlantısı.' },
        ],
      },
      {
        title: 'Sosyal medya',
        fields: [
          { key: 'social.instagram', label: 'Instagram', half: true },
          { key: 'social.linkedin', label: 'LinkedIn', half: true },
          { key: 'social.facebook', label: 'Facebook', half: true },
          { key: 'social.x', label: 'X (Twitter)', half: true },
          { key: 'social.youtube', label: 'YouTube', half: true },
        ],
      },
    ],
  },
  {
    tab: 'Ana sayfa metinleri',
    sections: [
      {
        title: 'Bölüm başlıkları',
        fields: [
          { key: 'home.servicesTitle', label: 'Hizmetler başlığı' },
          { key: 'home.servicesText', label: 'Hizmetler açıklaması', kind: 'long' },
          { key: 'home.featuresTitle', label: '"Neden biz" başlığı' },
          { key: 'home.featuresText', label: '"Neden biz" açıklaması', kind: 'long' },
          { key: 'home.processTitle', label: 'Süreç başlığı' },
        ],
      },
      {
        title: 'Hakkımızda bölümü',
        fields: [
          { key: 'home.aboutTitle', label: 'Başlık' },
          { key: 'home.aboutText', label: 'Metin', kind: 'long' },
          { key: 'home.aboutImageId', label: 'Görsel (dikey/kare, ekip veya filo fotoğrafı)', kind: 'media' },
        ],
      },
      {
        title: 'Teklif çağrısı bandı',
        fields: [
          { key: 'home.ctaTitle', label: 'Başlık' },
          { key: 'home.ctaText', label: 'Metin', kind: 'long' },
          { key: 'home.ctaImageId', label: 'Arka plan görseli', kind: 'media' },
        ],
      },
      {
        title: 'Teklif sayfası',
        fields: [
          { key: 'quote.title', label: 'Başlık' },
          { key: 'quote.text', label: 'Açıklama', kind: 'long' },
          { key: 'quote.responseTime', label: 'Dönüş süresi vaadi', help: 'ör. Mesai saatlerinde 2 saat içinde dönüş' },
          { key: 'quote.successText', label: 'Gönderim sonrası mesaj', kind: 'long' },
        ],
      },
    ],
  },
  {
    tab: 'SEO ve yapay zekâ',
    sections: [
      {
        title: 'Genel SEO',
        fields: [
          { key: 'seo.siteUrl', label: 'Site adresi', help: 'ör. https://www.ktllojistik.com — canonical ve site haritası için ZORUNLU.' },
          { key: 'seo.defaultTitle', label: 'Ana sayfa başlığı', help: '60 karakter civarı. Marka + ana hizmet + bölge.' },
          { key: 'seo.titleSuffix', label: 'Diğer sayfa başlıklarının sonu', help: 'ör. " | KTL Lojistik"' },
          { key: 'seo.defaultDescription', label: 'Ana sayfa açıklaması', kind: 'long', help: '150-160 karakter.' },
          { key: 'seo.keywords', label: 'Anahtar kelimeler', kind: 'long' },
          { key: 'seo.ogImageId', label: 'Paylaşım görseli (WhatsApp, LinkedIn önizlemesi)', kind: 'media', help: '1200×630 px.' },
        ],
      },
      {
        title: 'Yerel SEO (GEO)',
        help: 'Harita ve "yakınımdaki lojistik firması" aramaları için. Koordinatı Google Haritalar\'da konuma sağ tıklayarak alabilirsiniz.',
        fields: [
          { key: 'geo.region', label: 'Bölge kodu', half: true, help: 'ör. TR-34 (İstanbul)' },
          { key: 'geo.placename', label: 'Yer adı', half: true, help: 'ör. İstanbul' },
          { key: 'geo.latitude', label: 'Enlem', half: true },
          { key: 'geo.longitude', label: 'Boylam', half: true },
          { key: 'geo.areaServed', label: 'Hizmet verilen bölgeler', kind: 'long' },
        ],
      },
      {
        title: 'Yapay zekâ arama motorları (GEO)',
        help: 'Site; ChatGPT, Gemini, Perplexity ve Claude gibi asistanlar için /llms.txt özeti ve JavaScript\'siz okunabilir sayfalar sunar. Kapatırsanız bu botlar robots.txt ile engellenir.',
        fields: [{ key: 'seo.allowAiCrawlers', label: 'Yapay zekâ tarayıcılarına izin ver', kind: 'bool' }],
      },
      {
        title: 'Arama motoru doğrulama kodları',
        help: 'Search Console vb. "HTML etiketi" yöntemindeki content="..." değerini yapıştırın.',
        fields: [
          { key: 'seo.googleVerification', label: 'Google Search Console', half: true },
          { key: 'seo.bingVerification', label: 'Bing Webmaster', half: true },
          { key: 'seo.yandexVerification', label: 'Yandex Webmaster', half: true },
        ],
      },
    ],
  },
  {
    tab: 'Pazarlama ve bildirim',
    sections: [
      {
        title: 'Analitik ve reklam izleme',
        help: 'Ziyaretçi çerez onayı verdiğinde yüklenir (KVKK). Teklif formu gönderimi "generate_lead" dönüşümü olarak raporlanır.',
        fields: [
          { key: 'analytics.gaId', label: 'Google Analytics 4 ölçüm kimliği', half: true, help: 'G-XXXXXXX' },
          { key: 'analytics.gtmId', label: 'Google Tag Manager', half: true, help: 'GTM-XXXXXX' },
          { key: 'analytics.metaPixelId', label: 'Meta (Facebook/Instagram) Pixel', half: true },
        ],
      },
      {
        title: 'Yeni talep bildirimi',
        help: 'Yeni teklif talebinde e-posta gönderilecek adresler (virgülle). Sunucuda SMTP ayarı yapılmış olmalı.',
        fields: [{ key: 'notify.leadEmails', label: 'Bildirim e-postaları' }],
      },
      {
        title: 'Yasal',
        fields: [
          { key: 'legal.kvkkPageSlug', label: 'KVKK sayfasının kısa adı', help: 'Formlardaki onay bağlantısı.' },
          { key: 'legal.cookieText', label: 'Çerez bildirimi metni', kind: 'long' },
        ],
      },
    ],
  },
]

export default function SettingsPage() {
  const notify = useNotify()
  const { can } = useAuth()
  const readOnly = !can('Admin')
  const { data, loading } = useLoad(() => api.get<Record<string, string | null>>('/admin/settings'))
  const [vals, setVals] = useState<Record<string, string | null>>({})
  const [errors, setErrors] = useState<Record<string, string[]>>({})
  const [tab, setTab] = useState(0)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (data) setVals(data)
  }, [data])
  const set = (k: string, v: string | null) => setVals((s) => ({ ...s, [k]: v }))

  async function save() {
    setBusy(true)
    setErrors({})
    try {
      setVals(await api.put<Record<string, string | null>>('/admin/settings', { values: vals }))
      notify.ok('Ayarlar kaydedildi.')
    } catch (e) {
      setErrors((e as ApiError).errors ?? {})
      notify.error(e)
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <LinearProgress />
  return (
    <Box sx={{ pb: 10 }}>
      {readOnly && <Alert severity="info" sx={{ mb: 2 }}>Ayarları yalnız yöneticiler değiştirebilir.</Alert>}
      <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" sx={{ mb: 2 }}>
        {SECTIONS.map((s) => <Tab key={s.tab} label={s.tab} />)}
      </Tabs>
      <Stack spacing={2}>
        {SECTIONS[tab].sections.map((sec) => (
          <Card key={sec.title}>
            <CardContent>
              <Typography variant="h6" sx={{ fontSize: 16 }}>{sec.title}</Typography>
              {sec.help && <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>{sec.help}</Typography>}
              <Grid container spacing={2} sx={{ mt: sec.help ? 0 : 1 }}>
                {sec.fields.map((f) => (
                  <Grid key={f.key} size={{ xs: 12, md: f.half ? 6 : 12 }}>
                    {f.kind === 'media' ? (
                      <MediaField label={f.label} value={vals[f.key] ?? null} onChange={(v) => set(f.key, v)} help={f.help} />
                    ) : f.kind === 'bool' ? (
                      <FormControlLabel control={<Switch checked={vals[f.key] !== 'false'} onChange={(e) => set(f.key, e.target.checked ? 'true' : 'false')} disabled={readOnly} />} label={f.label} />
                    ) : (
                      <TextField
                        label={f.label}
                        value={vals[f.key] ?? ''}
                        onChange={(e) => set(f.key, e.target.value)}
                        multiline={f.kind === 'long'}
                        minRows={f.kind === 'long' ? 2 : undefined}
                        helperText={errors[f.key]?.[0] ?? f.help}
                        error={!!errors[f.key]}
                        disabled={readOnly}
                      />
                    )}
                  </Grid>
                ))}
              </Grid>
            </CardContent>
          </Card>
        ))}
      </Stack>
      {!readOnly && (
        <Box sx={{ position: 'fixed', bottom: 24, right: 24, zIndex: 10 }}>
          <Button variant="contained" size="large" startIcon={<Save />} onClick={save} disabled={busy} sx={{ boxShadow: 6 }}>
            {busy ? 'Kaydediliyor…' : 'Kaydet'}
          </Button>
        </Box>
      )}
    </Box>
  )
}
