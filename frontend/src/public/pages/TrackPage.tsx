import GpsFixed from '@mui/icons-material/GpsFixed'
import { Alert, Box, Button, Chip, Grid, InputAdornment, Paper, Stack, Step, StepLabel, Stepper, TextField, Typography } from '@mui/material'
import { useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api, ApiError } from '../../api/client'
import { shipmentStatusLabel, type PublicShipment, type ShipmentStatus } from '../../api/types'
import { fmtDate, fmtDateTime } from '../../shared/format'
import { PageHeader } from '../components/PageHeader'
import { Section } from '../components/Section'
import { brand } from '../theme'
import { useSeo } from '../useSeo'
import { IMG } from '../images'

const FLOW: ShipmentStatus[] = ['Received', 'Preparing', 'InTransit', 'OutForDelivery', 'Delivered']

export default function TrackPage() {
  useSeo('Sevkiyat Takibi', 'Takip kodunuzla sevkiyatınızın güncel durumunu ve hareketlerini anında görüntüleyin.')
  const [q, setQ] = useSearchParams()
  const [code, setCode] = useState(q.get('kod') ?? '')
  const [data, setData] = useState<PublicShipment | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function lookup(c: string) {
    const clean = c.trim().toUpperCase()
    if (clean.length < 6) return
    setBusy(true)
    setError(null)
    try {
      setData(await api.get<PublicShipment>(`/public/track/${encodeURIComponent(clean)}`))
      setQ({ kod: clean }, { replace: true })
    } catch (e) {
      setData(null)
      setError((e as ApiError).message)
    } finally {
      setBusy(false)
    }
  }
  useEffect(() => {
    if (q.get('kod')) lookup(q.get('kod')!)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    lookup(code)
  }
  const active = data ? Math.max(0, FLOW.indexOf(data.status === 'Customs' ? 'InTransit' : data.status)) : 0

  return (
    <>
      <PageHeader title="Sevkiyat Takibi" subtitle="Size iletilen takip kodunu girerek yükünüzün nerede olduğunu anında görün." crumbs={[{ label: 'Kargo Takip' }]} image={IMG.track}>
        <Paper component="form" onSubmit={submit} sx={{ mt: 4, p: 1, pl: 2, maxWidth: 620, display: 'flex', gap: 1, borderRadius: 3, bgcolor: '#fff', boxShadow: '0 20px 40px rgba(0,0,0,.3)' }}>
          <TextField
            variant="standard"
            placeholder="Takip kodu (ör. KTLAB12CD34)"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            slotProps={{ input: { disableUnderline: true, startAdornment: <InputAdornment position="start"><GpsFixed sx={{ color: brand.goldDeep }} /></InputAdornment>, sx: { height: '100%' } }, htmlInput: { 'aria-label': 'Takip kodu' } }}
          />
          <Button type="submit" variant="contained" disabled={busy || code.trim().length < 6} sx={{ flexShrink: 0 }}>
            {busy ? 'Aranıyor…' : 'Sorgula'}
          </Button>
        </Paper>
      </PageHeader>
      <Section tone="light" py={{ xs: 5, md: 8 }}>
        {error && <Alert severity="warning">{error} Kodu kontrol edin veya bizi arayın.</Alert>}
        {!data && !error && <Typography sx={{ color: '#5E5A52', textAlign: 'center' }}>Takip kodu, sevkiyatınız yola çıktığında SMS, e-posta veya WhatsApp ile iletilir.</Typography>}
        {data && (
          <Paper elevation={0} sx={{ p: { xs: 3, md: 5 }, borderRadius: 4, bgcolor: '#fff', color: brand.ink, border: `1px solid ${brand.line}` }}>
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ justifyContent: 'space-between', alignItems: { md: 'center' } }}>
              <Box>
                <Typography variant="overline" sx={{ color: brand.goldDeep }}>Takip kodu</Typography>
                <Typography variant="h2" sx={{ fontSize: '1.8rem' }}>{data.trackingCode}</Typography>
                <Typography sx={{ color: '#5E5A52' }}>{data.customerName}</Typography>
              </Box>
              <Chip label={shipmentStatusLabel[data.status]} color={data.status === 'Delivered' ? 'success' : data.status === 'Cancelled' ? 'error' : 'warning'} sx={{ fontWeight: 700, fontSize: 15, py: 2.4, px: 1 }} />
            </Stack>
            <Grid container spacing={2} sx={{ mt: 2 }}>
              {[['Çıkış', data.origin], ['Varış', data.destination], ['Tahmini teslim', fmtDate(data.estimatedDelivery)]].map(([k, v]) => (
                <Grid key={k} size={{ xs: 12, sm: 4 }}>
                  <Box sx={{ p: 2, borderRadius: 2, bgcolor: brand.paper }}>
                    <Typography variant="caption" sx={{ color: '#8A857B' }}>{k}</Typography>
                    <Typography sx={{ fontWeight: 700 }}>{v || '—'}</Typography>
                  </Box>
                </Grid>
              ))}
            </Grid>
            {data.status !== 'Cancelled' && (
              <Stepper activeStep={data.status === 'Delivered' ? FLOW.length : active} alternativeLabel sx={{ mt: 5, '& .MuiStepIcon-root.Mui-completed, & .MuiStepIcon-root.Mui-active': { color: brand.goldDeep }, '& .MuiStepLabel-label': { color: '#5E5A52 !important' } }}>
                {FLOW.map((s) => (
                  <Step key={s}><StepLabel>{shipmentStatusLabel[s]}</StepLabel></Step>
                ))}
              </Stepper>
            )}
            <Typography variant="h3" sx={{ fontSize: '1.2rem', mt: 5, mb: 2 }}>Sevkiyat hareketleri</Typography>
            <Stack spacing={0}>
              {data.events.map((e, i) => (
                <Stack key={e.id} direction="row" spacing={2} sx={{ position: 'relative', pb: 3 }}>
                  <Box sx={{ width: 14, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <Box sx={{ width: 14, height: 14, borderRadius: '50%', bgcolor: i === 0 ? brand.gold : '#D8D2C4', mt: 0.5 }} />
                    {i < data.events.length - 1 && <Box sx={{ flex: 1, width: 2, bgcolor: '#E5DFD2', mt: 0.5 }} />}
                  </Box>
                  <Box>
                    <Typography sx={{ fontWeight: 700 }}>{shipmentStatusLabel[e.status]}{e.location ? ` · ${e.location}` : ''}</Typography>
                    {e.description && <Typography sx={{ color: '#5E5A52' }}>{e.description}</Typography>}
                    <Typography variant="caption" sx={{ color: '#8A857B' }}>{fmtDateTime(e.occurredAt)}</Typography>
                  </Box>
                </Stack>
              ))}
            </Stack>
          </Paper>
        )}
      </Section>
    </>
  )
}
