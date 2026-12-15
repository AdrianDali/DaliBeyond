import { Box, Tooltip, Typography } from '@mui/material';

import { bandColors, palette, radius, status, tabular, type } from '../../../theme/tokens';
import { shortTitle } from '../../guest/pulse';

const INITIAL = { environmental: 'E', corporate: 'C' };

/**
 * Resultado compacto de un diagnóstico: "E 68" con el color de su nivel, o "C · en curso".
 * El nivel va en el tooltip y en el texto accesible, no solo en el color.
 */
export default function AssessmentScore({ assessment }) {
  const done = assessment.status === 'COMPLETED';
  const color = done ? bandColors[assessment.color] || palette.text : status.progress.fg;
  const label = `${shortTitle(assessment.title)}: ${done ? `${assessment.score}, ${assessment.band}` : 'en curso'}`;
  return (
    <Tooltip title={label}>
      <Box component="span" aria-label={label} sx={{
        display: 'inline-flex', alignItems: 'center', gap: 0.75, height: 24, px: 0.75, borderRadius: `${radius.sm}px`,
        border: `1px solid ${palette.border}`, backgroundColor: palette.bgElevated, fontSize: type.caption, whiteSpace: 'nowrap',
      }}>
        <Typography component="span" sx={{ fontSize: 'inherit', color: palette.textMuted, fontWeight: 600 }}>
          {INITIAL[assessment.slug] || assessment.slug.charAt(0).toUpperCase()}
        </Typography>
        <Typography component="span" sx={{ fontSize: 'inherit', fontWeight: 600, color, ...tabular }}>
          {done ? assessment.score : 'en curso'}
        </Typography>
      </Box>
    </Tooltip>
  );
}
