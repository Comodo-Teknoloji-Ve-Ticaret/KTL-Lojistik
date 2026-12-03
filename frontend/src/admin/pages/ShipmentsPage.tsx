import Add from '@mui/icons-material/Add'
import ContentCopy from '@mui/icons-material/ContentCopy'
import Delete from '@mui/icons-material/Delete'
import WhatsApp from '@mui/icons-material/WhatsApp'
import {
  Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Divider, FormControlLabel, Grid, IconButton, List, ListItem,
  ListItemText, MenuItem, Stack, Switch, TextField, Tooltip, Typography,
} from '@mui/material'
import { DataGrid, type GridColDef } from '@mui/x-data-grid'
import { useEffect, useState } from 'react'
import { api, ApiError, qs } from '../../api/client'
import { shipmentStatusLabel, type Paged, type Shipment, type ShipmentStatus } from '../../api/types'
import { fmtDate, fmtDateTime } from '../../shared/format'
import { siteUrl } from '../crud/resources'
import { useConfirm, useLoad, useNotify } from '../ui'

const STATUSES = Object.keys(shipmentStatusLabel) as ShipmentStatus[]
const trackLink = (code: string) => `${location.origin}${siteUrl(`/kargo-takip?kod=${code}`)}`

export default function ShipmentsPage() {
  const [q, setQ] = useState('')
  const [term, setTerm] = useState('')
  const [page, setPage] = useState({ page: 0, pageSize: 25 })
  const [editing, setEditing] = useState<Partial<Shipment> | null>(null)
  useEffect(() => {
    const t = setTimeout(() => setTerm(q), 350)
    return () => clearTimeout(t)
  }, [q])
  const query = qs({ q: term, page: page.page + 1, pageSize: page.pageSize })
  const { data, loading, reload } = useLoad(() => api.get<Paged<Shipment>>(`/admin/shipments${query}`), [query])

  const cols: GridColDef<Shipment>[] = [
    { field: 'trackingCode', headerName: 'Takip kodu', width: 150, renderCell: (p) => <b>{p.value}</b> },
    { field: 'customerName', headerName: 'Müşteri', flex: 1, minWidth: 160 },
    { field: 'route', headerName: 'Güzergâh', flex: 1, minWidth: 160, valueGetter: (_, r) => [r.origin, r.destination].filter(Boolean).join(' → ') },
    { field: 'status', headerName: 'Durum', width: 140, renderCell: (p) => <Chip size="small" label={shipmentStatusLabel[p.value as ShipmentStatus]} color={p.value === 'Delivered' ? 'success' : p.value === 'Cancelled' ? 'default' : 'warning'} /> },
    { field: 'estimatedDelivery', headerName: 'Tahmini teslim', width: 140, valueFormatter: (v) => fmtDate(v as string) },
    { field: 'updatedAt', headerName: 'Son güncelleme', width: 150, valueGetter: (_, r) => r.events[0]?.occurredAt ?? r.createdAt, valueFormatter: (v) => fmtDateTime(v as string) },
  ]
  return (
    <Box>
      <Alert severity="info" sx={{ mb: 2 }}>
        Müşteriye takip kodunu iletin; sitedeki "Kargo Takip" sayfasından durumu görür. Müşteri adı sitede maskelenir (ör. "Ay*** De***"), iç notlar hiç görünmez.
      </Alert>
      <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
        <TextField placeholder="Kod, müşteri, il…" value={q} onChange={(e) => setQ(e.target.value)} sx={{ maxWidth: 320 }} />
        <Box sx={{ flex: 1 }} />
        <Button variant="contained" startIcon={<Add />} onClick={() => setEditing({ status: 'Received', isActive: true, events: [] })}>
          Yeni sevkiyat
        </Button>
      </Stack>
      <Box sx={{ bgcolor: 'background.paper', borderRadius: 2 }}>
        <DataGrid
          rows={data?.items ?? []}
          columns={cols}
          loading={loading}
          rowCount={data?.total ?? 0}
          paginationMode="server"
          paginationModel={page}
          onPaginationModelChange={setPage}
          pageSizeOptions={[25, 50, 100]}
          onRowClick={(p) => setEditing(p.row)}
          disableRowSelectionOnClick
          autoHeight
          sx={{ border: 0, '& .MuiDataGrid-row': { cursor: 'pointer' } }}
        />
      </Box>
      {editing && <ShipmentDialog initial={editing} onClose={() => { setEditing(null); reload() }} />}
    </Box>
  )
}

