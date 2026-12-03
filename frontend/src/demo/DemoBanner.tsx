import { Box, Link } from '@mui/material'
import { useEffect } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { DEMO } from '../api/client'

/** Yalnız GitHub Pages demosunda: verilerin bu tarayıcıda tutulduğunu ve panel girişini gösterir. */
export function DemoBanner() {
  useEffect(() => {
    document.documentElement.style.setProperty('--demo-h', DEMO ? '34px' : '0px')
  }, [])
  if (!DEMO) return null
  return (
    <Box sx={{ position: 'fixed', top: 0, left: 0, right: 0, height: 34, zIndex: 1301, bgcolor: '#C9A45C', color: '#1B1E21', fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1, px: 2, textAlign: 'center' }}>
      Demo sürüm — değişiklikler yalnız bu tarayıcıda saklanır.
      <Link component={RouterLink} to="/yonetim" sx={{ color: 'inherit', fontWeight: 800 }}>
        Yönetim paneli (admin / KtlAdmin2026!)
      </Link>
    </Box>
  )
}
