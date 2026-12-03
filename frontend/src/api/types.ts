export type Role = 'Admin' | 'Editor' | 'Sales'
export type LeadType = 'Quote' | 'Contact' | 'Callback'
export type LeadStatus = 'New' | 'Contacted' | 'Offered' | 'Won' | 'Lost' | 'Spam'
export type ShipmentStatus = 'Received' | 'Preparing' | 'InTransit' | 'Customs' | 'OutForDelivery' | 'Delivered' | 'Cancelled'

export interface User {
  id: string
  userName: string
  fullName: string
  email: string | null
  role: Role
  isActive: boolean
  lastLoginAt: string | null
  lockoutEnd: string | null
  mustChangePassword: boolean
  twoFactorEnabled: boolean
  createdAt: string
}

export interface Paged<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}

export interface ContentBase {
  id: string
  createdAt: string
  updatedAt: string | null
  sortOrder: number
  isActive: boolean
}

export interface HeroSlide extends ContentBase {
  eyebrow: string | null
  title: string
  subtitle: string | null
  imageId: string | null
  ctaText: string | null
  ctaUrl: string | null
  cta2Text: string | null
  cta2Url: string | null
}

export interface Service extends ContentBase {
  slug: string
  title: string
  summary: string | null
  body: string | null
  icon: string | null
  imageId: string | null
  highlights: string | null
  isFeatured: boolean
  seoTitle: string | null
  seoDescription: string | null
}

export interface Stat extends ContentBase {
  label: string
  value: string
  suffix: string | null
  icon: string | null
}

export interface Feature extends ContentBase {
  title: string
  description: string | null
  icon: string | null
}
export type ProcessStep = Feature

export interface Testimonial extends ContentBase {
  name: string
  company: string | null
  text: string
  rating: number
  imageId: string | null
}

export interface ClientLogo extends ContentBase {
  name: string
  imageId: string | null
  url: string | null
}

export interface Faq extends ContentBase {
  question: string
  answer: string
  category: string | null
  serviceId: string | null
  showOnHome: boolean
}

export interface BlogPost extends ContentBase {
  slug: string
  title: string
  excerpt: string | null
  body: string | null
  coverId: string | null
  tags: string | null
  author: string | null
  publishedAt: string
  seoTitle: string | null
  seoDescription: string | null
}

export interface Page extends ContentBase {
  slug: string
  title: string
  subtitle: string | null
  body: string | null
  imageId: string | null
  showInFooter: boolean
  seoTitle: string | null
  seoDescription: string | null
}

export interface Branch extends ContentBase {
  name: string
  city: string | null
  address: string | null
  phone: string | null
  email: string | null
  latitude: number | null
  longitude: number | null
  workingHours: string | null
  isHeadquarters: boolean
}

export interface NavService {
  id: string
  slug: string
  title: string
  icon: string | null
  summary: string | null
  imageId: string | null
}

export interface PageLink {
  slug: string
  title: string
  showInFooter: boolean
}

export interface PostSummary {
  id: string
  slug: string
  title: string
  excerpt: string | null
  coverId: string | null
  publishedAt: string
  tags: string | null
  author: string | null
}

export interface SiteData {
  settings: Record<string, string | null>
  services: NavService[]
  branches: Branch[]
  pages: PageLink[]
}

export interface HomeData {
  slides: HeroSlide[]
  stats: Stat[]
  features: Feature[]
  steps: ProcessStep[]
  services: Service[]
  testimonials: Testimonial[]
  clients: ClientLogo[]
  faqs: Faq[]
  posts: PostSummary[]
}

export interface ServicePageData {
  service: Service
  faqs: Faq[]
  related: NavService[]
}

export interface PostPageData {
  post: BlogPost
  related: PostSummary[]
}

export interface ShipmentEvent {
  id: string
  status: ShipmentStatus
  location: string | null
  description: string | null
  occurredAt: string
}

export interface PublicShipment {
  trackingCode: string
  customerName: string
  origin: string | null
  destination: string | null
  status: ShipmentStatus
  estimatedDelivery: string | null
  events: ShipmentEvent[]
}

export interface Shipment extends PublicShipment {
  id: string
  cargoDescription: string | null
  internalNotes: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string | null
}

export interface Lead {
  id: string
  createdAt: string
  updatedAt: string | null
  type: LeadType
  status: LeadStatus
  fullName: string
  company: string | null
  phone: string | null
  email: string | null
  serviceName: string | null
  origin: string | null
  destination: string | null
  cargoType: string | null
  weight: string | null
  shipDate: string | null
  message: string | null
  consent: boolean
  marketingConsent: boolean
  ip: string | null
  userAgent: string | null
  utmSource: string | null
  utmMedium: string | null
  utmCampaign: string | null
  referrer: string | null
  landingPage: string | null
  notes: string | null
  assignedToId: string | null
}

export interface MediaItem {
  id: string
  fileName: string
  contentType: string
  size: number
  width: number
  height: number
  alt: string | null
  createdAt: string
  url: string
}

export interface CountItem {
  key: string
  count: number
}

export interface Dashboard {
  newLeads: number
  leadsLast30: number
  leadsWonLast30: number
  activeShipments: number
  services: number
  posts: number
  media: number
  leadsByStatus: CountItem[]
  leadsBySource: CountItem[]
  leadsByService: CountItem[]
  leadsPerDay: CountItem[]
  recentLeads: Lead[]
}

export interface AuditLog {
  id: number
  createdAt: string
  userId: string | null
  userName: string | null
  action: string
  entity: string | null
  entityId: string | null
  details: string | null
  ip: string | null
}

export const leadStatusLabel: Record<LeadStatus, string> = {
  New: 'Yeni',
  Contacted: 'Arandı',
  Offered: 'Teklif verildi',
  Won: 'Kazanıldı',
  Lost: 'Kaybedildi',
  Spam: 'Spam',
}
export const leadTypeLabel: Record<LeadType, string> = { Quote: 'Teklif', Contact: 'İletişim', Callback: 'Geri arama' }
export const shipmentStatusLabel: Record<ShipmentStatus, string> = {
  Received: 'Teslim alındı',
  Preparing: 'Hazırlanıyor',
  InTransit: 'Yolda',
  Customs: 'Gümrükte',
  OutForDelivery: 'Dağıtımda',
  Delivered: 'Teslim edildi',
  Cancelled: 'İptal',
}
export const roleLabel: Record<Role, string> = { Admin: 'Yönetici', Editor: 'Editör', Sales: 'Satış' }
