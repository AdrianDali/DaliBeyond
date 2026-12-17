import { Box, ButtonBase, Paper, Skeleton, Stack, Tooltip, Typography } from '@mui/material';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import { motion as m } from 'motion/react';
import { Link as RouterLink } from 'react-router-dom';

import AnimatedNumber from '../../../components/motion/AnimatedNumber';
import { useValueChange } from '../../../hooks/useValueChange';
import { ease } from '../../../theme/motion';
import { focusRing, motion, palette, radius, status, tabular, transition, type } from '../../../theme/tokens';

/**
 * KPI compacto: etiqueta, número, contexto y, opcional, una barra de proporción.
 * - Con `to` es un enlace real al módulo (teclado y lector de pantalla) y lo comunica con el
 *   chevron y la elevación al pasar el cursor. Sin `to` es informativo y no reacciona.
 * - El número cuenta al abrir y transiciona solo cuando cambia; si sube, muestra "+N" un momento.
 * - `info` explica cómo se calcula (tooltip).
 * - `tone` solo marca el número cuando requiere atención (p. ej. pendientes por moderar).
 */
export default function MetricCard({ label, value, unit, context, ratio, tone, icon, to, info, loading = false }) {
  const accent = tone ? status[tone].fg : palette.text;
  const { delta, version } = useValueChange(value);
  const rose = version > 0 && delta > 0;

  const body = (
    <Stack spacing={1} sx={{ p: 2, width: '100%', minHeight: 120, textAlign: 'left' }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', color: palette.textSecondary }}>
        {icon && <Box sx={{ display: 'flex', '& svg': { fontSize: 18 } }} aria-hidden>{icon}</Box>}
        <Typography variant="body2" sx={{ flex: 1, color: 'inherit', fontSize: type.small, fontWeight: 500 }}>{label}</Typography>
        {to && (
          <ChevronRightRoundedIcon className="metric-chevron" aria-hidden sx={{ fontSize: 18, color: palette.textMuted,
            opacity: 0.5, transition: `${transition(['opacity', 'color'])}, transform ${motion.base}ms ${motion.easing}` }} />
        )}
      </Stack>
      {loading ? <Skeleton width="50%" height={36} /> : (
        <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline' }}>
          <Typography component="p" sx={{ fontSize: type.metric, fontWeight: 600, lineHeight: 1.1, color: accent, ...tabular }}>
            <AnimatedNumber value={value} />
            {unit && <Box component="span" sx={{ fontSize: type.body, fontWeight: 400, color: palette.textMuted, ml: 0.5 }}>{unit}</Box>}
          </Typography>
          {rose && (
            // Se vuelve a montar con cada cambio (key) y se desvanece solo: nada de timers.
            <Box key={version} component="span" aria-hidden sx={{
              fontSize: type.caption, fontWeight: 600, color: palette.green, ...tabular,
              animation: `deltaIn 4s ${motion.easingOut} forwards`,
              '@keyframes deltaIn': {
                '0%': { opacity: 0, transform: 'translateY(4px)' },
                '8%': { opacity: 1, transform: 'none' },
                '75%': { opacity: 1 },
                '100%': { opacity: 0 },
              },
            }}>
              +{delta}
            </Box>
          )}
        </Stack>
      )}
      {ratio !== undefined && ratio !== null && (
        <Box sx={{ height: 3, borderRadius: 2, backgroundColor: palette.track, overflow: 'hidden' }} aria-hidden>
          <m.div initial={{ scaleX: 0 }} animate={{ scaleX: Math.max(0, Math.min(1, ratio)) }}
            transition={{ duration: 0.6, ease: ease.out }}
            style={{ height: '100%', backgroundColor: palette.gold, transformOrigin: 'left' }} />
        </Box>
      )}
      {context && <Typography variant="caption" sx={{ color: palette.textMuted, mt: 'auto !important' }}>{context}</Typography>}
    </Stack>
  );

  const card = (
    <Paper sx={{
      display: 'flex', overflow: 'hidden', height: '100%',
      transition: `${transition(['border-color', 'background-color'])}, transform ${motion.base}ms ${motion.easing}`,
      ...(to && {
        '&:hover': { borderColor: palette.borderStrong, backgroundColor: palette.surfaceAlt, transform: 'translateY(-1px)',
          '& .metric-chevron': { opacity: 1, color: palette.text, transform: 'translateX(2px)' } },
        '&:active': { transform: 'translateY(0)' },
      }),
    }}>
      {to ? (
        <ButtonBase component={RouterLink} to={to} aria-label={`${label}: ${value}. Abrir`} sx={{ flex: 1, alignItems: 'stretch',
          borderRadius: `${radius.lg}px`, '&.Mui-focusVisible': { ...focusRing, outlineOffset: -2 } }}>
          {body}
        </ButtonBase>
      ) : body}
    </Paper>
  );

  return info ? <Tooltip title={info} enterDelay={600} describeChild>{card}</Tooltip> : card;
}
