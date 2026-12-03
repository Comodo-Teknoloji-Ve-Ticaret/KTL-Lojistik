import { mediaUrl } from '../api/client'

/** Panelden görsel yüklenmemişse kullanılan örnek fotoğraflar (public/img, Unsplash lisanslı). */
const base = import.meta.env.BASE_URL.replace(/\/$/, '')
const img = (name: string) => `${base}/img/${name}.jpg`

export const IMG = {
  heroes: [img('hero-kamyon'), img('hero-liman'), img('hero-depo')],
  about: img('yol'),
  about2: img('teslim'),
  cta: img('gece-tir'),
  why: img('depolama'),
  page: img('yol'),
  quote: img('gece-tir'),
  track: img('hero-kamyon'),
  contact: img('hero-liman'),
  blog: img('depolama'),
  blogs: [img('parsiyel'), img('uluslararasi'), img('teslim'), img('yurtici'), img('depolama'), img('yol')],
}

const SERVICE: Record<string, string> = {
  'yurt-ici-karayolu-tasimaciligi': img('yurtici'),
  'uluslararasi-tasimacilik': img('uluslararasi'),
  'parsiyel-tasimacilik': img('parsiyel'),
  'depolama-ve-stok-yonetimi': img('depolama'),
  'proje-ve-agir-yuk-tasimaciligi': img('proje'),
  'lojistik-danismanligi': img('danismanlik'),
}
const FALLBACK = [img('yurtici'), img('uluslararasi'), img('parsiyel'), img('depolama'), img('proje'), img('yol')]

export function serviceImage(s: { slug: string; imageId?: string | null }, index = 0) {
  return mediaUrl(s.imageId) ?? SERVICE[s.slug] ?? FALLBACK[index % FALLBACK.length]
}

export const pick = (id: string | null | undefined, fallback: string) => mediaUrl(id) ?? fallback
