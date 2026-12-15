import { Box, Stack, Typography } from '@mui/material';

import { palette, radius } from '../../../theme/tokens';

/** Estado vacío con propósito: qué pasa y, si aplica, qué hacer. */
export default function EmptyState({ icon, title, description, action, minHeight = 200, dense = false }) {
  return (
    <Stack spacing={1.25} sx={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center', minHeight,
      px: 3, py: dense ? 3 : 5 }}>
      {icon && (
        <Box aria-hidden sx={{ width: 40, height: 40, borderRadius: `${radius.md}px`, display: 'grid', placeItems: 'center',
          color: palette.textSecondary, backgroundColor: palette.surfaceRaised, '& svg': { fontSize: 22 } }}>
          {icon}
        </Box>
      )}
      <Typography variant="subtitle2" sx={{ color: palette.text }}>{title}</Typography>
      {description && (
        <Typography variant="body2" sx={{ color: palette.textSecondary, maxWidth: 380 }}>{description}</Typography>
      )}
      {action && <Box sx={{ pt: 0.5 }}>{action}</Box>}
    </Stack>
  );
}
