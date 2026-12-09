import { Chip, Rating, Stack } from '@mui/material'
import type { BlogPost, Branch, ClientLogo, Faq, Feature, HeroSlide, Page, ProcessStep, Service, Stat, Testimonial } from '../../api/types'
import type { ContentBase } from '../../api/types'
import { fmtDate } from '../../shared/format'
import { Icon } from '../../shared/icons'
import type { ResourceDef } from './CrudPage'
import { Strong, Thumb } from './CrudPage'

export const siteUrl = (p: string) => import.meta.env.BASE_URL.replace(/\/$/, '') + p

/** Hizmet seçimi (SSS → hizmet bağlantısı) için panelde yüklenen hizmet listesi. */
let serviceOptions: { value: string; label: string }[] = []
export const setServiceOptions = (s: Service[]) => (serviceOptions = s.map((x) => ({ value: x.id, label: x.title })))

const seoFields = (prefix: string) => [{ key: 'seo', label: 'SEO', type: 'seo' as const, prefix }]

export const slides: ResourceDef<HeroSlide> = {
  path: '/slides',
  title: 'Ana sayfa slaytları',
  singular: 'Slayt',
  intro: 'Ana sayfanın en üstündeki büyük alan. Görsel önerisi: en az 1920×1080, yatay, karanlık tonlu veya sol tarafı sade fotoğraf. Görsel seçilmezse marka arka planı kullanılır.',
  sortable: true,
  columns: [
    { header: 'Görsel', render: (r) => <Thumb id={r.imageId} />, width: 90 },
    { header: 'Başlık', render: (r) => <Strong sub={r.subtitle}>{r.title}</Strong> },
  ],
  fields: [
    { key: 'imageId', label: 'Arka plan görseli', type: 'image', help: 'Yatay, en az 1920 px genişlik.' },
    { key: 'eyebrow', label: 'Üst etiket', max: 80, help: 'Başlığın üstündeki küçük altın yazı.' },
    { key: 'title', label: 'Başlık', required: true, max: 160 },
    { key: 'subtitle', label: 'Alt metin', type: 'textarea', max: 400 },
    { key: 'ctaText', label: 'Ana düğme yazısı', half: true },
    { key: 'ctaUrl', label: 'Ana düğme adresi', half: true, help: 'ör. /teklif-al' },
    { key: 'cta2Text', label: 'İkinci düğme yazısı', half: true },
    { key: 'cta2Url', label: 'İkinci düğme adresi', half: true },
  ],
  defaults: { title: '', ctaText: 'Ücretsiz Teklif Al', ctaUrl: '/teklif-al' },
}

export const services: ResourceDef<Service> = {
  path: '/services',
  title: 'Hizmetler',
  singular: 'Hizmet',
  intro: 'Her hizmetin kendi sayfası olur (/hizmetler/kisa-ad). Arama motorlarında üst sıralar için her hizmete en az 300 kelimelik açıklama ve özgün SEO başlığı yazın.',
  sortable: true,
  columns: [
    { header: '', render: (r) => (r.imageId ? <Thumb id={r.imageId} /> : <Icon name={r.icon} color="primary" />), width: 80 },
    { header: 'Hizmet', render: (r) => <Strong sub={r.summary}>{r.title}</Strong> },
    { header: 'Ana sayfada', render: (r) => (r.isFeatured ? <Chip size="small" label="Evet" color="primary" variant="outlined" /> : '—'), width: 110 },
  ],
  fields: [
    { key: 'title', label: 'Hizmet adı', required: true, max: 120, half: true },
    { key: 'slug', label: 'Adres (kısa ad)', type: 'slug', from: 'title', prefix: '/hizmetler/', half: true },
    { key: 'icon', label: 'Simge', type: 'icon', half: true },
    { key: 'isFeatured', label: 'Ana sayfada göster', type: 'switch', half: true },
    { key: 'summary', label: 'Kısa özet', type: 'textarea', max: 400, help: 'Kartlarda ve menüde görünür.' },
    { key: 'imageId', label: 'Görsel', type: 'image', help: 'Yatay, 16:9 önerilir. Seçilmezse simge gösterilir.' },
    { key: 'highlights', label: 'Öne çıkan maddeler', type: 'lines' },
    { key: 'body', label: 'Detaylı açıklama', type: 'markdown' },
    ...seoFields('/hizmetler/'),
  ],
  defaults: { title: '', slug: '', icon: 'LocalShipping', isFeatured: true },
  preview: (r) => siteUrl(`/hizmetler/${r.slug}`),
}

