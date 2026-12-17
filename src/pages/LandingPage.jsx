import { Box, Button, Stack, Typography } from '@mui/material';
import NfcRoundedIcon from '@mui/icons-material/NfcRounded';
import { Link as RouterLink } from 'react-router-dom';

import { BrandLine, Panel } from '../components/ui';
import { palette } from '../theme/tokens';
import { getGuestToken } from '../utils/storage';

/** Portada para quien llega sin enlace personal. Si la pestaña ya tiene token, lleva a su inicio. */
export default function LandingPage() {
  const hasToken = Boolean(getGuestToken());
  return (
    <Box sx={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', px: 2,
      background: `radial-gradient(90% 50% at 50% 0%, ${palette.goldGlow}, transparent 65%), ${palette.bg}` }}>
      <Stack spacing={3} sx={{ maxWidth: 480, width: '100%', py: 6 }}>
        <BrandLine />
        <Typography variant="h2" component="h1" sx={{ fontSize: { xs: '2.8rem', sm: '3.4rem' }, lineHeight: 1.05 }}>
          BEYOND 2027
        </Typography>
        <Typography color="text.secondary" sx={{ fontSize: '1.1rem' }}>
          Experiencias digitales de Rennueva: B27 Pulse, el Beyond Challenge y el muro de compromisos.
        </Typography>
        <Panel>
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
            <Box sx={{ width: 52, height: 52, borderRadius: '50%', display: 'grid', placeItems: 'center',
              backgroundColor: palette.goldSoft, color: palette.gold, flexShrink: 0 }}>
              <NfcRoundedIcon />
            </Box>
            <Typography color="text.secondary">
              Acerca tu cubo a un monolito y recibirás por WhatsApp tu enlace personal.
            </Typography>
          </Stack>
        </Panel>
        {hasToken && (
          <Button variant="bone" size="large" component={RouterLink} to="/b27">Ir a mi experiencia</Button>
        )}
        <Button component={RouterLink} to="/staff" sx={{ alignSelf: 'center', color: palette.textMuted }}>
          Acceso staff
        </Button>
      </Stack>
    </Box>
  );
}
