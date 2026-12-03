import Add from '@mui/icons-material/Add'
import { Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, IconButton, LinearProgress, Menu, MenuItem, Paper, Stack, Switch, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material'
import MoreVert from '@mui/icons-material/MoreVert'
import { useState } from 'react'
import { api, ApiError } from '../../api/client'
import { roleLabel, type Role, type User } from '../../api/types'
import { fmtDateTime } from '../../shared/format'
import { useAuth } from '../auth'
import { useConfirm, useLoad, useNotify } from '../ui'

const ROLES: { value: Role; help: string }[] = [
  { value: 'Admin', help: 'Her şey: kullanıcılar, ayarlar, kayıtlar.' },
  { value: 'Editor', help: 'Site içeriği, medya, talepler ve sevkiyatlar.' },
  { value: 'Sales', help: 'Yalnız teklif talepleri ve sevkiyatlar.' },
]

export default function UsersPage() {
  const { user: me } = useAuth()
  const notify = useNotify()
  const confirm = useConfirm()
  const { data, loading, reload } = useLoad(() => api.get<User[]>('/admin/users'))
  const [edit, setEdit] = useState<Partial<User> & { password?: string } | null>(null)
  const [menu, setMenu] = useState<{ el: HTMLElement; u: User } | null>(null)
  const [err, setErr] = useState<string | null>(null)

  async function save() {
    setErr(null)
    try {
      if (edit!.id) await api.put(`/admin/users/${edit!.id}`, edit)
      else await api.post('/admin/users', edit)
      notify.ok('Kaydedildi.')
      setEdit(null)
      reload()
    } catch (e) {
      setErr((e as ApiError).message)
    }
  }
  async function action(u: User, kind: 'reset' | '2fa' | 'unlock' | 'delete') {
    setMenu(null)
    try {
      if (kind === 'reset') {
        const pw = prompt(`${u.fullName} için yeni geçici şifre (en az 10 karakter, harf+rakam). Kullanıcı ilk girişte değiştirmek zorunda kalır:`)
        if (!pw) return
        await api.post(`/admin/users/${u.id}/reset-password`, { newPassword: pw })
      } else if (kind === '2fa') {
        if (!(await confirm({ title: 'İki adımlı doğrulama sıfırlansın mı?', text: 'Telefonunu kaybeden kullanıcı için. Kullanıcı tekrar kurmalıdır.' }))) return
        await api.post(`/admin/users/${u.id}/reset-2fa`)
      } else if (kind === 'unlock') await api.post(`/admin/users/${u.id}/unlock`)
      else {
        if (!(await confirm({ title: 'Kullanıcı silinsin mi?', text: `${u.fullName} kalıcı olarak silinecek. Pasife almak genellikle daha iyidir.`, confirm: 'Sil', danger: true }))) return
        await api.del(`/admin/users/${u.id}`)
      }
      notify.ok('İşlem tamam.')
      reload()
    } catch (e) {
      notify.error(e)
    }
  }

  return (
    <Box>
      <Stack direction="row" sx={{ mb: 2 }}>
        <Box sx={{ flex: 1 }} />
        <Button variant="contained" startIcon={<Add />} onClick={() => setEdit({ role: 'Editor', isActive: true })}>Yeni kullanıcı</Button>
      </Stack>
      <Paper variant="outlined">
        {loading && <LinearProgress />}
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Ad Soyad</TableCell><TableCell>Kullanıcı adı</TableCell><TableCell>Rol</TableCell><TableCell>Güvenlik</TableCell><TableCell>Son giriş</TableCell><TableCell />
            </TableRow>
          </TableHead>
          <TableBody>
            {data?.map((u) => (
              <TableRow key={u.id} hover sx={{ opacity: u.isActive ? 1 : 0.5 }}>
                <TableCell onClick={() => setEdit(u)} sx={{ cursor: 'pointer', fontWeight: 600 }}>{u.fullName}</TableCell>
                <TableCell>{u.userName}</TableCell>
                <TableCell>{roleLabel[u.role]}</TableCell>
                <TableCell>
                  <Stack direction="row" spacing={0.5}>
                    {u.twoFactorEnabled ? <Chip size="small" color="success" label="2FA" /> : <Chip size="small" label="2FA yok" variant="outlined" />}
                    {u.lockoutEnd && new Date(u.lockoutEnd) > new Date() && <Chip size="small" color="error" label="Kilitli" />}
                    {!u.isActive && <Chip size="small" label="Pasif" />}
                  </Stack>
                </TableCell>
                <TableCell>{fmtDateTime(u.lastLoginAt) || '—'}</TableCell>
                <TableCell align="right">
                  <IconButton size="small" onClick={(e) => setMenu({ el: e.currentTarget, u })} aria-label="İşlemler"><MoreVert fontSize="small" /></IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>
      <Menu anchorEl={menu?.el} open={!!menu} onClose={() => setMenu(null)}>
        <MenuItem onClick={() => { setEdit(menu!.u); setMenu(null) }}>Düzenle</MenuItem>
        <MenuItem onClick={() => action(menu!.u, 'reset')}>Şifre sıfırla</MenuItem>
        <MenuItem onClick={() => action(menu!.u, '2fa')}>2FA sıfırla</MenuItem>
        <MenuItem onClick={() => action(menu!.u, 'unlock')}>Kilidi aç</MenuItem>
        {menu?.u.id !== me?.id && <MenuItem onClick={() => action(menu!.u, 'delete')} sx={{ color: 'error.main' }}>Sil</MenuItem>}
      </Menu>
      {edit && (
        <Dialog open onClose={() => setEdit(null)} maxWidth="xs" fullWidth>
          <DialogTitle>{edit.id ? 'Kullanıcıyı düzenle' : 'Yeni kullanıcı'}</DialogTitle>
          <DialogContent dividers>
            {err && <Alert severity="error" sx={{ mb: 2 }}>{err}</Alert>}
            <Stack spacing={2}>
              <TextField label="Ad Soyad" value={edit.fullName ?? ''} onChange={(e) => setEdit({ ...edit, fullName: e.target.value })} />
              {!edit.id && <TextField label="Kullanıcı adı" value={edit.userName ?? ''} onChange={(e) => setEdit({ ...edit, userName: e.target.value })} />}
              <TextField label="E-posta" value={edit.email ?? ''} onChange={(e) => setEdit({ ...edit, email: e.target.value })} />
              <TextField select label="Rol" value={edit.role} onChange={(e) => setEdit({ ...edit, role: e.target.value as Role })} helperText={ROLES.find((r) => r.value === edit.role)?.help}>
                {ROLES.map((r) => <MenuItem key={r.value} value={r.value}>{roleLabel[r.value]}</MenuItem>)}
              </TextField>
              {!edit.id && <TextField label="Geçici şifre" type="password" value={edit.password ?? ''} onChange={(e) => setEdit({ ...edit, password: e.target.value })} helperText="En az 10 karakter, harf ve rakam. İlk girişte değiştirilir." />}
              {edit.id && <FormControlLabel control={<Switch checked={!!edit.isActive} onChange={(e) => setEdit({ ...edit, isActive: e.target.checked })} />} label="Aktif" />}
              <Typography variant="caption" color="text.secondary">Rol veya aktiflik değişince kullanıcının açık oturumları anında kapanır.</Typography>
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setEdit(null)}>Vazgeç</Button>
            <Button variant="contained" onClick={save}>Kaydet</Button>
          </DialogActions>
        </Dialog>
      )}
    </Box>
  )
}
