import Close from '@mui/icons-material/Close'
import Delete from '@mui/icons-material/Delete'
import Download from '@mui/icons-material/Download'
import Email from '@mui/icons-material/Email'
import Phone from '@mui/icons-material/Phone'
import WhatsApp from '@mui/icons-material/WhatsApp'
import { Box, Button, Chip, Divider, Drawer, Grid, IconButton, MenuItem, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material'
import { DataGrid, type GridColDef } from '@mui/x-data-grid'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api, download, qs } from '../../api/client'
import { leadStatusLabel, leadTypeLabel, type Lead, type LeadStatus, type Paged } from '../../api/types'
import { fmtDate, fmtDateTime, prettyPhone, telHref, waHref } from '../../shared/format'
import { useAuth } from '../auth'
import { useConfirm, useLoad, useNotify } from '../ui'
import { StatusChip } from './DashboardPage'

const STATUSES = Object.keys(leadStatusLabel) as LeadStatus[]

export default function LeadsPage() {
  const [params, setParams] = useSearchParams()
  const [status, setStatus] = useState<LeadStatus | ''>('')
  const [q, setQ] = useState('')
  const [term, setTerm] = useState('')
  const [page, setPage] = useState({ page: 0, pageSize: 25 })
  useEffect(() => {
    const t = setTimeout(() => setTerm(q), 350)
    return () => clearTimeout(t)
  }, [q])
  const query = qs({ status, q: term, page: page.page + 1, pageSize: page.pageSize })
  const { data, loading, setData } = useLoad(() => api.get<Paged<Lead>>(`/admin/leads${query}`), [query])
  const selectedId = params.get('id')
  const selected = data?.items.find((l) => l.id === selectedId) ?? null

  const cols: GridColDef<Lead>[] = [
    { field: 'createdAt', headerName: 'Tarih', width: 140, valueFormatter: (v) => fmtDateTime(v as string) },
    { field: 'status', headerName: 'Durum', width: 140, renderCell: (p) => <StatusChip s={p.value} /> },
    { field: 'type', headerName: 'Tür', width: 100, valueFormatter: (v) => leadTypeLabel[v as Lead['type']] },
    { field: 'fullName', headerName: 'Ad Soyad', flex: 1, minWidth: 150 },
    { field: 'company', headerName: 'Firma', flex: 1, minWidth: 130 },
    { field: 'phone', headerName: 'Telefon', width: 150, valueFormatter: (v) => prettyPhone(v as string) },
    { field: 'serviceName', headerName: 'Hizmet', flex: 1, minWidth: 160 },
    { field: 'route', headerName: 'Güzergâh', flex: 1, minWidth: 160, valueGetter: (_, r) => [r.origin, r.destination].filter(Boolean).join(' → ') },
    { field: 'source', headerName: 'Kaynak', width: 120, valueGetter: (_, r) => r.utmSource ?? (r.referrer ? new URL(r.referrer).hostname.replace('www.', '') : 'doğrudan') },
  ]

  return (
    <Box>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ mb: 2, alignItems: { md: 'center' } }}>
        <TextField placeholder="Ad, firma, telefon, e-posta…" value={q} onChange={(e) => setQ(e.target.value)} sx={{ maxWidth: 320 }} />
        <ToggleButtonGroup size="small" exclusive value={status} onChange={(_, v) => setStatus(v ?? '')} sx={{ flexWrap: 'wrap' }}>
          <ToggleButton value="">Tümü</ToggleButton>
          {STATUSES.map((s) => (
            <ToggleButton key={s} value={s}>
              {leadStatusLabel[s]}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
        <Box sx={{ flex: 1 }} />
        <Button startIcon={<Download />} onClick={() => download(`/admin/leads/export${qs({ status, q: term })}`, `ktl-talepler.csv`)}>
          Excel (CSV)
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
          onRowClick={(p) => setParams({ id: String(p.id) })}
          disableRowSelectionOnClick
          autoHeight
          getRowClassName={(p) => (p.row.status === 'New' ? 'row-new' : '')}
          sx={{ border: 0, '& .row-new': { fontWeight: 700 }, '& .MuiDataGrid-row': { cursor: 'pointer' } }}
        />
      </Box>
      <Drawer anchor="right" open={!!selected} onClose={() => setParams({})} slotProps={{ paper: { sx: { width: { xs: '100%', sm: 480 } } } }}>
        {selected && (
          <LeadDetail
            lead={selected}
            onClose={() => setParams({})}
            onChange={(l) => setData((d) => d && { ...d, items: d.items.map((x) => (x.id === l.id ? l : x)) })}
            onDelete={(id) => {
              setData((d) => d && { ...d, items: d.items.filter((x) => x.id !== id), total: d.total - 1 })
              setParams({})
            }}
          />
        )}
      </Drawer>
    </Box>
  )
}

function LeadDetail({ lead, onClose, onChange, onDelete }: { lead: Lead; onClose: () => void; onChange: (l: Lead) => void; onDelete: (id: string) => void }) {
  const notify = useNotify()
  const confirm = useConfirm()
  const { can } = useAuth()
  const [status, setStatus] = useState(lead.status)
  const [notes, setNotes] = useState(lead.notes ?? '')
  const [assigned, setAssigned] = useState(lead.assignedToId ?? '')
  const team = useLoad(() => api.get<{ id: string; fullName: string }[]>('/admin/team'))
  useEffect(() => {
    setStatus(lead.status)
    setNotes(lead.notes ?? '')
    setAssigned(lead.assignedToId ?? '')
  }, [lead])

  async function save(next?: LeadStatus) {
    try {
      const l = await api.put<Lead>(`/admin/leads/${lead.id}`, { status: next ?? status, notes, assignedToId: assigned || null })
      onChange(l)
      notify.ok('Talep güncellendi.')
    } catch (e) {
      notify.error(e)
    }
  }
  async function remove() {
    if (!(await confirm({ title: 'Talep silinsin mi?', text: 'Bu işlem geri alınamaz. Spam ise "Spam" durumuna almanız yeterli.', confirm: 'Sil', danger: true }))) return
    try {
      await api.del(`/admin/leads/${lead.id}`)
      onDelete(lead.id)
      notify.ok('Silindi.')
    } catch (e) {
      notify.error(e)
    }
  }
  const row = (k: string, v?: string | null) =>
    v ? (
      <Grid size={6}>
        <Typography variant="caption" color="text.secondary">{k}</Typography>
        <Typography variant="body2" sx={{ wordBreak: 'break-word' }}>{v}</Typography>
      </Grid>
    ) : null

  return (
    <Box sx={{ p: 3 }}>
      <Stack direction="row" sx={{ alignItems: 'flex-start' }}>
        <Box sx={{ flex: 1 }}>
          <Typography variant="overline" color="text.secondary">{leadTypeLabel[lead.type]} · {fmtDateTime(lead.createdAt)}</Typography>
          <Typography variant="h5">{lead.fullName}</Typography>
          {lead.company && <Typography color="text.secondary">{lead.company}</Typography>}
        </Box>
        <IconButton onClick={onClose} aria-label="Kapat"><Close /></IconButton>
      </Stack>
      <Stack direction="row" spacing={1} sx={{ my: 2, flexWrap: 'wrap' }} useFlexGap>
        {lead.phone && <Button size="small" variant="contained" startIcon={<Phone />} href={telHref(lead.phone)}>{prettyPhone(lead.phone)}</Button>}
        {lead.phone && <Button size="small" variant="outlined" color="success" startIcon={<WhatsApp />} href={waHref(lead.phone, `Merhaba ${lead.fullName.split(' ')[0]}, KTL Lojistik'ten yazıyoruz. Teklif talebiniz için teşekkür ederiz.`)!} target="_blank">WhatsApp</Button>}
        {lead.email && <Button size="small" variant="outlined" startIcon={<Email />} href={`mailto:${lead.email}?subject=${encodeURIComponent('KTL Lojistik teklifiniz')}`}>E-posta</Button>}
      </Stack>
      <Grid container spacing={2}>
        {row('Hizmet', lead.serviceName)}
        {row('Yük türü', lead.cargoType)}
        {row('Çıkış', lead.origin)}
        {row('Varış', lead.destination)}
        {row('Ağırlık / hacim', lead.weight)}
        {row('Yükleme tarihi', fmtDate(lead.shipDate))}
        {row('E-posta', lead.email)}
        {row('Pazarlama izni', lead.marketingConsent ? 'Var' : 'Yok')}
      </Grid>
      {lead.message && (
        <Box sx={{ mt: 2, p: 2, bgcolor: '#F7F3EC', borderRadius: 2 }}>
          <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{lead.message}</Typography>
        </Box>
      )}
      <Divider sx={{ my: 3 }} />
      <Typography variant="subtitle2" sx={{ mb: 1 }}>Durum</Typography>
      <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', mb: 2 }}>
        {STATUSES.map((s) => (
          <Chip key={s} label={leadStatusLabel[s]} color={status === s ? 'primary' : 'default'} variant={status === s ? 'filled' : 'outlined'} onClick={() => { setStatus(s); save(s) }} />
        ))}
      </Stack>
      <Stack spacing={2}>
        <TextField select label="Sorumlu" value={assigned} onChange={(e) => setAssigned(e.target.value)}>
          <MenuItem value="">— Atanmadı —</MenuItem>
          {team.data?.map((u) => <MenuItem key={u.id} value={u.id}>{u.fullName}</MenuItem>)}
        </TextField>
        <TextField label="İç notlar (müşteri görmez)" value={notes} onChange={(e) => setNotes(e.target.value)} multiline minRows={4} />
        <Stack direction="row" spacing={1}>
          <Button variant="contained" onClick={() => save()}>Kaydet</Button>
          <Box sx={{ flex: 1 }} />
          {can('Admin', 'Editor') && <Button color="error" startIcon={<Delete />} onClick={remove}>Sil</Button>}
        </Stack>
      </Stack>
      <Divider sx={{ my: 3 }} />
      <Typography variant="subtitle2">Kaynak bilgisi</Typography>
      <Grid container spacing={2} sx={{ mt: 0.5 }}>
        {row('Kaynak', lead.utmSource ?? 'doğrudan')}
        {row('Ortam', lead.utmMedium)}
        {row('Kampanya', lead.utmCampaign)}
        {row('Yönlendiren', lead.referrer)}
        {row('Açılış sayfası', lead.landingPage)}
        {row('IP', lead.ip)}
      </Grid>
    </Box>
  )
}