export const stats: ResourceDef<Stat> = {
  path: '/stats',
  title: 'Rakamlar',
  singular: 'Rakam',
  intro: 'Slaytın altındaki rakam bandı. Yalnız doğrulanabilir, gerçek rakamlar kullanın (ör. araç sayısı, kuruluş yılı, teslim edilen sevkiyat).',
  sortable: true,
  columns: [
    { header: '', render: (r) => <Icon name={r.icon} color="primary" />, width: 60 },
    { header: 'Değer', render: (r) => <b>{r.value}{r.suffix}</b>, width: 120 },
    { header: 'Etiket', render: (r) => r.label },
  ],
  fields: [
    { key: 'value', label: 'Değer', required: true, half: true, help: 'Sayı ise sayarak artar (ör. 81). Yüzde için işaret sayıdan önce yazılır: %99.' },
    { key: 'suffix', label: 'Son ek', half: true, help: 'ör. +, saat' },
    { key: 'label', label: 'Etiket', required: true, max: 80 },
    { key: 'icon', label: 'Simge', type: 'icon' },
  ],
  defaults: { label: '', value: '' },
}

export const features: ResourceDef<Feature> = {
  path: '/features',
  title: 'Neden biz?',
  singular: 'Madde',
  sortable: true,
  columns: [
    { header: '', render: (r) => <Icon name={r.icon} color="primary" />, width: 60 },
    { header: 'Madde', render: (r) => <Strong sub={r.description}>{r.title}</Strong> },
  ],
  fields: [
    { key: 'title', label: 'Başlık', required: true, max: 100 },
    { key: 'description', label: 'Açıklama', type: 'textarea', max: 400 },
    { key: 'icon', label: 'Simge', type: 'icon' },
  ],
  defaults: { title: '', icon: 'VerifiedUser' },
}

export const steps: ResourceDef<ProcessStep> = {
  ...(features as unknown as ResourceDef<ProcessStep>),
  path: '/steps',
  title: 'Çalışma adımları',
  singular: 'Adım',
  intro: 'Ana sayfadaki "nasıl çalışıyoruz" bölümü. 3-5 adım idealdir.',
}

export const testimonials: ResourceDef<Testimonial> = {
  path: '/testimonials',
  title: 'Müşteri yorumları',
  singular: 'Yorum',
  intro: 'Yalnızca gerçek müşterilerden, izin alınarak yayınlanan yorumları ekleyin. Hiç yorum yoksa bölüm sitede gizlenir.',
  sortable: true,
  columns: [
    { header: 'Müşteri', render: (r) => <Strong sub={r.company}>{r.name}</Strong>, width: 220 },
    { header: 'Yorum', render: (r) => <Strong sub={<Rating value={r.rating} size="small" readOnly />}>{r.text.slice(0, 90)}…</Strong> },
  ],
  fields: [
    { key: 'name', label: 'Ad Soyad', required: true, half: true },
    { key: 'company', label: 'Firma / unvan', half: true },
    { key: 'text', label: 'Yorum', type: 'textarea', required: true, max: 1000 },
    { key: 'rating', label: 'Puan (1-5)', type: 'number' },
    { key: 'imageId', label: 'Fotoğraf (isteğe bağlı)', type: 'image' },
  ],
  defaults: { name: '', text: '', rating: 5 },
}

