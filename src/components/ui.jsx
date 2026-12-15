import { Box, Button, CircularProgress, Paper, Stack, Typography } from '@mui/material';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';

import { palette } from '../theme/tokens';

/** Texto pequeño en mayúsculas con mucho espaciado ("MAPA DE MADUREZ", "BEYOND 2027 · RENNUEVA"). */
export function Overline({ children, color = palette.textSecondary, sx, ...props }) {
  return (
    <Typography variant="overline" component="div" sx={{ color, fontSize: '0.72rem', ...sx }} {...props}>
      {children}
    </Typography>
  );
}

/** Tarjeta de sección con borde tenue y esquinas amplias, como en los resultados. */
export function Panel({ title, titleColor, children, sx, padding = 3, ...props }) {
  return (
    <Paper sx={{ borderRadius: '16px', p: padding, backgroundColor: palette.surface, ...sx }} {...props}>
      {title && <Overline color={titleColor} sx={{ mb: 2 }}>{title}</Overline>}
      {children}
    </Paper>
  );
}

export function StatusDot({ color, size = 10, pulse = false, sx }) {
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-block', width: size, height: size, borderRadius: '50%', backgroundColor: color, flexShrink: 0,
        boxShadow: pulse ? `0 0 0 0 ${color}` : 'none',
        animation: pulse ? 'beyondPulse 1.8s ease-out infinite' : 'none',
        '@keyframes beyondPulse': {
          '0%': { boxShadow: `0 0 0 0 ${color}99` },
          '70%': { boxShadow: `0 0 0 8px ${color}00` },
          '100%': { boxShadow: `0 0 0 0 ${color}00` },
        },
        ...sx,
      }}
    />
  );
}

/** Barra horizontal de 0 a 100 (mapa de madurez, avance). */
export function ScoreBar({ value = 0, color = palette.mint, height = 6, sx }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <Box sx={{ height, borderRadius: height, backgroundColor: palette.track, overflow: 'hidden', ...sx }}>
      <Box
        sx={{
          width: `${pct}%`, height: '100%', borderRadius: height, backgroundColor: color,
          transition: 'width 900ms cubic-bezier(.2,.8,.2,1)',
        }}
      />
    </Box>
  );
}

/** Etiqueta con borde redondo ("ALTA", "MEDIA"). */
export function Pill({ children, color = palette.textSecondary, sx }) {
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex', alignItems: 'center', px: 1.5, py: 0.5, borderRadius: 99, fontSize: '0.72rem',
        fontWeight: 500, letterSpacing: '0.06em', color, border: `1px solid ${palette.borderStrong}`,
        whiteSpace: 'nowrap', ...sx,
      }}
    >
      {children}
    </Box>
  );
}

export function LoadingState({ label = 'Cargando…', minHeight = 240 }) {
  return (
    <Stack spacing={2} sx={{ alignItems: 'center', justifyContent: 'center', minHeight, color: palette.textSecondary }}>
      <CircularProgress size={28} sx={{ color: palette.mint }} />
      <Typography variant="body2">{label}</Typography>
    </Stack>
  );
}

export function ErrorState({ error, onRetry, title = 'No pudimos cargar esta información', minHeight = 240 }) {
  return (
    <Stack spacing={1.5} sx={{ alignItems: 'center', justifyContent: 'center', minHeight, textAlign: 'center', px: 2 }}>
      <ErrorOutlineRoundedIcon sx={{ color: palette.red, fontSize: 36 }} />
      <Typography variant="subtitle1" fontWeight={500}>{title}</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 360 }}>
        {error?.message || 'Intenta de nuevo en unos segundos.'}
      </Typography>
      {onRetry && <Button variant="ghost" onClick={onRetry} sx={{ mt: 1 }}>Reintentar</Button>}
    </Stack>
  );
}

/** Marca textual del evento. */
export function BrandLine({ sx }) {
  return (
    <Overline color={palette.mint} sx={{ letterSpacing: '0.42em', ...sx }}>
      Beyond 2027 · Rennueva
    </Overline>
  );
}
