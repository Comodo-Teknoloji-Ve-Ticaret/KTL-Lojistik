const dateFmt = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })
const dateTimeFmt = new Intl.DateTimeFormat('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })

export const fmtDate = (s?: string | null) => (s ? dateFmt.format(new Date(s)) : '')
export const fmtDateTime = (s?: string | null) => (s ? dateTimeFmt.format(new Date(s)) : '')

/** +905321234567 → 0532 123 45 67 */
export function prettyPhone(p?: string | null) {
  if (!p) return ''
  const d = p.replace(/\D/g, '')
  if (d.length === 12 && d.startsWith('90')) return `0${d.slice(2, 5)} ${d.slice(5, 8)} ${d.slice(8, 10)} ${d.slice(10)}`
  return p
}

export const telHref = (p?: string | null) => (p ? `tel:${p.replace(/[^\d+]/g, '')}` : undefined)

export function waHref(p?: string | null, text?: string | null) {
  if (!p) return undefined
  const d = p.replace(/\D/g, '')
  return `https://wa.me/${d}${text ? `?text=${encodeURIComponent(text)}` : ''}`
}

export function slugify(s: string) {
  const map: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', İ: 'i', ö: 'o', ş: 's', ü: 'u', Ç: 'c', Ğ: 'g', Ö: 'o', Ş: 's', Ü: 'u' }
  return s
    .trim()
    .replace(/[çğıİöşüÇĞÖŞÜ]/g, (c) => map[c] ?? c)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120)
}

export const fileSize = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`)
