import { alpha, createTheme } from '@mui/material/styles';

import { fonts, palette } from './tokens';

const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: palette.mint, contrastText: palette.ink },
    secondary: { main: palette.yellow, contrastText: palette.ink },
    success: { main: palette.mint },
    warning: { main: palette.yellow },
    error: { main: palette.red },
    info: { main: palette.blue },
    background: { default: palette.bg, paper: palette.surface },
    text: { primary: palette.text, secondary: palette.textSecondary, disabled: palette.textMuted },
    divider: palette.border,
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: fonts.body,
    h1: { fontWeight: 400, letterSpacing: '-0.01em' },
    h2: { fontWeight: 400, letterSpacing: '-0.01em' },
    h3: { fontWeight: 400 },
    h4: { fontWeight: 400 },
    h5: { fontWeight: 500 },
    h6: { fontWeight: 500 },
    button: { fontWeight: 700, letterSpacing: '0.02em' },
    overline: { fontWeight: 500, letterSpacing: '0.28em', lineHeight: 1.6 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: palette.bg,
          WebkitFontSmoothing: 'antialiased',
          MozOsxFontSmoothing: 'grayscale',
        },
        '::selection': { backgroundColor: alpha(palette.mint, 0.35) },
      },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: { backgroundImage: 'none', border: `1px solid ${palette.border}` },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 12, textTransform: 'none', minHeight: 44 },
        sizeLarge: { minHeight: 56, fontSize: '1.05rem' },
      },
      variants: [
        {
          // Botón principal de los mockups: color hueso con texto oscuro.
          props: { variant: 'bone' },
          style: {
            backgroundColor: palette.bone,
            color: palette.ink,
            textTransform: 'uppercase',
            '&:hover': { backgroundColor: palette.boneHover },
            '&.Mui-disabled': { backgroundColor: alpha(palette.bone, 0.3), color: alpha(palette.ink, 0.6) },
          },
        },
        {
          // Botón secundario: grafito con borde.
          props: { variant: 'ghost' },
          style: {
            backgroundColor: palette.surface,
            color: palette.text,
            border: `1px solid ${palette.borderStrong}`,
            '&:hover': { backgroundColor: palette.surfaceAlt, borderColor: alpha(palette.text, 0.35) },
          },
        },
      ],
    },
    MuiChip: {
      styleOverrides: { root: { fontWeight: 500 } },
    },
    MuiTextField: { defaultProps: { variant: 'outlined', fullWidth: true } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          backgroundColor: palette.bgElevated,
          '& .MuiOutlinedInput-notchedOutline': { borderColor: palette.borderStrong },
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: { borderBottomColor: palette.border },
        head: { color: palette.textSecondary, fontWeight: 500, fontSize: '0.75rem', letterSpacing: '0.08em',
          textTransform: 'uppercase' },
      },
    },
    MuiTooltip: {
      styleOverrides: { tooltip: { backgroundColor: palette.surfaceAlt, border: `1px solid ${palette.border}` } },
    },
    MuiLinearProgress: {
      styleOverrides: { root: { borderRadius: 4, backgroundColor: palette.track }, bar: { borderRadius: 4 } },
    },
  },
});

export default theme;
