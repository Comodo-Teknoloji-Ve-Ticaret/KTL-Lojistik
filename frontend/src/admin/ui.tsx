import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Snackbar, Typography } from '@mui/material'
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { ApiError } from '../api/client'

// ---------- Bildirimler ----------
type Severity = 'success' | 'error' | 'info' | 'warning'
const NotifyCtx = createContext<(msg: string, sev?: Severity) => void>(() => {})

export function NotifierProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ msg: string; sev: Severity; key: number } | null>(null)
  const notify = useCallback((msg: string, sev: Severity = 'success') => setState({ msg, sev, key: Date.now() }), [])
  return (
    <NotifyCtx.Provider value={notify}>
      {children}
      <Snackbar key={state?.key} open={!!state} autoHideDuration={state?.sev === 'error' ? 7000 : 3500} onClose={() => setState(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity={state?.sev} variant="filled" onClose={() => setState(null)} sx={{ minWidth: 300 }}>
          {state?.msg}
        </Alert>
      </Snackbar>
    </NotifyCtx.Provider>
  )
}

export function useNotify() {
  const notify = useContext(NotifyCtx)
  return {
    ok: (m: string) => notify(m, 'success'),
    info: (m: string) => notify(m, 'info'),
    error: (e: unknown) => notify(e instanceof ApiError || e instanceof Error ? e.message : String(e), 'error'),
  }
}

// ---------- Onay penceresi ----------
interface ConfirmOpts {
  title: string
  text?: ReactNode
  confirm?: string
  danger?: boolean
}
const ConfirmCtx = createContext<(o: ConfirmOpts) => Promise<boolean>>(async () => false)

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [opts, setOpts] = useState<ConfirmOpts | null>(null)
  const resolver = useRef<(v: boolean) => void>(() => {})
  const ask = useCallback((o: ConfirmOpts) => {
    setOpts(o)
    return new Promise<boolean>((r) => (resolver.current = r))
  }, [])
  const close = (v: boolean) => {
    resolver.current(v)
    setOpts(null)
  }
  return (
    <ConfirmCtx.Provider value={ask}>
      {children}
      <Dialog open={!!opts} onClose={() => close(false)} maxWidth="xs" fullWidth>
        <DialogTitle>{opts?.title}</DialogTitle>
        {opts?.text && (
          <DialogContent>
            <Typography color="text.secondary">{opts.text}</Typography>
          </DialogContent>
        )}
        <DialogActions>
          <Button onClick={() => close(false)}>Vazgeç</Button>
          <Button variant="contained" color={opts?.danger ? 'error' : 'primary'} onClick={() => close(true)} autoFocus>
            {opts?.confirm ?? 'Onayla'}
          </Button>
        </DialogActions>
      </Dialog>
    </ConfirmCtx.Provider>
  )
}

export const useConfirm = () => useContext(ConfirmCtx)

// ---------- Veri yükleme ----------
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | undefined>()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)
  useEffect(() => {
    let alive = true
    setLoading(true)
    fn()
      .then((d) => alive && (setData(d), setError(null)))
      .catch((e) => alive && setError(e instanceof Error ? e.message : String(e)))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick])
  return { data, setData, loading, error, reload: () => setTick((t) => t + 1) }
}
