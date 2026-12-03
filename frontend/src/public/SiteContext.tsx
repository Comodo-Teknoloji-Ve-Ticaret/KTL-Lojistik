import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { api } from '../api/client'
import type { SiteData } from '../api/types'
import { bootSite } from '../shared/boot'

const Ctx = createContext<SiteData | null>(null)

export function SiteProvider({ children }: { children: ReactNode }) {
  const [site, setSite] = useState<SiteData | null>(() => bootSite() ?? null)
  useEffect(() => {
    if (!site) api.get<SiteData>('/public/site').then(setSite).catch(() => setSite({ settings: {}, services: [], branches: [], pages: [] }))
  }, [site])
  if (!site) return null
  return <Ctx.Provider value={site}>{children}</Ctx.Provider>
}

export function useSite() {
  const s = useContext(Ctx)
  if (!s) throw new Error('SiteProvider eksik')
  const get = (key: string, fallback = '') => s.settings[key] || fallback
  return { ...s, get, name: get('company.name', 'KTL Lojistik') }
}
