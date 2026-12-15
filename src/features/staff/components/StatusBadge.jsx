import { Box } from '@mui/material';

import { radius, status as tones, type } from '../../../theme/tokens';

/**
 * Estado con punto + texto: nunca depende solo del color (WCAG 1.4.1).
 * - `map` + `value`: uno de los diccionarios de labels.js.
 * - `tone` + `label`: estado libre.
 * `variant="chip"` lo enmarca (tablas, tarjetas); `variant="text"` es solo punto y texto (líneas densas).
 */
export default function StatusBadge({ map, value, tone, label, variant = 'chip', pulse = false, title, sx }) {
  const entry = map ? map[value] : null;
  const t = tones[tone || entry?.tone] || tones.neutral;
  const text = label ?? entry?.label ?? value ?? '—';
  const chip = variant === 'chip';
  return (
    <Box component="span" title={title} sx={{
      display: 'inline-flex', alignItems: 'center', gap: 0.75, whiteSpace: 'nowrap', lineHeight: 1,
      fontSize: type.caption, fontWeight: 500, color: chip ? t.fg : 'text.secondary',
      ...(chip && { height: 24, px: 1, borderRadius: `${radius.sm}px`, backgroundColor: t.bg,
        border: `1px solid ${t.border}` }),
      ...sx,
    }}>
      <Box component="span" aria-hidden sx={{
        width: 6, height: 6, borderRadius: '50%', backgroundColor: t.fg, flexShrink: 0,
        ...(pulse && {
          animation: 'badgePulse 2s ease-out infinite',
          '@keyframes badgePulse': {
            '0%': { boxShadow: `0 0 0 0 ${t.border}` },
            '70%': { boxShadow: '0 0 0 5px transparent' },
            '100%': { boxShadow: '0 0 0 0 transparent' },
          },
        }),
      }} />
      {text}
    </Box>
  );
}
