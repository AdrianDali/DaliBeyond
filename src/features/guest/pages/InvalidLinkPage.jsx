import { Box, Stack, Typography } from '@mui/material';
import NfcRoundedIcon from '@mui/icons-material/NfcRounded';

import { BrandLine, Panel } from '../../../components/ui';
import { palette } from '../../../theme/tokens';
import GuestLayout from '../GuestLayout';

export default function InvalidLinkPage() {
  return (
    <GuestLayout>
      <Stack spacing={3} sx={{ pt: 6 }}>
        <BrandLine />
        <Typography variant="h4" component="h1" sx={{ textTransform: 'uppercase', lineHeight: 1.15 }}>
          Tu enlace ya no es válido
        </Typography>
        <Typography color="text.secondary">
          Los enlaces de Beyond 2027 son personales y tienen vigencia. Para recibir uno nuevo, acerca tu cubo a
          cualquier monolito o pide ayuda en el módulo de registro.
        </Typography>
        <Panel>
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
            <Box sx={{ width: 52, height: 52, borderRadius: '50%', display: 'grid', placeItems: 'center',
              backgroundColor: palette.goldSoft, color: palette.gold, flexShrink: 0 }}>
              <NfcRoundedIcon />
            </Box>
            <Box>
              <Typography fontWeight={500}>Acerca tu cubo a un monolito</Typography>
              <Typography variant="body2" color="text.secondary">
                Te llegará un WhatsApp con tu enlace en segundos.
              </Typography>
            </Box>
          </Stack>
        </Panel>
      </Stack>
    </GuestLayout>
  );
}
