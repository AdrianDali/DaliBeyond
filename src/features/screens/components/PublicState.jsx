import { Box, Stack, Typography } from '@mui/material';

import { palette } from '../../../theme/tokens';

/**
 * Estado de pantalla pública a pantalla completa (preparación, conexión, fuera de servicio).
 * Pensado para leerse a distancia: tipografía en vw y nada de información técnica.
 */
export default function PublicState({ title, message, tone = palette.mint, code, busy = false }) {
  return (
    <Stack role="status" aria-live="polite" sx={{
      height: '100%', justifyContent: 'center', alignItems: 'flex-start', px: '8vw', position: 'relative',
      background: `radial-gradient(60vw 60vh at 85% 15%, ${palette.mintSoft}, transparent 70%), ${palette.bg}`,
    }}>
      <Stack direction="row" spacing="1vw" sx={{ alignItems: 'center', mb: '6vh' }}>
        <Box aria-hidden sx={{ width: '3.2vw', height: '3.2vw', borderRadius: '0.6vw', display: 'grid', placeItems: 'center',
          backgroundColor: palette.mint, color: palette.ink, fontWeight: 800, fontSize: '1.2vw', letterSpacing: '-0.04em' }}>
          B27
        </Box>
        <Typography sx={{ fontSize: '1.3vw', letterSpacing: '0.4em', textTransform: 'uppercase', color: palette.mint }}>
          Beyond 2027 · Rennueva
        </Typography>
      </Stack>
      <Typography component="h1" sx={{ fontSize: 'clamp(2rem, 4.6vw, 9rem)', fontWeight: 600, lineHeight: 1.05,
        letterSpacing: '-0.02em', maxWidth: '70vw' }}>
        {title}
      </Typography>
      {message && (
        <Typography sx={{ fontSize: 'clamp(1rem, 1.8vw, 3.4rem)', color: palette.textSecondary, mt: '3vh', maxWidth: '60vw',
          lineHeight: 1.4 }}>
          {message}
        </Typography>
      )}
      {busy && (
        <Box aria-hidden sx={{ mt: '6vh', width: '18vw', height: '0.5vh', borderRadius: 99, backgroundColor: palette.track,
          overflow: 'hidden', position: 'relative' }}>
          <Box sx={{ position: 'absolute', inset: 0, width: '35%', borderRadius: 99, backgroundColor: tone,
            animation: 'publicBusy 1.6s ease-in-out infinite',
            '@keyframes publicBusy': { from: { transform: 'translateX(-100%)' }, to: { transform: 'translateX(290%)' } } }} />
        </Box>
      )}
      {code && (
        <Typography sx={{ position: 'absolute', right: '3vw', bottom: '3vh', fontSize: '0.9vw', color: palette.textMuted,
          letterSpacing: '0.1em' }}>
          {code}
        </Typography>
      )}
    </Stack>
  );
}
