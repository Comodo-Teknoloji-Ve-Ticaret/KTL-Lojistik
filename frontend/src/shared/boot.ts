import type { SiteData } from '../api/types'

/** Sunucunun sayfaya gömdüğü ilk veri (<script id="__ktl" type="application/json">): ilk açılışta ek istek gerekmez. */
interface Boot {
  site?: SiteData
  path?: string
  data?: unknown
}

let boot: Boot | null = null
function read(): Boot {
  if (boot) return boot
  try {
    const el = document.getElementById('__ktl')
    boot = el?.textContent ? (JSON.parse(el.textContent) as Boot) : {}
  } catch {
    boot = {}
  }
  return boot
}

export const bootSite = () => read().site

/** Yalnız ilk açılan sayfa için bir kez kullanılır. */
export function takeBootData<T>(path: string): T | undefined {
  const b = read()
  if (b.data === undefined || b.path === undefined) return undefined
  const norm = (p: string) => (p.length > 1 ? p.replace(/\/$/, '') : p)
  if (norm(b.path).toLowerCase() !== norm(path).toLowerCase()) return undefined
  const d = b.data as T
  b.data = undefined
  return d ?? undefined
}
