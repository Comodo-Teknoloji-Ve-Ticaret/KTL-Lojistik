/**
 * GitHub Pages demosu için tarayıcı içi API taklidi. Gerçek .NET API ile aynı uç noktaları cevaplar;
 * veriler localStorage'da (yalnız bu tarayıcıda) tutulur. Başlangıç içeriği backend ile aynı dosyadan gelir: content/seed.json.
 */
import seed from '../../../content/seed.json'
import { ApiError, setDemoMediaResolver } from '../api/client'
import type { Lead, Shipment, ShipmentStatus, User } from '../api/types'

const KEY = 'ktl-demo:v1'
const SESSION = 'ktl-demo:session'
type Row = Record<string, unknown> & { id: string; sortOrder: number; isActive: boolean; createdAt: string }
interface Media { id: string; fileName: string; contentType: string; size: number; width: number; height: number; alt: string | null; createdAt: string; data: string }
interface Db {
  settings: Record<string, string | null>
  content: Record<string, Row[]>
  leads: Lead[]
  shipments: Shipment[]
  media: Media[]
}

const uid = () => crypto.randomUUID()
const now = () => new Date().toISOString()
const CONTENT = ['slides', 'services', 'stats', 'features', 'steps', 'testimonials', 'clients', 'faqs', 'posts', 'pages', 'branches', 'redirects']

function initial(): Db {
  const row = (o: Record<string, unknown>, i: number): Row => ({ id: uid(), sortOrder: i + 1, isActive: true, createdAt: now(), updatedAt: null, ...o })
  const services = seed.services.map((s, i) => row({ imageId: null, isFeatured: true, ...s }, i))
  const t = Date.now()
  return {
    settings: { ...seed.settings, 'contact.phone': '+902120000000', 'contact.whatsapp': '+905000000000', 'contact.email': 'info@ornek.com' },
    content: {
      slides: seed.slides.map((s, i) => row({ imageId: null, ...s }, i)),
      services,
      stats: seed.stats.map(row),
      features: seed.features.map(row),
      steps: seed.steps.map(row),
      testimonials: [],
      clients: [],
      faqs: seed.faqs.map((f, i) => row({ question: f.question, answer: f.answer, category: f.category, showOnHome: true, serviceId: services.find((s) => s.slug === (f as { serviceSlug?: string }).serviceSlug)?.id ?? null }, i)),
      posts: seed.posts.map((p, i) => row({ ...p, coverId: null, publishedAt: new Date(t - p.daysAgo * 864e5).toISOString() }, i)),
      pages: seed.pages.map((p, i) => row({ imageId: null, ...p }, i)),
      branches: [],
      redirects: [],
    },
    leads: [
      {
        id: uid(), createdAt: new Date(t - 2 * 36e5).toISOString(), updatedAt: null, type: 'Quote', status: 'New', fullName: 'Ayşe Demir', company: 'Örnek Mobilya',
        phone: '+905551112233', email: 'ayse@example.com', serviceName: 'Parsiyel Taşımacılık', origin: 'Bursa', destination: 'İzmir', cargoType: 'Mobilya',
        weight: '3 palet', shipDate: null, message: 'Haftalık düzenli sevkiyat için fiyat almak istiyoruz.', consent: true, marketingConsent: false, ip: null,
        userAgent: null, utmSource: 'google', utmMedium: null, utmCampaign: null, referrer: null, landingPage: '/', notes: null, assignedToId: null,
      },
    ],
    shipments: [
      {
        id: uid(), trackingCode: 'KTLDEMO2026', customerName: 'Örnek Tekstil A.Ş.', origin: 'İstanbul', destination: 'Ankara', status: 'InTransit',
        estimatedDelivery: new Date(t + 864e5).toISOString(), cargoDescription: '12 palet', internalNotes: null, isActive: true, createdAt: now(), updatedAt: null,
        events: [
          { id: uid(), status: 'InTransit', location: 'Bolu', description: 'Araç yolda.', occurredAt: new Date(t - 3 * 36e5).toISOString() },
          { id: uid(), status: 'Received', location: 'İstanbul', description: 'Yük teslim alındı.', occurredAt: new Date(t - 26 * 36e5).toISOString() },
        ],
      },
    ],
    media: [],
  }
}

