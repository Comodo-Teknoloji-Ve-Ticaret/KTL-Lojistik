import { Box, TextField } from '@mui/material'
import { DataGrid, type GridColDef } from '@mui/x-data-grid'
import { useEffect, useState } from 'react'
import { api, qs } from '../../api/client'
import type { AuditLog, Paged } from '../../api/types'
import { fmtDateTime } from '../../shared/format'
import { useLoad } from '../ui'

const cols: GridColDef<AuditLog>[] = [
  { field: 'createdAt', headerName: 'Zaman', width: 160, valueFormatter: (v) => fmtDateTime(v as string) },
  { field: 'userName', headerName: 'Kullanıcı', width: 140 },
  { field: 'action', headerName: 'İşlem', width: 200 },
  { field: 'entity', headerName: 'Kayıt türü', width: 120 },
  { field: 'details', headerName: 'Ayrıntı', flex: 1, minWidth: 200 },
  { field: 'ip', headerName: 'IP', width: 140 },
]

export default function AuditPage() {
  const [q, setQ] = useState('')
  const [term, setTerm] = useState('')
  const [page, setPage] = useState({ page: 0, pageSize: 50 })
  useEffect(() => {
    const t = setTimeout(() => setTerm(q), 350)
    return () => clearTimeout(t)
  }, [q])
  const query = qs({ q: term, page: page.page + 1, pageSize: page.pageSize })
  const { data, loading } = useLoad(() => api.get<Paged<AuditLog>>(`/admin/audit${query}`), [query])
  return (
    <Box>
      <TextField placeholder="İşlem, kullanıcı, IP…" value={q} onChange={(e) => setQ(e.target.value)} sx={{ maxWidth: 320, mb: 2 }} />
      <Box sx={{ bgcolor: 'background.paper', borderRadius: 2 }}>
        <DataGrid rows={data?.items ?? []} columns={cols} loading={loading} rowCount={data?.total ?? 0} paginationMode="server" paginationModel={page} onPaginationModelChange={setPage} pageSizeOptions={[50, 100]} autoHeight disableRowSelectionOnClick sx={{ border: 0 }} />
      </Box>
    </Box>
  )
}
