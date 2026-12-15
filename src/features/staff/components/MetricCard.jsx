import { Box, ButtonBase, Paper, Skeleton, Stack, Typography } from '@mui/material';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import { Link as RouterLink } from 'react-router-dom';

import { focusRing, palette, radius, status, tabular, transition, type } from '../../../theme/tokens';
import { formatNumber } from '../../../utils/format';

/**
 * KPI compacto: etiqueta, número, contexto y, opcional, una barra de proporción.
 * Con `to` se vuelve un enlace real (teclado y lector de pantalla), no un div con onClick.
 * `tone` solo marca el número cuando requiere atención (p. ej. pendientes por moderar).
 */
export default function MetricCard({ label, value, unit, context, ratio, tone, icon, to, loading = false }) {
  const accent = tone ? status[tone].fg : palette.text;
  const body = (
    <Stack spacing={1} sx={{ p: 2, width: '100%', minHeight: 116, textAlign: 'left' }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', color: palette.textSecondary }}>
        {icon && <Box sx={{ display: 'flex', '& svg': { fontSize: 18 } }} aria-hidden>{icon}</Box>}
        <Typography variant="body2" sx={{ flex: 1, color: 'inherit', fontSize: type.small }}>{label}</Typography>
        {to && <ChevronRightRoundedIcon className="metric-chevron" sx={{ fontSize: 18, opacity: 0, transition: transition(['opacity']) }} />}
      </Stack>
      {loading ? <Skeleton width="50%" height={36} /> : (
        <Typography component="p" sx={{ fontSize: type.metric, fontWeight: 600, lineHeight: 1.1, color: accent, ...tabular }}>
          {formatNumber(value)}
          {unit && <Box component="span" sx={{ fontSize: type.body, fontWeight: 400, color: palette.textMuted, ml: 0.5 }}>{unit}</Box>}
        </Typography>
      )}
      {ratio !== undefined && ratio !== null && (
        <Box sx={{ height: 3, borderRadius: 2, backgroundColor: palette.track, overflow: 'hidden' }} aria-hidden>
          <Box sx={{ height: '100%', width: `${Math.max(0, Math.min(1, ratio)) * 100}%`, backgroundColor: palette.mint,
            transition: transition(['width'], 250) }} />
        </Box>
      )}
      {context && <Typography variant="caption" sx={{ color: palette.textMuted, mt: 'auto !important' }}>{context}</Typography>}
    </Stack>
  );

  return (
    <Paper sx={{ display: 'flex', overflow: 'hidden', transition: transition(),
      ...(to && { '&:hover': { borderColor: palette.borderStrong, '& .metric-chevron': { opacity: 1 } } }) }}>
      {to ? (
        <ButtonBase component={RouterLink} to={to} sx={{ flex: 1, alignItems: 'stretch', borderRadius: `${radius.lg}px`,
          '&.Mui-focusVisible': { ...focusRing, outlineOffset: -2 } }}>
          {body}
        </ButtonBase>
      ) : body}
    </Paper>
  );
}
