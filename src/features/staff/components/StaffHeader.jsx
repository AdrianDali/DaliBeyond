import { Box, Paper, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';

import { StatusDot } from '../../../components/ui';
import { palette } from '../../../theme/tokens';
import { formatTime } from '../../../utils/format';

/**
 * Encabezado de cada sección del panel. Sigue la estructura de RewardsHeader (ícono en círculo,
 * título, descripción y resumen a la derecha sobre un degradado), con la paleta de Beyond.
 */
export default function StaffHeader({ icon, title, description, actions, live, updatedAt, children }) {
  return (
    <Paper sx={{
      borderRadius: 3, overflow: 'hidden', mb: 3,
      background: `linear-gradient(135deg, ${palette.surface} 0%, ${palette.surface} 45%, ${alpha(palette.mint, 0.16)} 100%)`,
    }}>
      <Box sx={{ px: { xs: 2, md: 3 }, py: 2.5 }}>
        <Stack direction={{ xs: 'column', md: 'row' }}
          spacing={2} sx={{ alignItems: { xs: 'flex-start', md: 'center' }, justifyContent: 'space-between' }}>
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
            <Box sx={{ width: 52, height: 52, flexShrink: 0, borderRadius: '50%', display: 'grid', placeItems: 'center',
              backgroundColor: alpha(palette.mint, 0.14), color: palette.mint, border: `1px solid ${alpha(palette.mint, 0.3)}` }}>
              {icon}
            </Box>
            <Box>
              <Typography variant="h5" component="h1" sx={{ fontWeight: 500 }}>{title}</Typography>
              {description && <Typography variant="body2" color="text.secondary">{description}</Typography>}
            </Box>
          </Stack>
          <Stack direction="row" spacing={1.5} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
            {live && (
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', px: 1.5, py: 0.75, borderRadius: 99,
                border: `1px solid ${palette.border}`, backgroundColor: alpha(palette.bg, 0.4) }}>
                <StatusDot color={palette.mint} size={8} pulse />
                <Typography variant="caption" color="text.secondary">
                  En vivo{updatedAt ? ` · ${formatTime(updatedAt)}` : ''}
                </Typography>
              </Stack>
            )}
            {actions}
          </Stack>
        </Stack>
      </Box>
      {children}
    </Paper>
  );
}