let db: Db = load()
function load(): Db {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as Db
  } catch {
    /* bozuk veri: sıfırla */
  }
  return initial()
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(db))
  } catch {
    throw new ApiError(507, 'Demo depolama alanı doldu (tarayıcı sınırı). Bazı görselleri silin.')
  }
}
setDemoMediaResolver((id) => db.media.find((m) => m.id === id)?.data)

const admin: User = {
  id: 'demo-admin', userName: 'admin', fullName: 'Demo Yönetici', email: null, role: 'Admin', isActive: true, lastLoginAt: now(), lockoutEnd: null,
  mustChangePassword: false, twoFactorEnabled: false, createdAt: now(),
}
const token = () => ({ accessToken: 'demo', expiresAt: new Date(Date.now() + 9e5).toISOString(), user: admin })
const authed = () => sessionStorage.getItem(SESSION) === '1'
const fail = (status: number, msg: string): never => {
  throw new ApiError(status, msg)
}
const active = (k: string) => db.content[k].filter((r) => r.isActive).sort((a, b) => a.sortOrder - b.sortOrder)
const nav = (s: Row) => ({ id: s.id, slug: s.slug, title: s.title, icon: s.icon, summary: s.summary, imageId: s.imageId })
const postSum = (p: Row) => ({ id: p.id, slug: p.slug, title: p.title, excerpt: p.excerpt, coverId: p.coverId, publishedAt: p.publishedAt, tags: p.tags, author: p.author })
const posts = () => active('posts').filter((p) => String(p.publishedAt) <= now()).sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)))
const slugify = (s: string) =>
  s.toLocaleLowerCase('tr').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const mask = (n: string) => n.split(' ').filter(Boolean).map((w) => (w.length <= 2 ? w[0] + '*' : w.slice(0, 2) + '*'.repeat(Math.min(w.length - 2, 5)))).join(' ')
const paged = <T,>(items: T[], page = 1, size = 25) => ({ items: items.slice((page - 1) * size, page * size), total: items.length, page, pageSize: size })

