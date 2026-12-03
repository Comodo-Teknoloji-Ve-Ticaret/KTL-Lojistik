import Lock from '@mui/icons-material/Lock'
import { Alert, Box, Button, Paper, Stack, TextField, Typography } from '@mui/material'
import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { ApiError } from '../../api/client'
import { Logo } from '../../shared/Logo'
import { useAuth } from '../auth'

export default function LoginPage() {
  const { user, login, loginTwoFactor } = useAuth()
  const [userName, setUserName] = useState('')
  const [password, setPassword] = useState('')
  const [challenge, setChallenge] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  if (user) return <Navigate to="/yonetim" replace />

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      if (challenge) await loginTwoFactor(challenge, code)
      else {
        const r = await login(userName, password)
        if ('twoFactorRequired' in r) setChallenge(r.challenge)
      }
    } catch (err) {
      setError((err as ApiError).message)
      if (challenge && (err as ApiError).status === 401 && /süresi/.test((err as ApiError).message)) setChallenge(null)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', p: 2, background: 'radial-gradient(900px 500px at 70% 20%, rgba(201,164,92,.18), transparent 60%), #1B1E21' }}>
      <Paper component="form" onSubmit={submit} sx={{ p: { xs: 3, sm: 5 }, width: '100%', maxWidth: 420, borderRadius: 4 }} elevation={8}>
        <Stack sx={{ alignItems: 'center', mb: 3, bgcolor: '#1B1E21', borderRadius: 3, py: 3 }}>
          <Logo height={56} />
        </Stack>
        <Typography variant="h5" sx={{ textAlign: 'center' }}>
          Yönetim paneli
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', mb: 3 }}>
          {challenge ? 'Doğrulama uygulamanızdaki 6 haneli kodu girin.' : 'Devam etmek için giriş yapın.'}
        </Typography>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Stack spacing={2}>
          {challenge ? (
            <TextField
              label="Doğrulama kodu"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              autoFocus
              autoComplete="one-time-code"
              slotProps={{ htmlInput: { inputMode: 'numeric', style: { letterSpacing: '.5em', textAlign: 'center', fontSize: 22 } } }}
            />
          ) : (
            <>
              <TextField label="Kullanıcı adı" value={userName} onChange={(e) => setUserName(e.target.value)} autoComplete="username" autoFocus required />
              <TextField label="Şifre" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
            </>
          )}
          <Button type="submit" variant="contained" size="large" disabled={busy || (!!challenge && code.length !== 6)} startIcon={<Lock />}>
            {busy ? 'Kontrol ediliyor…' : challenge ? 'Doğrula' : 'Giriş yap'}
          </Button>
          {challenge && <Button onClick={() => { setChallenge(null); setCode('') }}>Geri</Button>}
        </Stack>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: 'center', mt: 3 }}>
          5 hatalı denemede hesap 15 dakika kilitlenir. Tüm girişler kayıt altındadır.
        </Typography>
      </Paper>
    </Box>
  )
}
