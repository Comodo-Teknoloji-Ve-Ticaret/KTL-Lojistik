import { useEffect } from 'react'
import { useSite } from './SiteContext'

/** Site içi gezinmede başlık ve açıklamayı günceller (ilk açılışta sunucu zaten doğru etiketleri yazar). */
export function useSeo(title?: string | null, description?: string | null, opts?: { absolute?: boolean }) {
  const { get, name } = useSite()
  useEffect(() => {
    if (!title) return
    document.title = opts?.absolute ? title : `${title}${get('seo.titleSuffix', ` | ${name}`)}`
    const desc = (description || get('seo.defaultDescription')).replace(/[#*[\]()>]/g, '').slice(0, 165)
    let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    if (!meta) {
      meta = document.createElement('meta')
      meta.name = 'description'
      document.head.appendChild(meta)
    }
    meta.content = desc
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (canonical) canonical.href = (get('seo.siteUrl') || location.origin).replace(/\/$/, '') + location.pathname
  }, [title, description, opts?.absolute, get, name])
}
