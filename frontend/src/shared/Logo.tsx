import { Box } from '@mui/material'
import { useId } from 'react'
import { GOLD_STOPS, KTL_PATHS } from './logoPaths'

/** KTL Lojistik logosu (kartvizitteki tasarım). Panelden logo yüklenirse onun yerine görsel kullanılır. */
export function Logo({ height = 44, sub = true, src }: { height?: number; sub?: boolean; src?: string }) {
  const id = useId().replace(/:/g, '')
  if (src) return <Box component="img" src={src} alt="KTL Lojistik" sx={{ height, width: 'auto', display: 'block' }} />
  const markH = sub ? height * 0.66 : height
  return (
    <Box sx={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', lineHeight: 1 }} aria-label="KTL Lojistik" role="img">
      <svg viewBox="0 0 264 100" height={markH} width={markH * 2.64} aria-hidden="true">
        <defs>
          <linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1">
            {GOLD_STOPS.map((s, i) => (
              <stop key={i} offset={s.offset} stopColor={s.color} />
            ))}
          </linearGradient>
        </defs>
        <g fill={`url(#g${id})`}>
          {KTL_PATHS.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
      </svg>
      {sub && (
        <Box
          sx={{
            mt: `${height * 0.07}px`,
            display: 'flex',
            alignItems: 'center',
            gap: `${height * 0.12}px`,
            width: markH * 2.64 * 1.12,
            color: '#E8E4DA',
            fontFamily: 'Inter, sans-serif',
            fontWeight: 400,
            fontSize: Math.max(8, height * 0.15),
            letterSpacing: `${height * 0.012}em`,
            '&::before, &::after': { content: '""', flex: 1, height: '1px', bgcolor: '#C49B4E' },
          }}
        >
          LOJİSTİK
        </Box>
      )}
    </Box>
  )
}
