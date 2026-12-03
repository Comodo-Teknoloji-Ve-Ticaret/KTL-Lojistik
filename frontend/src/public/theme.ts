import { createTheme } from '@mui/material'

/**
 * Tasarım sistemi (UI/UX Pro Max: "Trust & Authority + Conversion").
 * Açık, ferah kurumsal zemin; marka antrasiti başlık ve koyu bölümlerde; altın yalnız vurgu ve eylem (CTA) için.
 */
export const brand = {
  // Koyu (logo zemini)
  ink: '#17191C',
  ink2: '#1F2226',
  ink3: '#2A2E33',
  // Açık zemin
  bg: '#F6F4EF',
  paper: '#FFFFFF',
  line: '#E7E2D8',
  lineDark: 'rgba(255,255,255,.12)',
  // Metin
  heading: '#14161A',
  body: '#4B5058',
  muted: '#6C717A',
  onDark: '#F3F1EC',
  onDarkMuted: '#B9B5AC',
  // Altın
  gold: '#C9A45C',
  goldDeep: '#8E6B2C', // açık zeminde metin/bağlantı (kontrast 5.2:1)
  goldLight: '#E6CC92',
  goldSoft: '#F4ECDB',
  goldButton: 'linear-gradient(135deg, #E2C789 0%, #C9A45C 50%, #B08A42 100%)',
  goldGradient: 'linear-gradient(180deg, #D9B76E 0%, #C49B4E 56%, #EFE2C2 56%, #F8F0DD 100%)',
  // Eski adlar (geriye uyumluluk)
  text: '#F3F1EC',
  cream: '#F3EAD6',
  goldDark: '#8E6B2C',
}

const heading = '"Lexend", system-ui, sans-serif'

export const publicTheme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: brand.gold, dark: '#B08A42', light: brand.goldLight, contrastText: brand.ink },
    secondary: { main: brand.ink, contrastText: '#fff' },
    background: { default: brand.bg, paper: brand.paper },
    text: { primary: brand.heading, secondary: brand.body },
    divider: brand.line,
    success: { main: '#2E8B57' },
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: '"Source Sans 3", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    fontSize: 15,
    h1: { fontFamily: heading, fontWeight: 600, letterSpacing: '-0.025em', lineHeight: 1.08 },
    h2: { fontFamily: heading, fontWeight: 600, letterSpacing: '-0.02em', lineHeight: 1.15 },
    h3: { fontFamily: heading, fontWeight: 600, letterSpacing: '-0.01em', lineHeight: 1.25 },
    h4: { fontFamily: heading, fontWeight: 600 },
    h5: { fontFamily: heading, fontWeight: 600 },
    h6: { fontFamily: heading, fontWeight: 600 },
    body1: { fontSize: '1.0625rem', lineHeight: 1.7 },
    button: { fontFamily: heading, fontWeight: 500, textTransform: 'none', letterSpacing: 0 },
    overline: { fontFamily: heading, fontWeight: 600, letterSpacing: '0.16em', fontSize: '0.75rem' },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 10, paddingInline: 22, minHeight: 46, transition: 'all .2s ease' },
        containedPrimary: {
          background: brand.goldButton,
          color: brand.ink,
          '&:hover': { background: brand.goldButton, filter: 'brightness(1.05)', boxShadow: '0 10px 24px rgba(176,138,66,.35)' },
        },
        containedSecondary: { '&:hover': { backgroundColor: brand.ink3 } },
        outlined: { borderWidth: 1.5, '&:hover': { borderWidth: 1.5 } },
        sizeLarge: { minHeight: 54, paddingInline: 28, fontSize: '1rem' },
      },
    },
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
    MuiTextField: { defaultProps: { variant: 'outlined', fullWidth: true } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          backgroundColor: '#fff',
          '& .MuiOutlinedInput-notchedOutline': { borderColor: '#DAD4C8' },
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#B9B1A2' },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: brand.goldDeep, borderWidth: 2 },
        },
      },
    },
    MuiInputLabel: { styleOverrides: { root: { '&.Mui-focused': { color: brand.goldDeep } } } },
    MuiCheckbox: { styleOverrides: { root: { '&.Mui-checked': { color: brand.goldDeep } } } },
    MuiAccordion: {
      styleOverrides: { root: { background: 'transparent', boxShadow: 'none', borderBottom: `1px solid ${brand.line}`, '&:before': { display: 'none' } } },
    },
    MuiLink: { defaultProps: { underline: 'hover' }, styleOverrides: { root: { color: brand.goldDeep } } },
    MuiContainer: { defaultProps: { maxWidth: 'lg' } },
    MuiChip: { styleOverrides: { root: { fontFamily: heading, fontWeight: 500 } } },
  },
})