export const clients: ResourceDef<ClientLogo> = {
  path: '/clients',
  title: 'Referans logoları',
  singular: 'Referans',
  intro: 'Bize güvenen firmalar bandı. Logoların kullanım izni olduğundan emin olun. PNG/WebP, şeffaf arka plan önerilir.',
  sortable: true,
  columns: [
    { header: 'Logo', render: (r) => <Thumb id={r.imageId} />, width: 90 },
    { header: 'Firma', render: (r) => <Strong sub={r.url}>{r.name}</Strong> },
  ],
  fields: [
    { key: 'name', label: 'Firma adı', required: true },
    { key: 'imageId', label: 'Logo', type: 'image' },
    { key: 'url', label: 'Web sitesi (isteğe bağlı)' },
  ],
  defaults: { name: '' },
}

export const faqs: ResourceDef<Faq> = {
  path: '/faqs',
  title: 'Sıkça sorulan sorular',
  singular: 'Soru',
  intro: 'SSS hem Google\'da zengin sonuç (FAQ) hem de ChatGPT/Gemini gibi yapay zekâ asistanlarının sizi doğru tanıtması için en etkili içeriktir. Müşterilerin gerçekten sorduğu soruları ekleyin.',
  sortable: true,
  columns: [
    { header: 'Soru', render: (r) => <Strong sub={r.answer}>{r.question}</Strong> },
    { header: 'Kategori', render: (r) => r.category ?? '—', width: 130 },
    {
      header: 'Gösterim',
      render: (r) => (
        <Stack direction="row" spacing={0.5}>
          {r.showOnHome && <Chip size="small" label="Ana sayfa" />}
          {r.serviceId && <Chip size="small" label="Hizmet" variant="outlined" />}
        </Stack>
      ),
      width: 170,
    },
  ],
  fields: [
    { key: 'question', label: 'Soru', required: true, max: 250 },
    { key: 'answer', label: 'Cevap', type: 'textarea', required: true, max: 3000 },
    { key: 'category', label: 'Kategori', half: true, help: 'ör. Fiyatlandırma, Taşıma' },
    { key: 'serviceId', label: 'İlgili hizmet', type: 'select', half: true, options: () => serviceOptions, help: 'Seçilirse o hizmetin sayfasında da görünür.' },
    { key: 'showOnHome', label: 'Ana sayfada göster', type: 'switch' },
  ],
  defaults: { question: '', answer: '', showOnHome: true },
}

export const posts: ResourceDef<BlogPost> = {
  path: '/posts',
  title: 'Blog yazıları',
  singular: 'Yazı',
  intro: 'Düzenli blog yazısı organik trafik için en güçlü araçtır. Müşterilerin aradığı soruları başlık yapın (ör. "Parsiyel taşıma fiyatı nasıl hesaplanır?"). Gelecek tarihli yazılar o gün otomatik yayına girer.',
  columns: [
    { header: 'Kapak', render: (r) => <Thumb id={r.coverId} />, width: 90 },
    { header: 'Başlık', render: (r) => <Strong sub={r.excerpt}>{r.title}</Strong> },
    { header: 'Yayın tarihi', render: (r) => fmtDate(r.publishedAt), width: 140 },
  ],
  fields: [
    { key: 'title', label: 'Başlık', required: true, max: 160 },
    { key: 'slug', label: 'Adres (kısa ad)', type: 'slug', from: 'title', prefix: '/blog/', half: true },
    { key: 'publishedAt', label: 'Yayın tarihi', type: 'date', half: true },
    { key: 'excerpt', label: 'Özet', type: 'textarea', max: 400 },
    { key: 'coverId', label: 'Kapak görseli', type: 'image' },
    { key: 'body', label: 'İçerik', type: 'markdown' },
    { key: 'tags', label: 'Etiketler', half: true, help: 'Virgülle ayırın.' },
    { key: 'author', label: 'Yazar', half: true },
    ...seoFields('/blog/'),
  ],
  defaults: { title: '', slug: '', author: 'KTL Lojistik', publishedAt: new Date().toISOString() },
  preview: (r) => siteUrl(`/blog/${r.slug}`),
}

