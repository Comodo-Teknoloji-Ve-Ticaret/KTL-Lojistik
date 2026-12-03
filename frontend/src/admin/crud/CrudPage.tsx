import Add from '@mui/icons-material/Add'
import ArrowDownward from '@mui/icons-material/ArrowDownward'
import ArrowUpward from '@mui/icons-material/ArrowUpward'
import Delete from '@mui/icons-material/Delete'
import Edit from '@mui/icons-material/Edit'
import OpenInNew from '@mui/icons-material/OpenInNew'
import {
  Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid, IconButton, LinearProgress, Paper, Stack, Switch, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, TextField, Tooltip, Typography, useMediaQuery, useTheme,
} from '@mui/material'
import { useMemo, useState, type ReactNode } from 'react'
import { api, ApiError, mediaUrl } from '../../api/client'
import type { ContentBase } from '../../api/types'
import { useConfirm, useLoad, useNotify } from '../ui'
import { FieldEditor, type FieldDef } from './fields'

export interface Column<T> {
  header: string
  render: (row: T) => ReactNode
  width?: number | string
}

export interface ResourceDef<T extends ContentBase = ContentBase> {
  path: string
  title: string
  singular: string
  intro?: string
  columns: Column<T>[]
  fields: FieldDef[]
  defaults: Partial<T>
  /** Kayıt sırası sitede gösterim sırasıdır (yukarı/aşağı ok). */
  sortable?: boolean
  preview?: (row: T) => string | null
  search?: (row: T) => string
}

type Rec = Record<string, unknown> & ContentBase

