import { mediaUrl } from '../api/client'

/** Panelden görsel yüklenmemişse kullanılan örnek fotoğraflar (public/img, Unsplash lisanslı). */
const base = import.meta.env.BASE_URL.replace(/\/$/, '')
const img = (name: string) => `${base}/img/${name}.jpg`

export const IMG = {
  heroes: [img('ktl-custom'), img('ktl-ducato'), img('ktl-moto'), img('ktl-doblo')],
  /** Masaüstünde görselin sağ bölümde hangi kısmının görüneceği (araç logosu görünür alanın ortasına gelsin diye). */
  heroFocus: ['65% 50%', '59% 50%', '12% 50%', '90% 50%'],
  heroFocusMobile: ['66% 50%', '63% 50%', '29% 50%', '81% 50%'],
  /** "Neden KTL" bölümünde 2 sn'de bir dönen araç fotoğrafları (panelden araç görseli yüklenince onlar kullanılır). */
  fleet: [img('ktl-moto'), img('ktl-doblo'), img('ktl-custom'), img('ktl-ducato')],
  about: img('yol'),
  about2: img('teslim'),
  cta: img('gece-tir'),
  why: img('depolama'),
  page: img('yol'),
  quote: img('gece-tir'),
  track: img('hero-kamyon'),
  contact: img('hero-liman'),
  blog: img('depolama'),
  blogs: [img('parsiyel'), img('ktl-ducato'), img('teslim'), img('yurtici'), img('depolama'), img('yol')],
}

const SERVICE: Record<string, string> = {
  'yurt-ici-karayolu-tasimaciligi': img('yurtici'),
  'sanal-market-lojistigi': img('sanal-market'),
  'sehir-ici-ilac-tasimaciligi': img('ilac'),
  'moto-kurye-hizmetleri': img('ktl-moto'),
  'frigorifik-ve-standart-arac-hizmetleri': img('ktl-custom'),
  'parsiyel-tasimacilik': img('parsiyel'),
  'depolama-ve-stok-yonetimi': img('depolama'),
  'proje-ve-agir-yuk-tasimaciligi': img('proje'),
  'lojistik-danismanligi': img('danismanlik'),
}
const FALLBACK = [img('yurtici'), img('ktl-doblo'), img('parsiyel'), img('depolama'), img('proje'), img('yol')]

export function serviceImage(s: { slug: string; imageId?: string | null }, index = 0) {
  return mediaUrl(s.imageId) ?? SERVICE[s.slug] ?? FALLBACK[index % FALLBACK.length]
}

export const pick = (id: string | null | undefined, fallback: string) => mediaUrl(id) ?? fallback
