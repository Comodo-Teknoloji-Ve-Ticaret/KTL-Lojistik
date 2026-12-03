import Phone from '@mui/icons-material/Phone'
import { Box, Button, Container, Stack, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
import { mediaUrl } from '../../api/client'
import { prettyPhone, telHref } from '../../shared/format'
import { useSite } from '../SiteContext'
import { brand } from '../theme'
import { Reveal } from './Reveal'

export function CtaBand() {
  const { get } = useSite()
  const img = mediaUrl(get('home.ctaImageId'))
  const phone = get('contact.phone')
  return (
    <Box component="section" sx={{ py: { xs: 8, md: 10 }, bgcolor: brand.ink }}>
      <Container>
        <Reveal>
          <Box
            sx={{
              position: 'relative',
              overflow: 'hidden',
              borderRadius: 5,
              px: { xs: 3, md: 8 },
              py: { xs: 6, md: 8 },
              border: `1px solid ${brand.line}`,
              background: img
                ? `linear-gradient(100deg, rgba(27,30,33,.96) 30%, rgba(27,30,33,.6)), url(${img}) center/cover`
                : `radial-gradient(800px 300px at 90% 0%, rgba(201,164,92,.28), transparent 60%), linear-gradient(135deg, #2A2E33, #1B1E21)`,
            }}
          >
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={4} sx={{ alignItems: { md: 'center' }, justifyContent: 'space-between' }}>
              <Box sx={{ maxWidth: 640 }}>
                <Typography variant="h2" sx={{ fontSize: { xs: '1.8rem', md: '2.4rem' } }}>
                  {get('home.ctaTitle', 'Yükünüz için fiyatı hemen öğrenin')}
                </Typography>
                <Typography sx={{ mt: 2, color: brand.muted, fontSize: '1.05rem', lineHeight: 1.7 }}>{get('home.ctaText')}</Typography>
              </Box>
              <Stack spacing={1.5} sx={{ minWidth: 240 }}>
                <Button component={RouterLink} to="/teklif-al" variant="contained" size="large">
                  Ücretsiz Teklif Al
                </Button>
                {phone && (
                  <Button href={telHref(phone)} variant="outlined" size="large" startIcon={<Phone />} sx={{ borderColor: brand.line, color: brand.text }}>
                    {prettyPhone(phone)}
                  </Button>
                )}
              </Stack>
            </Stack>
          </Box>
        </Reveal>
      </Container>
    </Box>
  )
}