export async function mockRequest(method: string, fullPath: string, body?: unknown): Promise<unknown> {
  await new Promise((r) => setTimeout(r, 120))
  const [path, query = ''] = fullPath.split('?')
  const q = new URLSearchParams(query)
  const seg = path.split('/').filter(Boolean)
  const b = (body ?? {}) as Record<string, unknown>
  const M = method.toUpperCase()

  // ---------- Kimlik ----------
  if (seg[0] === 'auth') {
    if (seg[1] === 'login' && !seg[2]) {
      if (String(b.userName).toLowerCase() === 'admin' && b.password === 'KtlAdmin2026!') {
        sessionStorage.setItem(SESSION, '1')
        return token()
      }
      return fail(401, 'Kullanıcı adı veya şifre hatalı. (Demo: admin / KtlAdmin2026!)')
    }
    if (seg[1] === 'refresh') return authed() ? token() : fail(401, 'Oturum yok')
    if (seg[1] === 'logout') return sessionStorage.removeItem(SESSION)
    if (seg[1] === 'me') return admin
    return fail(400, 'Bu işlem demo sürümde kapalı (şifre ve iki adımlı doğrulama gerçek sunucuda çalışır).')
  }

  // ---------- Herkese açık ----------
  if (seg[0] === 'public') {
    const s = db.settings
    switch (seg[1]) {
      case 'site':
        return { settings: s, services: active('services').map(nav), branches: active('branches'), pages: active('pages').map((p) => ({ slug: p.slug, title: p.title, showInFooter: p.showInFooter })) }
      case 'home':
        return {
          slides: active('slides'), stats: active('stats'), features: active('features'), steps: active('steps'), services: active('services').filter((x) => x.isFeatured),
          testimonials: active('testimonials'), clients: active('clients'), faqs: active('faqs').filter((f) => f.showOnHome).slice(0, 8), posts: posts().slice(0, 3).map(postSum),
        }
      case 'services': {
        if (!seg[2]) return active('services')
        const sv = active('services').find((x) => x.slug === seg[2]) ?? fail(404, 'Hizmet bulunamadı.')
        return { service: sv, faqs: active('faqs').filter((f) => f.serviceId === sv.id), related: active('services').filter((x) => x.id !== sv.id).slice(0, 3).map(nav) }
      }
      case 'posts': {
        if (!seg[2]) return paged(posts().map(postSum), Number(q.get('page')) || 1, 9)
        const p = posts().find((x) => x.slug === seg[2]) ?? fail(404, 'Yazı bulunamadı.')
        return { post: p, related: posts().filter((x) => x.id !== p.id).slice(0, 3).map(postSum) }
      }
      case 'pages':
        return active('pages').find((x) => x.slug === seg[2]) ?? fail(404, 'Sayfa bulunamadı.')
      case 'faqs':
        return active('faqs')
      case 'track': {
        const code = decodeURIComponent(seg[2] ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '')
        const sh = db.shipments.find((x) => x.trackingCode === code && x.isActive) ?? fail(404, 'Bu takip koduna ait sevkiyat bulunamadı.')
        return { ...sh, customerName: mask(sh.customerName) }
      }
      case 'leads': {
        if (!b.consent) fail(400, 'Devam etmek için KVKK aydınlatma metnini onaylayın.')
        if (!b.phone && !b.email) fail(400, 'Size ulaşabilmemiz için telefon veya e-posta girin.')
        db.leads.unshift({ ...(b as unknown as Lead), id: uid(), createdAt: now(), updatedAt: null, status: 'New', notes: null, assignedToId: null, ip: null, userAgent: navigator.userAgent })
        save()
        return { ok: true }
      }
    }
  }

  // ---------- Panel ----------
  if (seg[0] !== 'admin') return fail(404, 'Uç nokta bulunamadı.')
  if (!authed()) return fail(401, 'Oturum geçersiz.')
  const [, res, id, sub, subId] = seg

  if (res === 'dashboard') {
    const since = Date.now() - 30 * 864e5
    const recent = db.leads.filter((l) => Date.parse(l.createdAt) >= since && l.status !== 'Spam')
    const count = (f: (l: Lead) => string) => Object.entries(recent.reduce<Record<string, number>>((a, l) => ((a[f(l)] = (a[f(l)] ?? 0) + 1), a), {})).map(([key, c]) => ({ key, count: c }))
    return {
      newLeads: db.leads.filter((l) => l.status === 'New').length, leadsLast30: recent.length, leadsWonLast30: recent.filter((l) => l.status === 'Won').length,
      activeShipments: db.shipments.filter((s) => !['Delivered', 'Cancelled'].includes(s.status)).length, services: active('services').length, posts: active('posts').length, media: db.media.length,
      leadsByStatus: [], leadsBySource: count((l) => l.utmSource ?? 'doğrudan'), leadsByService: count((l) => l.serviceName ?? 'Belirtilmedi'),
      leadsPerDay: Array.from({ length: 30 }, (_, i) => {
        const d = new Date(Date.now() - (29 - i) * 864e5).toISOString().slice(0, 10)
        return { key: d, count: recent.filter((l) => l.createdAt.slice(0, 10) === d).length }
      }),
      recentLeads: db.leads.slice(0, 8),
    }
  }
  if (res === 'settings') {
    if (M === 'PUT') {
      db.settings = { ...db.settings, ...(b.values as Record<string, string | null>) }
      save()
    }
    return db.settings
  }
  if (res === 'team') return [{ id: admin.id, fullName: admin.fullName }]
  if (res === 'users') return M === 'GET' ? [admin] : fail(400, 'Kullanıcı yönetimi demo sürümde kapalı.')
  if (res === 'audit') return paged([], 1, 50)

  if (res === 'media') {
    if (M === 'GET') {
      const term = (q.get('q') ?? '').toLocaleLowerCase('tr')
      const list = db.media.filter((m) => !term || `${m.fileName} ${m.alt}`.toLocaleLowerCase('tr').includes(term)).map(({ data, ...m }) => ({ ...m, url: data }))
      return paged(list, 1, 200)
    }
    if (M === 'POST') {
      const fd = body as FormData
      const file = fd.get('file') as File
      const data = await new Promise<string>((r) => {
        const fr = new FileReader()
        fr.onload = () => r(String(fr.result))
        fr.readAsDataURL(file)
      })
      const m: Media = { id: uid(), fileName: file.name, contentType: file.type, size: file.size, width: Number(fd.get('width')), height: Number(fd.get('height')), alt: (fd.get('alt') as string) ?? null, createdAt: now(), data }
      db.media.unshift(m)
      save()
      return { ...m, url: data }
    }
    const m = db.media.find((x) => x.id === id) ?? fail(404, 'Görsel bulunamadı.')
    if (M === 'PUT') m.alt = (b.alt as string) ?? null
    if (M === 'DELETE') db.media = db.media.filter((x) => x.id !== id)
    save()
    return M === 'DELETE' ? undefined : { ...m, url: m.data }
  }

  if (res === 'leads') {
    if (id === 'export') {
      const rows = db.leads.map((l) => [l.createdAt, l.status, l.fullName, l.company, l.phone, l.email, l.serviceName, l.origin, l.destination, l.message].map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';'))
      return new Blob(['﻿' + ['Tarih;Durum;Ad;Firma;Telefon;E-posta;Hizmet;Çıkış;Varış;Mesaj', ...rows].join('\n')], { type: 'text/csv' })
    }
    if (M === 'GET') {
      const st = q.get('status')
      const term = (q.get('q') ?? '').toLocaleLowerCase('tr')
      const list = db.leads.filter((l) => (st ? l.status === st : l.status !== 'Spam') && (!term || JSON.stringify(l).toLocaleLowerCase('tr').includes(term)))
      return paged(list, Number(q.get('page')) || 1, Number(q.get('pageSize')) || 25)
    }
    const l = db.leads.find((x) => x.id === id) ?? fail(404, 'Talep bulunamadı.')
    if (M === 'DELETE') db.leads = db.leads.filter((x) => x.id !== id)
    else Object.assign(l, { status: b.status, notes: b.notes, assignedToId: b.assignedToId, updatedAt: now() })
    save()
    return M === 'DELETE' ? undefined : l
  }

  if (res === 'shipments') {
    if (M === 'GET' && !id) {
      const term = (q.get('q') ?? '').toLocaleLowerCase('tr')
      return paged(db.shipments.filter((s) => !term || JSON.stringify(s).toLocaleLowerCase('tr').includes(term)), Number(q.get('page')) || 1, 25)
    }
    if (M === 'POST' && !id) {
      const code = String(b.trackingCode || 'KTL' + Math.random().toString(36).slice(2, 10).toUpperCase())
      const s: Shipment = { ...(b as unknown as Shipment), id: uid(), trackingCode: code, createdAt: now(), updatedAt: null, events: [{ id: uid(), status: b.status as ShipmentStatus, location: (b.origin as string) ?? null, description: null, occurredAt: now() }] }
      if (!s.customerName) fail(400, 'Müşteri zorunludur.')
      db.shipments.unshift(s)
      save()
      return s
    }
    const s = db.shipments.find((x) => x.id === id) ?? fail(404, 'Sevkiyat bulunamadı.')
    if (sub === 'events') {
      if (M === 'POST') {
        s.events.unshift({ id: uid(), status: b.status as ShipmentStatus, location: (b.location as string) || null, description: (b.description as string) || null, occurredAt: now() })
        s.status = b.status as ShipmentStatus
      } else s.events = s.events.filter((e) => e.id !== subId)
    } else if (M === 'PUT') Object.assign(s, b, { id: s.id, events: s.events, updatedAt: now() })
    else if (M === 'DELETE') db.shipments = db.shipments.filter((x) => x.id !== id)
    save()
    return M === 'DELETE' && !sub ? undefined : s
  }

  if (CONTENT.includes(res)) {
    const list = db.content[res]
    if (id === 'reorder') {
      const ids = b.ids as string[]
      list.forEach((r) => (r.sortOrder = ids.indexOf(r.id) + 1))
      save()
      return undefined
    }
    if (M === 'GET' && !id) return [...list].sort((a, b2) => (res === 'posts' ? String(b2.publishedAt).localeCompare(String(a.publishedAt)) : a.sortOrder - b2.sortOrder))
    if (M === 'POST') {
      const r: Row = { ...b, id: uid(), createdAt: now(), sortOrder: list.length + 1, isActive: b.isActive !== false } as Row
      if ('slug' in r || res === 'services' || res === 'posts' || res === 'pages') r.slug = slugify(String(r.slug || r.title || ''))
      list.push(r)
      save()
      return r
    }
    const r = list.find((x) => x.id === id) ?? fail(404, 'Kayıt bulunamadı.')
    if (M === 'PUT') {
      Object.assign(r, b, { id: r.id, createdAt: r.createdAt, updatedAt: now() })
      if (typeof r.slug === 'string') r.slug = slugify(String(r.slug || r.title || ''))
    }
    if (M === 'DELETE') db.content[res] = list.filter((x) => x.id !== id)
    save()
    return M === 'DELETE' ? undefined : r
  }
  return fail(404, 'Uç nokta bulunamadı.')
}
