import { Chip } from '@mui/material';
import { alpha } from '@mui/material/styles';

import { palette } from '../../../theme/tokens';

/** Chip con color de estado sobre fondo translúcido. `map` es uno de los diccionarios de labels.js. */
export default function StatusChip({ map, value, size = 'small', sx }) {
  const entry = map[value] || { label: value || '—', color: palette.textSecondary };
  return (
    <Chip size={size} label={entry.label}
      sx={{ color: entry.color, backgroundColor: alpha(entry.color, 0.12), border: `1px solid ${alpha(entry.color, 0.3)}`,
        ...sx }} />
  );
}