export function CrudPage<T extends ContentBase>({ def }: { def: ResourceDef<T> }) {
  const notify = useNotify()
  const confirm = useConfirm()
  const { data, setData, loading, error, reload } = useLoad(() => api.get<T[]>(`/admin${def.path}`), [def.path])
  const [editing, setEditing] = useState<Rec | null>(null)
  const [q, setQ] = useState('')
  const rows = useMemo(() => {
    const term = q.trim().toLocaleLowerCase('tr')
    return (data ?? []).filter((r) => !term || (def.search?.(r) ?? JSON.stringify(r)).toLocaleLowerCase('tr').includes(term))
  }, [data, q, def])

  async function toggle(row: T) {
    try {
      const saved = await api.put<T>(`/admin${def.path}/${row.id}`, { ...row, isActive: !row.isActive })
      setData((d) => d?.map((x) => (x.id === saved.id ? saved : x)))
      notify.ok(saved.isActive ? 'Yayına alındı.' : 'Yayından kaldırıldı.')
    } catch (e) {
      notify.error(e)
    }
  }

  async function move(index: number, dir: -1 | 1) {
    if (!data) return
    const list = [...data]
    const j = index + dir
    if (j < 0 || j >= list.length) return
    ;[list[index], list[j]] = [list[j], list[index]]
    setData(list)
    try {
      await api.post(`/admin${def.path}/reorder`, { ids: list.map((x) => x.id) })
    } catch (e) {
      notify.error(e)
      reload()
    }
  }

  async function remove(row: T) {
    const name = String((row as unknown as Rec).title ?? (row as unknown as Rec).name ?? (row as unknown as Rec).question ?? (row as unknown as Rec).fromPath ?? 'kayıt')
    if (!(await confirm({ title: `${def.singular} silinsin mi?`, text: `"${name}" kalıcı olarak silinecek. Yalnız gizlemek için yayın anahtarını kapatabilirsiniz.`, confirm: 'Sil', danger: true }))) return
    try {
      await api.del(`/admin${def.path}/${row.id}`)
      setData((d) => d?.filter((x) => x.id !== row.id))
      notify.ok('Silindi.')
    } catch (e) {
      notify.error(e)
    }
  }

  return (
    <Box>
      {def.intro && (
        <Alert severity="info" sx={{ mb: 2 }}>
          {def.intro}
        </Alert>
      )}
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2, alignItems: { sm: 'center' } }}>
        <TextField placeholder="Ara…" value={q} onChange={(e) => setQ(e.target.value)} sx={{ maxWidth: 320 }} />
        <Box sx={{ flex: 1 }} />
        <Button variant="contained" startIcon={<Add />} onClick={() => setEditing({ ...(def.defaults as Rec), isActive: true } as Rec)}>
          Yeni {def.singular.toLocaleLowerCase('tr')}
        </Button>
      </Stack>
      {error && <Alert severity="error">{error}</Alert>}
      <Paper variant="outlined">
        {loading && <LinearProgress />}
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                {def.sortable && <TableCell width={80}>Sıra</TableCell>}
                {def.columns.map((c) => (
                  <TableCell key={c.header} width={c.width}>
                    {c.header}
                  </TableCell>
                ))}
                <TableCell width={90}>Yayında</TableCell>
                <TableCell width={130} align="right" />
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((r, i) => (
                <TableRow key={r.id} hover sx={{ opacity: r.isActive ? 1 : 0.55 }}>
                  {def.sortable && (
                    <TableCell>
                      <Stack direction="row">
                        <IconButton size="small" disabled={i === 0 || !!q} onClick={() => move(i, -1)} aria-label="Yukarı taşı">
                          <ArrowUpward fontSize="inherit" />
                        </IconButton>
                        <IconButton size="small" disabled={i === rows.length - 1 || !!q} onClick={() => move(i, 1)} aria-label="Aşağı taşı">
                          <ArrowDownward fontSize="inherit" />
                        </IconButton>
                      </Stack>
                    </TableCell>
                  )}
                  {def.columns.map((c) => (
                    <TableCell key={c.header} onClick={() => setEditing({ ...(r as unknown as Rec) })} sx={{ cursor: 'pointer' }}>
                      {c.render(r)}
                    </TableCell>
                  ))}
                  <TableCell>
                    <Switch size="small" checked={r.isActive} onChange={() => toggle(r)} inputProps={{ 'aria-label': 'Yayında' }} />
                  </TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                    {def.preview?.(r) && (
                      <Tooltip title="Sitede gör">
                        <IconButton size="small" href={def.preview(r)!} target="_blank">
                          <OpenInNew fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                    <Tooltip title="Düzenle">
                      <IconButton size="small" onClick={() => setEditing({ ...(r as unknown as Rec) })}>
                        <Edit fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Sil">
                      <IconButton size="small" color="error" onClick={() => remove(r)}>
                        <Delete fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
              {!loading && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={def.columns.length + 3} sx={{ textAlign: 'center', py: 5, color: 'text.secondary' }}>
                    Kayıt yok. "Yeni {def.singular.toLocaleLowerCase('tr')}" ile ekleyin.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
      {editing && (
        <EditDialog
          def={def}
          initial={editing}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            setData((d) => (d?.some((x) => x.id === saved.id) ? d.map((x) => (x.id === saved.id ? saved : x)) : [...(d ?? []), saved]))
            setEditing(null)
            reload()
          }}
        />
      )}
    </Box>
  )
}

function EditDialog<T extends ContentBase>({ def, initial, onClose, onSaved }: { def: ResourceDef<T>; initial: Rec; onClose: () => void; onSaved: (t: T) => void }) {
  const theme = useTheme()
  const mobile = useMediaQuery(theme.breakpoints.down('md'))
  const notify = useNotify()
  const [rec, setRec] = useState<Rec>(initial)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const setField = (k: string, v: unknown) => setRec((r) => ({ ...r, [k]: v }))
  const wide = def.fields.some((f) => f.type === 'markdown')

  async function save() {
    const missing = def.fields.find((f) => f.required && !String(rec[f.key] ?? '').trim())
    if (missing) return setErr(`"${missing.label}" zorunludur.`)
    setBusy(true)
    setErr(null)
    try {
      const body = { ...def.defaults, ...rec }
      const saved = rec.id ? await api.put<T>(`/admin${def.path}/${rec.id}`, body) : await api.post<T>(`/admin${def.path}`, body)
      notify.ok('Kaydedildi. Değişiklik sitede yayında.')
      onSaved(saved)
    } catch (e) {
      setErr((e as ApiError).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open onClose={onClose} fullScreen={mobile} maxWidth={wide ? 'lg' : 'sm'} fullWidth>
      <DialogTitle>{rec.id ? `${def.singular} düzenle` : `Yeni ${def.singular.toLocaleLowerCase('tr')}`}</DialogTitle>
      <DialogContent dividers>
        {err && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {err}
          </Alert>
        )}
        <Grid container spacing={2.5}>
          {def.fields.map((f) => (
            <Grid key={f.key} size={{ xs: 12, md: f.half ? 6 : 12 }}>
              <FieldEditor f={f} value={rec[f.key]} onChange={(v) => setField(f.key, v)} record={rec} setField={setField} />
            </Grid>
          ))}
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Vazgeç</Button>
        <Button variant="contained" onClick={save} disabled={busy}>
          {busy ? 'Kaydediliyor…' : 'Kaydet'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export function Thumb({ id }: { id: string | null }) {
  const url = mediaUrl(id)
  return url ? (
    <Box component="img" src={url} alt="" sx={{ width: 64, height: 40, objectFit: 'cover', borderRadius: 1, display: 'block' }} />
  ) : (
    <Box sx={{ width: 64, height: 40, borderRadius: 1, bgcolor: '#F0ECE4' }} />
  )
}

export const Strong = ({ children, sub }: { children: ReactNode; sub?: ReactNode }) => (
  <Box>
    <Typography variant="body2" sx={{ fontWeight: 600 }}>
      {children}
    </Typography>
    {sub && (
      <Typography variant="caption" color="text.secondary" sx={{ display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
        {sub}
      </Typography>
    )}
  </Box>
)
