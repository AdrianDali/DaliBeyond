import { Box, Paper, Stack, Typography } from '@mui/material';

import { palette, type } from '../../../theme/tokens';

/**
 * Bloque de contenido del panel. `flush` quita el relleno del cuerpo para tablas y listas
 * que llegan de borde a borde.
 */
export default function SectionCard({ title, subtitle, action, children, flush = false, sx, contentSx, id }) {
  return (
    <Paper component="section" aria-labelledby={title && id ? `${id}-title` : undefined}
      sx={{ display: 'flex', flexDirection: 'column', minWidth: 0, overflow: 'hidden', ...sx }}>
      {(title || action) && (
        <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-start', justifyContent: 'space-between',
          px: 2.5, pt: 2, pb: flush ? 1.5 : 0 }}>
          <Box sx={{ minWidth: 0 }}>
            {title && (
              <Typography id={id ? `${id}-title` : undefined} variant="subtitle2" component="h2"
                sx={{ fontSize: type.bodyLg, fontWeight: 600 }}>
                {title}
              </Typography>
            )}
            {subtitle && <Typography variant="caption" sx={{ color: palette.textSecondary }}>{subtitle}</Typography>}
          </Box>
          {action && <Box sx={{ flexShrink: 0 }}>{action}</Box>}
        </Stack>
      )}
      <Box sx={{ flex: 1, minWidth: 0, ...(flush ? {} : { p: 2.5, pt: title || action ? 2 : 2.5 }), ...contentSx }}>
        {children}
      </Box>
    </Paper>
  );
}
