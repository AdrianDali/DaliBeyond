import { alpha, createTheme } from '@mui/material/styles';

import { focusRing, fonts, motion, palette, radius, transition, type } from './tokens';

const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: palette.gold, contrastText: palette.ink },
    secondary: { main: palette.yellow, contrastText: palette.ink },
    success: { main: palette.green, contrastText: palette.ink },
    warning: { main: palette.yellow, contrastText: palette.ink },
    error: { main: palette.red, contrastText: palette.ink },
    info: { main: palette.blue, contrastText: palette.ink },
    background: { default: palette.bg, paper: palette.surface },
    text: { primary: palette.text, secondary: palette.textSecondary, disabled: palette.textMuted },
    divider: palette.border,
    action: {
      hover: 'rgba(255, 255, 255, 0.04)',
      selected: alpha(palette.gold, 0.1),
      focus: alpha(palette.gold, 0.16),
    },
  },
  shape: { borderRadius: radius.md },
  transitions: {
    duration: { shortest: motion.fast, shorter: motion.fast, short: motion.base, standard: motion.base,
      complex: motion.slow, enteringScreen: motion.slow, leavingScreen: motion.base },
    easing: { easeInOut: motion.easing, easeOut: motion.easing },
  },
  typography: {
    fontFamily: fonts.body,
    h1: { fontWeight: 400, letterSpacing: '-0.01em' },
    h2: { fontWeight: 400, letterSpacing: '-0.01em' },
    h3: { fontWeight: 400 },
    h4: { fontWeight: 400, letterSpacing: '-0.005em' },
    h5: { fontWeight: 500, letterSpacing: '-0.005em' },
    h6: { fontWeight: 500 },
    subtitle1: { fontWeight: 500 },
    subtitle2: { fontWeight: 500, fontSize: type.body },
    body2: { fontSize: type.body },
    caption: { fontSize: type.caption, lineHeight: 1.5 },
    button: { fontWeight: 600, letterSpacing: '0.01em' },
    overline: { fontWeight: 500, letterSpacing: '0.24em', lineHeight: 1.6 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        html: { colorScheme: 'dark' },
        body: {
          backgroundColor: palette.bg,
          WebkitFontSmoothing: 'antialiased',
          MozOsxFontSmoothing: 'grayscale',
        },
        '::selection': { backgroundColor: alpha(palette.gold, 0.35) },
        // Foco visible solo con teclado, igual en todos los controles.
        ':focus-visible': focusRing,
        // Barras de desplazamiento discretas en el tema oscuro.
        '*': { scrollbarColor: `${palette.borderStrong} transparent`, scrollbarWidth: 'thin' },
        // Movimiento reducido: sin animaciones decorativas ni transiciones largas.
        '@media (prefers-reduced-motion: reduce)': {
          '*, *::before, *::after': {
            animationDuration: '0.01ms !important',
            animationIterationCount: '1 !important',
            transitionDuration: '0.01ms !important',
            scrollBehavior: 'auto !important',
          },
        },
      },
    },
    MuiButtonBase: {
      defaultProps: { disableRipple: true },
      styleOverrides: { root: { '&.Mui-focusVisible': focusRing } },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: { backgroundImage: 'none', border: `1px solid ${palette.border}` },
        rounded: { borderRadius: radius.lg },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: radius.md, textTransform: 'none', minHeight: 40,
          transition: `${transition()}, transform ${motion.fast}ms ${motion.easing}`,
          '&:active:not(.Mui-disabled)': { transform: 'scale(0.98)' },
          '&.Mui-focusVisible': focusRing },
        sizeSmall: { minHeight: 32, fontSize: type.small, paddingInline: 12 },
        sizeLarge: { minHeight: 52, fontSize: '1rem', borderRadius: radius.lg },
        outlined: { borderColor: palette.borderStrong },
      },
      variants: [
        {
          // Botón principal de los mockups: color hueso con texto oscuro.
          props: { variant: 'bone' },
          style: {
            backgroundColor: palette.bone,
            color: palette.ink,
            '&:hover': { backgroundColor: palette.boneHover },
            '&.Mui-disabled': { backgroundColor: alpha(palette.bone, 0.24), color: alpha(palette.ink, 0.7) },
          },
        },
        {
          // En la app del invitado el CTA grande va en mayúsculas, como en los mockups.
          props: { variant: 'bone', size: 'large' },
          style: { textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.02em' },
        },
        {
          // Botón secundario: transparente con borde.
          props: { variant: 'ghost' },
          style: {
            backgroundColor: 'transparent',
            color: palette.text,
            border: `1px solid ${palette.borderStrong}`,
            '&:hover': { backgroundColor: palette.surfaceAlt, borderColor: alpha(palette.text, 0.32) },
            '&.Mui-disabled': { borderColor: palette.border },
          },
        },
      ],
    },
    MuiIconButton: {
      styleOverrides: {
        root: { borderRadius: radius.md, transition: transition(), '&.Mui-focusVisible': focusRing },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { fontWeight: 500, borderRadius: radius.sm },
        sizeSmall: { height: 24, fontSize: type.caption },
      },
    },
    MuiTextField: { defaultProps: { variant: 'outlined', fullWidth: true } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: radius.md,
          backgroundColor: palette.bgElevated,
          transition: transition(),
          '& .MuiOutlinedInput-notchedOutline': { borderColor: palette.borderStrong },
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: alpha(palette.text, 0.3) },
        },
      },
    },
    MuiMenu: {
      styleOverrides: { paper: { backgroundColor: palette.surfaceAlt, border: `1px solid ${palette.border}` } },
    },
    MuiMenuItem: {
      styleOverrides: { root: { fontSize: type.body, minHeight: 36, borderRadius: radius.sm, marginInline: 4 } },
    },
    MuiTableCell: {
      styleOverrides: {
        root: { borderBottomColor: palette.divider, fontSize: type.body },
        head: {
          color: palette.textMuted, fontWeight: 500, fontSize: type.caption, letterSpacing: '0.04em',
          backgroundColor: palette.surface, whiteSpace: 'nowrap',
        },
        sizeSmall: { paddingBlock: 10 },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          transition: transition(['background-color'], motion.fast),
          '&.MuiTableRow-hover:hover': { backgroundColor: palette.surfaceAlt },
          '&.Mui-selected, &.Mui-selected:hover': { backgroundColor: palette.surfaceSelected },
        },
      },
    },
    MuiTablePagination: {
      styleOverrides: { root: { borderTop: `1px solid ${palette.divider}` }, toolbar: { minHeight: 52 } },
    },
    MuiTooltip: {
      defaultProps: { enterDelay: 300 },
      styleOverrides: {
        tooltip: { backgroundColor: palette.surfaceRaised, border: `1px solid ${palette.border}`, fontSize: type.caption,
          color: palette.text, borderRadius: radius.sm, padding: '6px 10px' },
      },
    },
    MuiTabs: {
      styleOverrides: {
        root: { minHeight: 40 },
        indicator: { backgroundColor: palette.gold, height: 2 },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: { textTransform: 'none', minHeight: 40, fontWeight: 500, fontSize: type.body, paddingInline: 12,
          color: palette.textSecondary, '&.Mui-selected': { color: palette.text } },
      },
    },
    MuiToggleButtonGroup: {
      styleOverrides: {
        root: { backgroundColor: palette.bgElevated, borderRadius: radius.md, padding: 2, gap: 2,
          border: `1px solid ${palette.border}` },
        grouped: { border: 0, borderRadius: `${radius.sm}px !important` },
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          textTransform: 'none', fontWeight: 500, fontSize: type.small, color: palette.textSecondary,
          paddingBlock: 4, paddingInline: 12, minHeight: 30, whiteSpace: 'nowrap',
          '&.Mui-selected, &.Mui-selected:hover': { backgroundColor: palette.surfaceRaised, color: palette.text },
        },
      },
    },
    MuiDialog: {
      defaultProps: { transitionDuration: { enter: motion.drawer, exit: motion.base } },
      styleOverrides: { paper: { backgroundColor: palette.surface, borderRadius: radius.xl } },
    },
    MuiDrawer: {
      defaultProps: { transitionDuration: { enter: motion.drawer, exit: motion.slow } },
      styleOverrides: { paper: { backgroundColor: palette.bgElevated, borderRadius: 0 } },
    },
    MuiAlert: {
      styleOverrides: { root: { borderRadius: radius.md } },
    },
    MuiSkeleton: {
      defaultProps: { animation: 'wave' },
      styleOverrides: { root: { backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: radius.sm } },
    },
    MuiLinearProgress: {
      styleOverrides: { root: { borderRadius: 4, backgroundColor: palette.track }, bar: { borderRadius: 4 } },
    },
    MuiBadge: {
      styleOverrides: { badge: { fontWeight: 600, fontSize: '0.68rem', height: 18, minWidth: 18 } },
    },
  },
});

export default theme;