function ShipmentDialog({ initial, onClose }: { initial: Partial<Shipment>; onClose: () => void }) {
  const notify = useNotify()
  const confirm = useConfirm()
  const [s, setS] = useState<Partial<Shipment>>(initial)
  const [err, setErr] = useState<string | null>(null)
  const [ev, setEv] = useState<{ status: ShipmentStatus; location: string; description: string }>({ status: 'InTransit', location: '', description: '' })
  const set = (k: keyof Shipment, v: unknown) => setS((x) => ({ ...x, [k]: v }))

  async function save() {
    setErr(null)
    try {
      const body = { ...s, estimatedDelivery: s.estimatedDelivery || null }
      const saved = s.id ? await api.put<Shipment>(`/admin/shipments/${s.id}`, body) : await api.post<Shipment>('/admin/shipments', body)
      setS(saved)
      notify.ok(s.id ? 'Sevkiyat güncellendi.' : `Sevkiyat oluşturuldu: ${saved.trackingCode}`)
    } catch (e) {
      setErr((e as ApiError).message)
    }
  }
  async function addEvent() {
    try {
      setS(await api.post<Shipment>(`/admin/shipments/${s.id}/events`, ev))
      setEv({ ...ev, location: '', description: '' })
      notify.ok('Hareket eklendi.')
    } catch (e) {
      notify.error(e)
    }
  }
  async function delEvent(id: string) {
    try {
      setS(await api.del<Shipment>(`/admin/shipments/${s.id}/events/${id}`))
    } catch (e) {
      notify.error(e)
    }
  }
  async function remove() {
    if (!(await confirm({ title: 'Sevkiyat silinsin mi?', text: `${s.trackingCode} ve tüm hareketleri silinecek.`, confirm: 'Sil', danger: true }))) return
    try {
      await api.del(`/admin/shipments/${s.id}`)
      notify.ok('Silindi.')
      onClose()
    } catch (e) {
      notify.error(e)
    }
  }
  const link = s.trackingCode ? trackLink(s.trackingCode) : ''
  return (
    <Dialog open onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>{s.id ? `Sevkiyat ${s.trackingCode}` : 'Yeni sevkiyat'}</DialogTitle>
      <DialogContent dividers>
        {err && <Alert severity="error" sx={{ mb: 2 }}>{err}</Alert>}
        {s.id && (
          <Stack direction="row" spacing={1} sx={{ mb: 2, alignItems: 'center', p: 1.5, bgcolor: '#F7F3EC', borderRadius: 2 }}>
            <Typography variant="body2" sx={{ flex: 1, wordBreak: 'break-all' }}>{link}</Typography>
            <Tooltip title="Bağlantıyı kopyala"><IconButton size="small" onClick={() => { navigator.clipboard.writeText(link); notify.ok('Kopyalandı.') }}><ContentCopy fontSize="small" /></IconButton></Tooltip>
            <Button size="small" color="success" startIcon={<WhatsApp />} href={`https://wa.me/?text=${encodeURIComponent(`Sevkiyatınızın takip kodu: ${s.trackingCode}\nDurumu buradan izleyebilirsiniz: ${link}`)}`} target="_blank">Paylaş</Button>
          </Stack>
        )}
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 4 }}><TextField label="Takip kodu" value={s.trackingCode ?? ''} onChange={(e) => set('trackingCode', e.target.value.toUpperCase())} helperText="Boşsa otomatik üretilir." /></Grid>
          <Grid size={{ xs: 12, sm: 8 }}><TextField label="Müşteri / firma *" value={s.customerName ?? ''} onChange={(e) => set('customerName', e.target.value)} /></Grid>
          <Grid size={{ xs: 12, sm: 6 }}><TextField label="Çıkış" value={s.origin ?? ''} onChange={(e) => set('origin', e.target.value)} /></Grid>
          <Grid size={{ xs: 12, sm: 6 }}><TextField label="Varış" value={s.destination ?? ''} onChange={(e) => set('destination', e.target.value)} /></Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField select label="Durum" value={s.status ?? 'Received'} onChange={(e) => set('status', e.target.value)}>
              {STATUSES.map((x) => <MenuItem key={x} value={x}>{shipmentStatusLabel[x]}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}><TextField label="Tahmini teslim" type="date" value={s.estimatedDelivery?.slice(0, 10) ?? ''} onChange={(e) => set('estimatedDelivery', e.target.value ? `${e.target.value}T00:00:00Z` : null)} slotProps={{ inputLabel: { shrink: true } }} /></Grid>
          <Grid size={12}><TextField label="Yük açıklaması" value={s.cargoDescription ?? ''} onChange={(e) => set('cargoDescription', e.target.value)} /></Grid>
          <Grid size={12}><TextField label="İç notlar (müşteri görmez)" value={s.internalNotes ?? ''} onChange={(e) => set('internalNotes', e.target.value)} multiline minRows={2} /></Grid>
          <Grid size={12}><FormControlLabel control={<Switch checked={s.isActive ?? true} onChange={(e) => set('isActive', e.target.checked)} />} label="Sitede sorgulanabilir" /></Grid>
        </Grid>
        {s.id && (
          <>
            <Divider sx={{ my: 3 }} />
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>Hareketler</Typography>
            <Grid container spacing={1.5} sx={{ mt: 1, alignItems: 'center' }}>
              <Grid size={{ xs: 12, sm: 3 }}>
                <TextField select label="Durum" value={ev.status} onChange={(e) => setEv({ ...ev, status: e.target.value as ShipmentStatus })}>
                  {STATUSES.map((x) => <MenuItem key={x} value={x}>{shipmentStatusLabel[x]}</MenuItem>)}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 3 }}><TextField label="Konum" value={ev.location} onChange={(e) => setEv({ ...ev, location: e.target.value })} /></Grid>
              <Grid size={{ xs: 12, sm: 4 }}><TextField label="Açıklama" value={ev.description} onChange={(e) => setEv({ ...ev, description: e.target.value })} /></Grid>
              <Grid size={{ xs: 12, sm: 2 }}><Button fullWidth variant="outlined" onClick={addEvent}>Ekle</Button></Grid>
            </Grid>
            <List dense>
              {s.events?.map((e) => (
                <ListItem key={e.id} secondaryAction={<IconButton edge="end" size="small" onClick={() => delEvent(e.id)} aria-label="Hareketi sil"><Delete fontSize="small" /></IconButton>}>
                  <ListItemText primary={`${shipmentStatusLabel[e.status]}${e.location ? ` · ${e.location}` : ''}${e.description ? ` — ${e.description}` : ''}`} secondary={fmtDateTime(e.occurredAt)} />
                </ListItem>
              ))}
            </List>
          </>
        )}
      </DialogContent>
      <DialogActions>
        {s.id && <Button color="error" onClick={remove} sx={{ mr: 'auto' }}>Sil</Button>}
        <Button onClick={onClose}>Kapat</Button>
        <Button variant="contained" onClick={save}>{s.id ? 'Kaydet' : 'Oluştur'}</Button>
      </DialogActions>
    </Dialog>
  )
}