export const pages: ResourceDef<Page> = {
  path: '/pages',
  title: 'Sayfalar',
  singular: 'Sayfa',
  intro: 'Hakkımızda, KVKK, Çerez Politikası gibi sabit sayfalar. Yeni sayfa eklediğinizde adresi site.com/kisa-ad olur. KVKK metnini bir hukukçuya kontrol ettirin.',
  sortable: true,
  columns: [
    { header: 'Sayfa', render: (r) => <Strong sub={`/${r.slug}`}>{r.title}</Strong> },
    { header: 'Alt menüde', render: (r) => (r.showInFooter ? 'Evet' : '—'), width: 120 },
  ],
  fields: [
    { key: 'title', label: 'Başlık', required: true, half: true },
    { key: 'slug', label: 'Adres', type: 'slug', from: 'title', prefix: '/', half: true },
    { key: 'subtitle', label: 'Alt başlık', max: 300 },
    { key: 'imageId', label: 'Görsel', type: 'image' },
    { key: 'body', label: 'İçerik', type: 'markdown' },
    { key: 'showInFooter', label: 'Alt menüde (footer) göster', type: 'switch' },
    ...seoFields('/'),
  ],
  defaults: { title: '', slug: '', showInFooter: true },
  preview: (r) => siteUrl(`/${r.slug}`),
}

export const branches: ResourceDef<Branch> = {
  path: '/branches',
  title: 'Şubeler / ofisler',
  singular: 'Şube',
  intro: 'İletişim sayfasında ve arama motorlarına gönderilen işletme bilgisinde (yerel SEO) kullanılır. Adresi Google İşletme Profilinizle birebir aynı yazın.',
  sortable: true,
  columns: [
    { header: 'Şube', render: (r) => <Strong sub={r.address}>{r.name}{r.isHeadquarters ? ' (Merkez)' : ''}</Strong> },
    { header: 'Telefon', render: (r) => r.phone ?? '—', width: 170 },
  ],
  fields: [
    { key: 'name', label: 'Şube adı', required: true, half: true },
    { key: 'city', label: 'İl', half: true },
    { key: 'address', label: 'Açık adres', type: 'textarea' },
    { key: 'phone', label: 'Telefon', half: true },
    { key: 'email', label: 'E-posta', half: true },
    { key: 'latitude', label: 'Enlem', type: 'number', half: true, help: 'Google Haritalar\'da konuma sağ tıklayıp kopyalayın.' },
    { key: 'longitude', label: 'Boylam', type: 'number', half: true },
    { key: 'workingHours', label: 'Çalışma saatleri' },
    { key: 'isHeadquarters', label: 'Genel merkez', type: 'switch' },
  ],
  defaults: { name: '' },
}

export interface RedirectRow extends ContentBase {
  fromPath: string
  toPath: string
  isPermanent: boolean
  hits: number
}
export const redirects: ResourceDef<RedirectRow> = {
  path: '/redirects',
  title: 'Yönlendirmeler (301)',
  singular: 'Yönlendirme',
  intro: 'Eski sitenizden veya adresi değişen sayfalardan gelen ziyaretçileri ve Google sıralamasını yeni adrese taşır. Eski sitenin önemli adreslerini buraya ekleyin.',
  columns: [
    { header: 'Eski adres', render: (r) => <code>{r.fromPath}</code> },
    { header: 'Yeni adres', render: (r) => <code>{r.toPath}</code> },
    { header: 'Tür', render: (r) => (r.isPermanent ? '301 kalıcı' : '302 geçici'), width: 110 },
    { header: 'Kullanım', render: (r) => r.hits, width: 90 },
  ],
  fields: [
    { key: 'fromPath', label: 'Eski adres', required: true, help: 'ör. /hizmetlerimiz.html' },
    { key: 'toPath', label: 'Yeni adres', required: true, help: 'ör. /hizmetler' },
    { key: 'isPermanent', label: 'Kalıcı (301)', type: 'switch' },
  ],
  defaults: { fromPath: '', toPath: '', isPermanent: true },
}
