import Inbox from '@mui/icons-material/Inbox'
import LocalShipping from '@mui/icons-material/LocalShipping'
import TrendingUp from '@mui/icons-material/TrendingUp'
import Work from '@mui/icons-material/Work'
import { Alert, Box, Button, Card, CardContent, Chip, Grid, LinearProgress, List, ListItemButton, ListItemText, Stack, Typography } from '@mui/material'
import { BarChart } from '@mui/x-charts/BarChart'
import { PieChart } from '@mui/x-charts/PieChart'
import type { ReactNode } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { api } from '../../api/client'
import { leadStatusLabel, type Dashboard, type LeadStatus } from '../../api/types'
import { fmtDateTime } from '../../shared/format'
import { useAuth } from '../auth'
import { useLoad } from '../ui'

export default function DashboardPage() {
  const { user } = useAuth()
  const { data, loading, error } = useLoad(() => api.get<Dashboard>('/admin/dashboard'))
  if (loading) return <LinearProgress />
  if (error || !data) return <Alert severity="error">{error}</Alert>
  const conv = data.leadsLast30 ? Math.round((data.leadsWonLast30 / data.leadsLast30) * 100) : 0
  return (
    <Stack spacing={3}>
      <Typography variant="h5">Hoş geldiniz, {user?.fullName.split(' ')[0]}</Typography>
      {user?.role === 'Admin' && !user.twoFactorEnabled && (
        <Alert severity="warning" action={<Button component={RouterLink} to="profil" color="inherit">Aç</Button>}>
          Hesabınızda iki adımlı doğrulama kapalı. Yönetici hesapları için açmanızı öneririz.
        </Alert>
      )}
      <Grid container spacing={2}>
        <Kpi icon={<Inbox />} label="Bekleyen yeni talep" value={data.newLeads} to="talepler" highlight={data.newLeads > 0} />
        <Kpi icon={<TrendingUp />} label="Son 30 gün talep" value={data.leadsLast30} sub={`Kazanılan: ${data.leadsWonLast30} (%${conv})`} />
        <Kpi icon={<LocalShipping />} label="Yoldaki sevkiyat" value={data.activeShipments} to="sevkiyatlar" />
        <Kpi icon={<Work />} label="Yayındaki hizmet / yazı" value={`${data.services} / ${data.posts}`} />
      </Grid>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ fontSize: 16 }}>Son 30 gün gelen talepler</Typography>
              <BarChart
                height={260}
                xAxis={[{ scaleType: 'band', data: data.leadsPerDay.map((d) => d.key.slice(8, 10) + '.' + d.key.slice(5, 7)), tickLabelInterval: (_, i) => i % 3 === 0 }]}
                series={[{ data: data.leadsPerDay.map((d) => d.count), color: '#C9A45C', label: 'Talep' }]}
                hideLegend
              />
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" sx={{ fontSize: 16 }}>Talep kaynakları (30 gün)</Typography>
              {data.leadsBySource.length ? (
                <PieChart height={240} series={[{ data: data.leadsBySource.map((s, i) => ({ id: i, value: s.count, label: s.key })), innerRadius: 50, paddingAngle: 2, cornerRadius: 4 }]} />
              ) : (
                <Typography color="text.secondary" sx={{ py: 6, textAlign: 'center' }}>Henüz veri yok</Typography>
              )}
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="h6" sx={{ fontSize: 16 }}>Son talepler</Typography>
                <Button component={RouterLink} to="talepler" size="small">Tümü</Button>
              </Stack>
              <List dense>
                {data.recentLeads.map((l) => (
                  <ListItemButton key={l.id} component={RouterLink} to={`talepler?id=${l.id}`} sx={{ borderRadius: 2 }}>
                    <ListItemText primary={`${l.fullName}${l.company ? ` · ${l.company}` : ''}`} secondary={`${fmtDateTime(l.createdAt)} · ${l.serviceName ?? 'Genel'}`} />
                    <StatusChip s={l.status} />
                  </ListItemButton>
                ))}
                {!data.recentLeads.length && <Typography color="text.secondary" sx={{ py: 3 }}>Henüz talep yok.</Typography>}
              </List>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" sx={{ fontSize: 16, mb: 2 }}>En çok talep alan hizmetler</Typography>
              {data.leadsByService.map((s) => (
                <Box key={s.key} sx={{ mb: 1.5 }}>
                  <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                    <Typography variant="body2">{s.key}</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>{s.count}</Typography>
                  </Stack>
                  <LinearProgress variant="determinate" value={(s.count / Math.max(...data.leadsByService.map((x) => x.count))) * 100} sx={{ height: 6, borderRadius: 3 }} />
                </Box>
              ))}
              {!data.leadsByService.length && <Typography color="text.secondary">Henüz veri yok.</Typography>}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Stack>
  )
}

function Kpi({ icon, label, value, sub, to, highlight }: { icon: ReactNode; label: string; value: ReactNode; sub?: string; to?: string; highlight?: boolean }) {
  return (
    <Grid size={{ xs: 6, md: 3 }}>
      <Card sx={{ height: '100%', borderColor: highlight ? 'primary.main' : undefined }}>
        <CardContent component={to ? RouterLink : 'div'} {...(to ? { to } : {})} sx={{ display: 'block', color: 'inherit', textDecoration: 'none' }}>
          <Box sx={{ color: 'primary.main' }}>{icon}</Box>
          <Typography variant="h4" sx={{ mt: 1, fontSize: { xs: 26, md: 32 } }}>{value}</Typography>
          <Typography variant="body2" color="text.secondary">{label}</Typography>
          {sub && <Typography variant="caption" color="text.secondary">{sub}</Typography>}
        </CardContent>
      </Card>
    </Grid>
  )
}

const statusColor: Record<LeadStatus, 'default' | 'primary' | 'success' | 'error' | 'warning' | 'info'> = {
  New: 'warning', Contacted: 'info', Offered: 'primary', Won: 'success', Lost: 'default', Spam: 'error',
}
export const StatusChip = ({ s }: { s: LeadStatus }) => <Chip size="small" label={leadStatusLabel[s]} color={statusColor[s]} variant={s === 'New' ? 'filled' : 'outlined'} />
