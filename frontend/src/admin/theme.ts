import { createTheme } from '@mui/material'
import { trTR } from '@mui/material/locale'
import { trTR as gridTr } from '@mui/x-data-grid/locales'

export const adminTheme = createTheme(
  {
    palette: {
      mode: 'light',
      primary: { main: '#A9843F', dark: '#8A6A2E', light: '#C9A45C', contrastText: '#fff' },
      secondary: { main: '#25282C' },
      background: { default: '#F5F3EF', paper: '#FFFFFF' },
    },
    shape: { borderRadius: 10 },
    typography: {
      fontFamily: '"Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
      h4: { fontFamily: '"Montserrat", sans-serif', fontWeight: 800 },
      h5: { fontFamily: '"Montserrat", sans-serif', fontWeight: 700 },
      h6: { fontFamily: '"Montserrat", sans-serif', fontWeight: 700 },
      button: { textTransform: 'none', fontWeight: 600 },
    },
    components: {
      MuiButton: { defaultProps: { disableElevation: true } },
      MuiTextField: { defaultProps: { size: 'small', fullWidth: true } },
      MuiPaper: { defaultProps: { elevation: 0 }, styleOverrides: { root: { backgroundImage: 'none' }, outlined: { borderColor: '#E7E2D8' } } },
      MuiCard: { defaultProps: { variant: 'outlined' } },
    },
  },
  trTR,
  gridTr,
)
