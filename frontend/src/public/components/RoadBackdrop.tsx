import { Box } from '@mui/material'
import { brand } from '../theme'

/** Görsel yüklenmemiş bölümler için marka uyumlu arka plan: perspektif yol çizgileri ve altın ışık. */
export function RoadBackdrop({ intensity = 1 }: { intensity?: number }) {
  return (
    <Box
      aria-hidden
      sx={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        background: `radial-gradient(1200px 600px at 75% 30%, rgba(201,164,92,${0.16 * intensity}), transparent 60%), radial-gradient(900px 500px at 10% 90%, rgba(201,164,92,${0.08 * intensity}), transparent 60%), linear-gradient(180deg, #23272B 0%, ${brand.ink} 100%)`,
        '@keyframes ktlDash': { to: { strokeDashoffset: -120 } },
        '@media (prefers-reduced-motion: reduce)': { '& .dash': { animation: 'none !important' } },
      }}
    >
      <svg width="100%" height="100%" viewBox="0 0 1440 800" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', inset: 0, opacity: 0.55 * intensity }}>
        <defs>
          <linearGradient id="roadFade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={brand.gold} stopOpacity="0" />
            <stop offset="1" stopColor={brand.gold} stopOpacity=".55" />
          </linearGradient>
        </defs>
        {[-520, -260, 0, 260, 520].map((dx, i) => (
          <line key={i} x1={1060 + dx * 0.08} y1="260" x2={1060 + dx * 1.6} y2="800" stroke="url(#roadFade)" strokeWidth={i === 2 ? 0 : 1.2} />
        ))}
        <line className="dash" x1="1060" y1="260" x2="1060" y2="800" stroke={brand.goldLight} strokeOpacity=".7" strokeWidth="3" strokeDasharray="22 38" style={{ animation: 'ktlDash 2.6s linear infinite' }} />
        <line x1="0" y1="260" x2="1440" y2="260" stroke={brand.gold} strokeOpacity=".18" />
        {Array.from({ length: 9 }).map((_, i) => (
          <circle key={i} cx={120 + i * 150} cy={160 + ((i * 53) % 90)} r="1.6" fill={brand.goldLight} opacity=".35" />
        ))}
      </svg>
    </Box>
  )
}
