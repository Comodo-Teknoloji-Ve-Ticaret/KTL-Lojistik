import { Alert, Box, Button, Card, CardContent, Grid, Stack, TextField, Typography } from '@mui/material'
import QRCode from 'qrcode'
import { useState } from 'react'
import { api, ApiError, logout } from '../../api/client'
import { useAuth } from '../auth'
import { useNotify } from '../ui'

export default function ProfilePage({ forced }: { forced?: boolean }) {
  const { user } = useAuth()
  const notify = useNotify()
  const [pw, setPw] = useState({ current: '', next: '', again: '' })
  const [err, setErr] = useState<string | null>(null)
  const [setup, setSetup] = useState<{ secret: string; qr: string } | null>(null)
  const [code, setCode] = useState('')
  const [disable, setDisable] = useState({ password: '', code: '' })

  async function changePassword() {
    setErr(null)
    if (pw.next !== pw.again) return setErr('Yeni şifreler eşleşmiyor.')
    try {
      await api.post('/auth/change-password', { currentPassword: pw.current, newPassword: pw.next })
      notify.ok('Şifre değişti. Lütfen yeni şifrenizle tekrar giriş yapın.')
      await logout()
    } catch (e) {
      setErr((e as ApiError).message)
    }
  }
  async function begin2fa() {
    try {
      const r = await api.post<{ secret: string; otpAuthUri: string }>('/auth/2fa/setup')
      setSetup({ secret: r.secret, qr: await QRCode.toDataURL(r.otpAuthUri, { width: 220, margin: 1 }) })
    } catch (e) {
      notify.error(e)
    }
  }
  async function enable2fa() {
    try {
      await api.post('/auth/2fa/enable', { code })
      notify.ok('İki adımlı doğrulama açıldı. Tekrar giriş yapın.')
      await logout()
    } catch (e) {
      notify.error(e)
    }
  }
  async function disable2fa() {
    try {
      await api.post('/auth/2fa/disable', disable)
      notify.ok('İki adımlı doğrulama kapatıldı. Tekrar giriş yapın.')
      await logout()
    } catch (e) {
      notify.error(e)
    }
  }

  return (
    <Grid container spacing={2} sx={{ maxWidth: 1000 }}>
      {forced && (
        <Grid size={12}>
          <Alert severity="warning">Hesabınız için geçici şifre tanımlandı. Devam etmeden önce kendi şifrenizi belirleyin.</Alert>
        </Grid>
      )}
      <Grid size={{ xs: 12, md: 6 }}>
        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ fontSize: 16, mb: 2 }}>Şifre değiştir</Typography>
            {err && <Alert severity="error" sx={{ mb: 2 }}>{err}</Alert>}
            <Stack spacing={2}>
              <TextField label="Mevcut şifre" type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
              <TextField label="Yeni şifre" type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} helperText="En az 10 karakter, harf ve rakam içermeli." />
              <TextField label="Yeni şifre (tekrar)" type="password" autoComplete="new-password" value={pw.again} onChange={(e) => setPw({ ...pw, again: e.target.value })} />
              <Button variant="contained" onClick={changePassword} disabled={!pw.current || !pw.next}>Şifreyi değiştir</Button>
            </Stack>
          </CardContent>
        </Card>
      </Grid>
      {!forced && (
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ fontSize: 16 }}>İki adımlı doğrulama (2FA)</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Şifreniz ele geçse bile hesabınız korunur. Google Authenticator, Microsoft Authenticator veya benzeri bir uygulama gerekir.
              </Typography>
              {user?.twoFactorEnabled ? (
                <Stack spacing={2}>
                  <Alert severity="success">Açık</Alert>
                  <TextField label="Şifreniz" type="password" value={disable.password} onChange={(e) => setDisable({ ...disable, password: e.target.value })} />
                  <TextField label="Uygulamadaki kod" value={disable.code} onChange={(e) => setDisable({ ...disable, code: e.target.value })} />
                  <Button color="error" variant="outlined" onClick={disable2fa}>Kapat</Button>
                </Stack>
              ) : setup ? (
                <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
                  <Typography variant="body2">1. Uygulamada "+" → QR kodu tarayın:</Typography>
                  <Box component="img" src={setup.qr} alt="2FA QR kodu" sx={{ width: 200, height: 200, border: '1px solid #E7E2D8', borderRadius: 2 }} />
                  <Typography variant="caption" color="text.secondary" sx={{ wordBreak: 'break-all' }}>Tarayamıyorsanız anahtarı elle girin: <b>{setup.secret}</b></Typography>
                  <Typography variant="body2">2. Uygulamadaki 6 haneli kodu girin:</Typography>
                  <TextField value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} slotProps={{ htmlInput: { inputMode: 'numeric' } }} />
                  <Button variant="contained" onClick={enable2fa} disabled={code.length !== 6}>Doğrula ve aç</Button>
                </Stack>
              ) : (
                <Button variant="contained" onClick={begin2fa}>Kurulumu başlat</Button>
              )}
            </CardContent>
          </Card>
        </Grid>
      )}
    </Grid>
  )
}
