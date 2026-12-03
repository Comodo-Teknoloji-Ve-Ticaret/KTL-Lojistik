import { createTheme } from '@mui/material'

/** Kartvizitteki logo: antrasit zemin, altından kreme geçen harfler. */
export const brand = {
  ink: '#1B1E21',
  ink2: '#212529',
  ink3: '#2A2E33',
  line: 'rgba(201,164,92,0.22)',
  gold: '#C9A45C',
  goldDark: '#A9843F',
  goldLight: '#E3C98F',
  cream: '#F3EAD6',
  paper: '#F7F3EC',
  text: '#E9E6DF',
  muted: '#A7A39A',
  goldGradient: 'linear-gradient(180deg, #D9B76E 0%, #C49B4E 56%, #EFE2C2 56%, #F8F0DD 100%)',
  goldButton: 'linear-gradient(135deg, #E3C98F 0%, #C9A45C 45%, #A9843F 100%)',
}

export const publicTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: brand.gold, dark: brand.goldDark, light: brand.goldLight, contrastText: brand.ink },
    secondary: { main: brand.cream, contrastText: brand.ink },
    background: { default: brand.ink, paper: brand.ink3 },
    text: { primary: brand.text, secondary: brand.muted },
    divider: brand.line,
    success: { main: '#5BBF8A' },
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: '"Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    h1: { fontFamily: '"Montserrat", sans-serif', fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.08 },
    h2: { fontFamily: '"Montserrat", sans-serif', fontWeight: 800, letterSpacing: '-0.015em', lineHeight: 1.15 },
    h3: { fontFamily: '"Montserrat", sans-serif', fontWeight: 700, lineHeight: 1.2 },
    h4: { fontFamily: '"Montserrat", sans-serif', fontWeight: 700 },
    h5: { fontFamily: '"Montserrat", sans-serif', fontWeight: 700 },
    h6: { fontFamily: '"Montserrat", sans-serif', fontWeight: 700 },
    button: { fontFamily: '"Montserrat", sans-serif', fontWeight: 700, textTransform: 'none', letterSpacing: '0.01em' },
    overline: { fontFamily: '"Montserrat", sans-serif', fontWeight: 700, letterSpacing: '0.22em' },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 999, paddingInline: 22, minHeight: 44 },
        containedPrimary: {
          background: brand.goldButton,
          color: brand.ink,
          boxShadow: '0 8px 24px rgba(201,164,92,.25)',
          '&:hover': { background: brand.goldButton, filter: 'brightness(1.06)', boxShadow: '0 10px 30px rgba(201,164,92,.38)' },
        },
        sizeLarge: { minHeight: 52, paddingInline: 28, fontSize: '1rem' },
      },
    },
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
    MuiTextField: { defaultProps: { variant: 'outlined', fullWidth: true } },
    MuiOutlinedInput: { styleOverrides: { root: { borderRadius: 12, backgroundColor: 'rgba(255,255,255,.03)' } } },
    MuiAccordion: {
      styleOverrides: {
        root: { background: 'transparent', boxShadow: 'none', borderBottom: `1px solid ${brand.line}`, '&:before': { display: 'none' } },
      },
    },
    MuiLink: { defaultProps: { underline: 'hover' } },
    MuiContainer: { defaultProps: { maxWidth: 'lg' } },
  },
})
