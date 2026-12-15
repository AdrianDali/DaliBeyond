import { Box } from '@mui/material';
import { motion as m } from 'motion/react';

import { ease } from '../../theme/motion';
import { palette } from '../../theme/tokens';

/**
 * Barra de proporción (0–1). Crece desde la izquierda al montarse y se desplaza suavemente cuando
 * cambia el valor. Anima `transform`, no `width`: no recalcula el layout de la página.
 * `min` asegura que un valor mayor que cero se vea aunque sea muy pequeño.
 */
export default function GrowBar({ value, color = palette.mint, height = 6, min = 0, delay = 0, opacity = 1, sx, ...props }) {
  const clamped = Math.max(0, Math.min(1, value || 0));
  const shown = clamped > 0 ? Math.max(clamped, min) : 0;
  return (
    <Box sx={{ height, borderRadius: height / 2, backgroundColor: palette.track, overflow: 'hidden', ...sx }} {...props}>
      <m.div initial={{ scaleX: 0 }} animate={{ scaleX: shown }} transition={{ duration: 0.6, ease: ease.out, delay }}
        style={{ height: '100%', width: '100%', backgroundColor: color, opacity, transformOrigin: 'left', borderRadius: height / 2 }} />
    </Box>
  );
}
