import { Box, Stack, Typography } from '@mui/material';

import { palette, type } from '../../../theme/tokens';

/**
 * Encabezado de página del panel: compacto y sin tarjeta. Título, descripción breve, indicadores
 * (`meta`) y acciones contextuales a la derecha. `children` va debajo (pestañas o filtros).
 */
export default function PageHeader({ title, description, meta, actions, children }) {
  return (
    <Box component="header" sx={{ mb: 3 }}>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={{ xs: 1.5, md: 3 }}
        sx={{ alignItems: { md: 'flex-end' }, justifyContent: 'space-between' }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h5" component="h1" sx={{ fontSize: type.heading, fontWeight: 600, letterSpacing: '-0.01em' }}>
            {title}
          </Typography>
          {description && (
            <Typography variant="body2" sx={{ color: palette.textSecondary, mt: 0.5, maxWidth: 720 }}>{description}</Typography>
          )}
          {meta && (
            <Stack direction="row" spacing={1} useFlexGap sx={{ mt: 1.25, flexWrap: 'wrap', alignItems: 'center' }}>{meta}</Stack>
          )}
        </Box>
        {actions && (
          <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center', flexShrink: 0 }}>
            {actions}
          </Stack>
        )}
      </Stack>
      {children && <Box sx={{ mt: 2 }}>{children}</Box>}
    </Box>
  );
}
