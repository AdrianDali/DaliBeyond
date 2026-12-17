import { useState } from 'react';
import { Box, ButtonBase, Collapse, Paper, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';

import { focusRing, fonts, motion, palette, stationColors, status, tabular, transition, type } from '../../../../theme/tokens';
import { CONNECTION } from '../../labels';
import StatusBadge from '../StatusBadge';

const SEVERITY = {
  critical: { label: 'Críticas', one: 'crítica', tone: status.danger },
  warning: { label: 'Advertencias', one: 'advertencia', tone: status.warning },
  info: { label: 'Avisos', one: 'aviso', tone: status.info },
};
const KIND = { all: 'Todas', device: 'Monolitos', screen: 'Pantallas' };
/** Con más incidencias que esto, el panel arranca plegado para no empujar el resto de la página. */
const AUTO_COLLAPSE = 4;

/**
 * Incidencias de equipos: una línea de resumen con los conteos por severidad y un panel
 * desplegable con el detalle. Sin superficies rojas grandes: el rojo se reserva para el punto y
 * el conteo de lo crítico. Cada incidencia lleva al equipo afectado.
 */
export default function IncidentPanel({ incidents, stageLabel, onLocate }) {
  const [open, setOpen] = useState(() => incidents.length <= AUTO_COLLAPSE);
  const [kind, setKind] = useState('all');
  const counts = Object.fromEntries(Object.keys(SEVERITY).map((k) => [k, incidents.filter((i) => i.severity === k).length]));
  const top = counts.critical ? 'critical' : counts.warning ? 'warning' : 'info';
  const shown = incidents.filter((i) => kind === 'all' || i.kind === kind || (kind === 'device' && i.kind === 'station'));

  if (!incidents.length) {
    return (
      <Paper id="incidencias" sx={{ mb: 2, px: 2, py: 1.25, display: 'flex', alignItems: 'center', gap: 1.25 }}>
        <CheckCircleOutlineRoundedIcon sx={{ color: palette.green, fontSize: 20 }} />
        <Typography variant="body2" sx={{ fontWeight: 500 }}>Sin incidencias de equipos</Typography>
        <Typography variant="caption" sx={{ color: palette.textMuted }}>Todos los equipos activos reportan con normalidad.</Typography>
      </Paper>
    );
  }

  return (
    <Paper id="incidencias" component="section" aria-label="Incidencias de equipos" sx={{ mb: 2, overflow: 'hidden',
      borderColor: SEVERITY[top].tone.border, boxShadow: `inset 3px 0 0 ${SEVERITY[top].tone.fg}` }}>
      <ButtonBase onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls="incidencias-detalle" sx={{
        width: '100%', justifyContent: 'flex-start', gap: 1.5, px: 2, py: 1.25, textAlign: 'left', flexWrap: 'wrap',
        transition: transition(), '&:hover': { backgroundColor: palette.surfaceAlt }, '&.Mui-focusVisible': { ...focusRing, outlineOffset: -2 },
      }}>
        <ReportProblemOutlinedIcon sx={{ color: SEVERITY[top].tone.fg, fontSize: 20 }} />
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {incidents.length === 1 ? '1 equipo requiere atención' : `${incidents.length} equipos requieren atención`}
        </Typography>
        <Stack direction="row" spacing={0.75}>
          {Object.entries(SEVERITY).filter(([k]) => counts[k]).map(([k, meta]) => (
            <StatusBadge key={k} tone={k === 'critical' ? 'danger' : k}
              label={`${counts[k]} ${counts[k] === 1 ? meta.one : meta.label.toLowerCase()}`} />
          ))}
        </Stack>
        {stageLabel && (
          <Typography variant="caption" sx={{ color: palette.textMuted, display: { xs: 'none', md: 'block' } }}>
            Severidad según la etapa: {stageLabel.toLowerCase()}
          </Typography>
        )}
        <Box sx={{ flex: 1 }} />
        <Typography variant="caption" sx={{ color: palette.textSecondary }}>{open ? 'Ocultar' : 'Ver detalle'}</Typography>
        <ExpandMoreRoundedIcon sx={{ color: palette.textMuted, transform: open ? 'rotate(180deg)' : 'none',
          transition: `transform ${motion.slow}ms ${motion.easing}` }} />
      </ButtonBase>

      <Collapse in={open} timeout={motion.layout} id="incidencias-detalle">
        <Box sx={{ borderTop: `1px solid ${palette.divider}` }}>
          <Stack direction="row" sx={{ px: 2, py: 1, alignItems: 'center' }}>
            <ToggleButtonGroup exclusive size="small" value={kind} onChange={(_, v) => v && setKind(v)} aria-label="Tipo de equipo">
              {Object.entries(KIND).map(([k, label]) => (
                <ToggleButton key={k} value={k}>
                  {label}
                  <Box component="span" sx={{ ml: 0.75, color: palette.textMuted, ...tabular }}>
                    {k === 'all' ? incidents.length : incidents.filter((i) => i.kind === k || (k === 'device' && i.kind === 'station')).length}
                  </Box>
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          </Stack>
          <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none', maxHeight: 320, overflowY: 'auto' }}>
            {shown.map((incident) => (
              <Box component="li" key={incident.key}>
                <ButtonBase onClick={() => onLocate(incident)} sx={{
                  width: '100%', display: 'grid', alignItems: 'center', textAlign: 'left', columnGap: 1.5, rowGap: 0.25, px: 2, py: 1,
                  gridTemplateColumns: { xs: '10px 44px 1fr auto', md: '10px 44px minmax(140px, 220px) 150px 1fr auto' },
                  borderTop: `1px solid ${palette.divider}`, transition: transition(),
                  '&:hover': { backgroundColor: palette.surfaceAlt, '& .locate': { opacity: 1 } },
                  '&.Mui-focusVisible': { ...focusRing, outlineOffset: -2 },
                }} aria-label={`${incident.target}: ${CONNECTION[incident.state].label}, ${SEVERITY[incident.severity].one}. ${incident.detail}. Ir al equipo`}>
                  <Box aria-hidden sx={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: SEVERITY[incident.severity].tone.fg }} />
                  <Typography variant="body2" sx={{ fontWeight: 700, color: stationColors[incident.station] || palette.text, ...tabular }}>
                    {incident.station || '—'}
                  </Typography>
                  <Typography variant="body2" noWrap sx={{ fontFamily: incident.mono ? fonts.mono : undefined, fontSize: type.small }}>
                    {incident.target}
                  </Typography>
                  <Box sx={{ display: { xs: 'none', md: 'block' } }}><StatusBadge variant="text" map={CONNECTION} value={incident.state} /></Box>
                  <Typography variant="caption" sx={{ color: palette.textSecondary, gridColumn: { xs: '2 / 4', md: 'auto' } }}>
                    {incident.detail}
                  </Typography>
                  <ArrowForwardRoundedIcon className="locate" aria-hidden
                    sx={{ fontSize: 16, color: palette.textMuted, opacity: 0.4, transition: transition(['opacity']), gridRow: { xs: '1', md: 'auto' }, gridColumn: { xs: 4, md: 'auto' } }} />
                </ButtonBase>
              </Box>
            ))}
            {shown.length === 0 && (
              <Typography component="li" variant="caption" sx={{ display: 'block', px: 2, py: 2, color: palette.textMuted }}>
                Sin incidencias de este tipo.
              </Typography>
            )}
          </Box>
        </Box>
      </Collapse>
    </Paper>
  );
}
