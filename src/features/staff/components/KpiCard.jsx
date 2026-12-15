import { Box, Paper, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';

import { palette } from '../../../theme/tokens';
import { formatNumber } from '../../../utils/format';

export default function KpiCard({ label, value, hint, icon, accent = palette.mint, onClick }) {
  return (
    <Paper onClick={onClick} sx={{ p: 2.25, borderRadius: 3, cursor: onClick ? 'pointer' : 'default',
      transition: 'border-color 160ms', '&:hover': onClick ? { borderColor: alpha(accent, 0.5) } : {} }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <Typography variant="body2" color="text.secondary">{label}</Typography>
        {icon && (
          <Box sx={{ width: 34, height: 34, borderRadius: 2, display: 'grid', placeItems: 'center',
            backgroundColor: alpha(accent, 0.12), color: accent, '& svg': { fontSize: 20 } }}>
            {icon}
          </Box>
        )}
      </Stack>
      <Typography sx={{ fontSize: '2rem', fontWeight: 700, lineHeight: 1.2, mt: 0.5 }}>{formatNumber(value)}</Typography>
      {hint && <Typography variant="caption" color="text.secondary">{hint}</Typography>}
    </Paper>
  );
}
