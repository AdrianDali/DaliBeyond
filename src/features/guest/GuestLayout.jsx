import { Box, IconButton, Stack, Typography } from '@mui/material';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import { useNavigate } from 'react-router-dom';

import { palette } from '../../theme/tokens';

/**
 * Marco móvil del invitado: una columna de hasta 480 px centrada, fondo negro con un brillo
 * verde muy tenue arriba. `back` muestra la flecha para regresar.
 */
export default function GuestLayout({ children, back, title }) {
  const navigate = useNavigate();
  return (
    <Box
      sx={{
        minHeight: '100dvh',
        background: `radial-gradient(120% 50% at 50% -10%, ${palette.mintSoft} 0%, transparent 60%), ${palette.bg}`,
      }}
    >
      <Box sx={{ maxWidth: 480, mx: 'auto', px: 2, pb: 'calc(32px + env(safe-area-inset-bottom))' }}>
        {(back || title) && (
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', pt: 1.5, pb: 0.5, minHeight: 56 }}>
            {back && (
              <IconButton aria-label="Regresar" onClick={() => (back === -1 ? navigate(-1) : navigate(back))}
                sx={{ color: palette.text, ml: -1 }}>
                <ArrowBackRoundedIcon />
              </IconButton>
            )}
            {title && <Typography variant="subtitle1" fontWeight={500}>{title}</Typography>}
          </Stack>
        )}
        <Box sx={{ pt: back || title ? 1 : 2.5 }}>{children}</Box>
        <Typography component="footer" variant="caption" sx={{ display: 'block', textAlign: 'center', mt: 5,
          color: palette.textMuted }}>
          Beyond 2027 · Rennueva. Tu enlace es personal: no lo compartas.
        </Typography>
      </Box>
    </Box>
  );
}
