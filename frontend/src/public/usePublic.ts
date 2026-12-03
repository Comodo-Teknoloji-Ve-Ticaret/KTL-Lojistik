import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { api, ApiError } from '../api/client'
import { takeBootData } from '../shared/boot'

const cache = new Map<string, unknown>()

/** Herkese açık veri: önce sunucunun gömdüğü veri, sonra bellek önbelleği, yoksa API. */
export function usePublic<T>(path: string | null) {
  const location = useLocation()
  const [state, setState] = useState<{ data?: T; error?: ApiError; loading: boolean }>(() => {
    if (!path) return { loading: false }
    const boot = takeBootData<T>(location.pathname)
    if (boot !== undefined && boot !== null) {
      cache.set(path, boot)
      return { data: boot, loading: false }
    }
    const hit = cache.get(path) as T | undefined
    return hit ? { data: hit, loading: false } : { loading: true }
  })

  useEffect(() => {
    if (!path) return
    const hit = cache.get(path) as T | undefined
    if (hit) {
      setState({ data: hit, loading: false })
      return
    }
    let alive = true
    setState({ loading: true })
    api
      .get<T>(path)
      .then((d) => {
        cache.set(path, d)
        if (alive) setState({ data: d, loading: false })
      })
      .catch((e: ApiError) => alive && setState({ error: e, loading: false }))
    return () => {
      alive = false
    }
  }, [path])

  return state
}
