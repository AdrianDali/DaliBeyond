import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Box, Button, IconButton, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  ToggleButton, ToggleButtonGroup, Tooltip, Typography, useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import TvRoundedIcon from '@mui/icons-material/TvRounded';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import MemoryRoundedIcon from '@mui/icons-material/MemoryRounded';
import PauseRoundedIcon from '@mui/icons-material/PauseRounded';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined';
import HelpOutlineRoundedIcon from '@mui/icons-material/HelpOutlineRounded';
import SensorsOffRoundedIcon from '@mui/icons-material/SensorsOffRounded';
import NfcRoundedIcon from '@mui/icons-material/NfcRounded';

import { staffApi } from '../../../api/staff';
import { ErrorState } from '../../../components/ui';
import { usePolling } from '../../../hooks/usePolling';
import { fonts, palette, radius, stationColors, status as tones, tabular, type } from '../../../theme/tokens';
import { formatTime, timeAgo } from '../../../utils/format';
import EmptyState from '../components/EmptyState';
import PageHeader from '../components/PageHeader';
import SectionCard from '../components/SectionCard';
import { CardGridSkeleton } from '../components/Skeletons';
import StatusBadge from '../components/StatusBadge';
import { CONNECTION, EXPERIENCE_TYPE, INTERACTION_ISSUES, INTERACTION_STATUS } from '../labels';
import { buildEquipmentModel } from '../equipmentModel';
import { useStaffAuth } from '../StaffAuth';
import { useStaffData } from '../useStaffData';

const FEED_LIMIT = 120;
const SCREEN_KIND = { COLLECTIVE_WALL: 'Muro colectivo', SCENE: 'Escenas del Challenge' };

/**
 * Hora del servidor "ahora": la del último `server_time` más lo transcurrido desde que llegó
 * (`receivedAt`, registrado al recibir la respuesta). Avanza cada 5 s para refrescar los "hace X".
 */
function useServerNow(data) {
  const [localNow, setLocalNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setLocalNow(Date.now()), 5000);
    return () => window.clearInterval(id);
  }, []);
  if (!data) return localNow;
  return new Date(data.server_time).getTime() + Math.max(0, localNow - data.receivedAt);
}

const loadEquipment = () => staffApi.equipment().then((d) => ({ ...d, receivedAt: Date.now() }));

/** Centro de operaciones: estado de cada ESP32 y pantalla, incidencias y bitácora en vivo. */
export default function EquipmentPage() {
  const { data, error, loading, reload, updatedAt } = useStaffData(loadEquipment, [], { interval: 10000 });
  const now = useServerNow(data);

  const model = useMemo(() => (data ? buildEquipmentModel(data, now) : null), [data, now]);

  if (loading && !data) {
    return <><PageHeader title="Monolitos y pantallas" /><CardGridSkeleton count={6} min={200} /></>;
  }
  if (error && !data) return <ErrorState error={error} onRetry={reload} minHeight="60vh" />;

  const { summary, stations, screens, incidents } = model;
  return (
    <>
      <PageHeader
        title="Monolitos y pantallas"
        description="Estado de cada ESP32 y de las pantallas según su último reporte al servidor. Los ESP32 reportan cada 60 s."
        meta={updatedAt && (
          <Typography variant="caption" sx={{ color: palette.textMuted }}>
            Última sincronización {formatTime(new Date(updatedAt).toISOString())} · se actualiza cada 10 s
          </Typography>
        )}
      />

      <Box sx={{ display: 'grid', gap: 1.5, mb: 2, gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' } }}>
        <SummaryTile label="Monolitos en línea" value={`${summary.devicesUp} de ${summary.devices}`}
          tone={summary.devices === 0 ? 'neutral' : summary.devicesDown ? 'danger' : 'success'}
          note={summary.devices === 0 ? 'Sin ESP32 registrados' : summary.devicesDown ? `${summary.devicesDown} desconectados` : 'Todos reportando'} />
        <SummaryTile label="Conexión inestable" value={summary.unstable} tone={summary.unstable ? 'warning' : 'success'}
          note="Perdieron al menos un heartbeat" />
        <SummaryTile label="Pantallas en línea" value={`${summary.screensUp} de ${summary.screens}`}
          tone={summary.screens === 0 ? 'neutral' : summary.screensUp < summary.screens ? 'danger' : 'success'}
          note={summary.screensUp < summary.screens ? `${summary.screens - summary.screensUp} sin reportar` : 'Todas reportando'} />
        <SummaryTile label="Incidencias de equipos" value={incidents.length} tone={incidents.length ? 'danger' : 'success'}
          note={incidents.length ? 'Revisa la lista de abajo' : 'Sin incidencias'} />
      </Box>

      {incidents.length > 0 && (
        <Paper role="alert" sx={{ mb: 2, borderColor: tones.danger.border, backgroundColor: tones.danger.bg, overflow: 'hidden' }}>
          <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', px: 2, py: 1.25 }}>
            <ReportProblemOutlinedIcon sx={{ color: tones.danger.fg, fontSize: 20 }} />
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {incidents.length === 1 ? '1 equipo requiere atención' : `${incidents.length} equipos requieren atención`}
            </Typography>
          </Stack>
          <Box component="ul" sx={{ m: 0, px: 2, pb: 1.25, pt: 0, listStyle: 'none' }}>
            {incidents.map((incident) => (
              <Stack component="li" key={incident.key} direction="row" spacing={1.5} sx={{ alignItems: 'center', py: 0.5 }}>
                <Typography variant="body2" sx={{ fontWeight: 600, width: 44, color: stationColors[incident.station] || palette.text }}>
                  {incident.station || '—'}
                </Typography>
                <Typography variant="body2" sx={{ fontFamily: incident.mono ? fonts.mono : undefined, fontSize: type.small }}>
                  {incident.target}
                </Typography>
                <StatusBadge map={CONNECTION} value={incident.state} />
                <Typography variant="caption" sx={{ color: palette.textSecondary }}>{incident.detail}</Typography>
              </Stack>
            ))}
          </Box>
        </Paper>
      )}

      <Box sx={{ display: 'grid', gap: 1.5, mb: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' } }}>
        {stations.map((station) => <StationCard key={station.code} station={station} now={now} />)}
      </Box>

      <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', lg: '4fr 8fr' }, alignItems: 'start' }}>
        <SectionCard title="Pantallas" subtitle="Sondean al servidor cada 2.5 s" flush
          action={(
            <Tooltip title="Para configurar una TV nueva, ábrela con el enlace que incluye su key (comando guest_link --screens o Django Admin → Pantallas). La key queda guardada en ese navegador.">
              <IconButton size="small" aria-label="Cómo configurar una pantalla"><HelpOutlineRoundedIcon fontSize="small" /></IconButton>
            </Tooltip>
          )}>
          {screens.length === 0 ? <EmptyState dense icon={<TvRoundedIcon />} title="Sin pantallas registradas" /> : (
            <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
              {screens.map((screen) => <ScreenRow key={screen.code} screen={screen} now={now} />)}
            </Box>
          )}
        </SectionCard>
        <LiveFeed stations={data.stations} />
      </Box>
    </>
  );
}

function SummaryTile({ label, value, note, tone }) {
  const t = tones[tone] || tones.neutral;
  return (
    <Paper sx={{ p: 2 }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <Box aria-hidden sx={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: t.fg }} />
        <Typography variant="body2" sx={{ color: palette.textSecondary, fontSize: type.small }}>{label}</Typography>
      </Stack>
      <Typography sx={{ fontSize: type.metric, fontWeight: 600, mt: 0.5, lineHeight: 1.2, ...tabular,
        color: tone === 'danger' || tone === 'warning' ? t.fg : palette.text }}>
        {value}
      </Typography>
      <Typography variant="caption" sx={{ color: palette.textMuted }}>{note}</Typography>
    </Paper>
  );
}

function StationCard({ station, now }) {
  const color = stationColors[station.code] || palette.textSecondary;
  return (
    <Paper component="article" aria-label={`${station.code} ${station.name}: ${CONNECTION[station.state].label}`}
      sx={{ p: 2, position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column', gap: 1.5,
        '&::before': { content: '""', position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, backgroundColor: color } }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline' }}>
            <Typography sx={{ fontWeight: 700, fontSize: type.title, color, ...tabular }}>{station.code}</Typography>
            <Typography variant="body2" noWrap sx={{ fontWeight: 500 }}>{station.name}</Typography>
          </Stack>
          <Typography variant="caption" sx={{ color: palette.textMuted }}>{EXPERIENCE_TYPE[station.type] || station.type}</Typography>
        </Box>
        <StatusBadge map={CONNECTION} value={station.state} pulse={station.state === 'ONLINE'} />
      </Stack>

      <Stack spacing={1}>
        {station.devices.length === 0 && (
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', p: 1.25, borderRadius: `${radius.md}px`,
            border: `1px dashed ${palette.borderStrong}` }}>
            <SensorsOffRoundedIcon sx={{ fontSize: 18, color: palette.textMuted }} />
            <Typography variant="caption" sx={{ color: palette.textSecondary }}>Sin ESP32 asignado. Asígnalo en Django Admin.</Typography>
          </Stack>
        )}
        {station.devices.map((device) => (
          <Box key={device.code} sx={{ p: 1.25, borderRadius: `${radius.md}px`, backgroundColor: palette.bgElevated,
            border: `1px solid ${palette.border}` }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <MemoryRoundedIcon sx={{ fontSize: 16, color: palette.textMuted }} />
              <Typography variant="body2" noWrap sx={{ fontFamily: fonts.mono, fontSize: type.small, flex: 1 }}>{device.code}</Typography>
              <StatusBadge variant="text" map={CONNECTION} value={device.state} />
            </Stack>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'auto 1fr', columnGap: 1.5, rowGap: 0.25, mt: 1 }}>
              <Meta label="Heartbeat">
                {device.last_seen_at ? (
                  <Tooltip title={formatTime(device.last_seen_at)}><span>{timeAgo(device.last_seen_at, now)}</span></Tooltip>
                ) : 'Nunca'}
              </Meta>
              <Meta label="Firmware">{device.firmware_version ? `v${device.firmware_version}` : '—'}</Meta>
            </Box>
          </Box>
        ))}
      </Stack>

      <Typography variant="caption" sx={{ color: palette.textMuted, mt: 'auto' }}>
        Última lectura:{' '}
        <Box component="span" sx={{ color: palette.textSecondary }}>
          {station.last_interaction_at ? `${timeAgo(station.last_interaction_at, now)} · ${formatTime(station.last_interaction_at)}` : 'ninguna'}
        </Box>
      </Typography>
    </Paper>
  );
}

function Meta({ label, children }) {
  return (
    <>
      <Typography variant="caption" sx={{ color: palette.textMuted }}>{label}</Typography>
      <Typography variant="caption" sx={{ color: palette.textSecondary, ...tabular }}>{children}</Typography>
    </>
  );
}

function ScreenRow({ screen, now }) {
  return (
    <Stack component="li" direction="row" spacing={1.5} sx={{ alignItems: 'center', px: 2.5, py: 1.5,
      borderTop: `1px solid ${palette.divider}` }}>
      <TvRoundedIcon sx={{ color: palette.textMuted, fontSize: 20 }} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="body2" noWrap sx={{ fontWeight: 500 }}>{screen.name}</Typography>
        <Typography variant="caption" component="div" sx={{ color: palette.textMuted }} noWrap>
          {SCREEN_KIND[screen.kind] || screen.kind}{screen.station ? ` · ${screen.station}` : ''} ·{' '}
          {screen.last_seen_at ? timeAgo(screen.last_seen_at, now) : 'nunca abierta'}
        </Typography>
      </Box>
      <StatusBadge map={CONNECTION} value={screen.state} />
      <Tooltip title="Abrir la vista en otra pestaña">
        <IconButton size="small" component="a" href={`/screen/${screen.code}`} target="_blank" rel="noopener"
          aria-label={`Abrir ${screen.name} en otra pestaña`}>
          <OpenInNewRoundedIcon fontSize="small" />
        </IconButton>
      </Tooltip>
    </Stack>
  );
}

// ─── Bitácora en vivo ───────────────────────────────────────────────────────────────────────

function LiveFeed({ stations }) {
  const [station, setStation] = useState('');
  const [result, setResult] = useState('');
  return (
    <SectionCard title="Lecturas en vivo" subtitle="Cada cubo o botón que leen los monolitos" flush>
      <Stack direction="row" spacing={1} useFlexGap sx={{ px: 2.5, pb: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
        <ToggleButtonGroup exclusive size="small" value={station} onChange={(_, v) => v !== null && setStation(v)} aria-label="Monolito">
          <ToggleButton value="">Todos</ToggleButton>
          {stations.map((s) => (
            <ToggleButton key={s.code} value={s.code} aria-label={`${s.code} ${s.name}`}>
              <Box aria-hidden sx={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: stationColors[s.code], mr: 0.75 }} />
              {s.code}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
        <ToggleButtonGroup exclusive size="small" value={result} onChange={(_, v) => v !== null && setResult(v)} aria-label="Resultado">
          <ToggleButton value="">Todas</ToggleButton>
          <ToggleButton value="OK">Correctas</ToggleButton>
          <ToggleButton value="ISSUES">Incidencias</ToggleButton>
        </ToggleButtonGroup>
      </Stack>
      {/* `key`: al cambiar un filtro, la bitácora empieza de cero con ese filtro en el servidor. */}
      <FeedBody key={`${station}|${result}`} filters={{ station: station || undefined, status: result || undefined }} />
    </SectionCard>
  );
}

function FeedBody({ filters }) {
  const theme = useTheme();
  const compact = useMediaQuery(theme.breakpoints.down('md'));
  const { handleAuthError } = useStaffAuth();
  const [items, setItems] = useState([]);
  const [buffer, setBuffer] = useState([]);
  const [paused, setPaused] = useState(false);
  const [fresh, setFresh] = useState(() => new Set());
  const [loaded, setLoaded] = useState(false);
  const lastId = useRef(0);
  const pausedRef = useRef(paused);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  const merge = (current, incoming) => {
    const seen = new Set(current.map((i) => i.id));
    return [...incoming.filter((i) => !seen.has(i.id)), ...current].slice(0, FEED_LIMIT);
  };

  const poll = useCallback(async () => {
    try {
      const { items: incoming } = await staffApi.interactions(lastId.current, filters);
      setLoaded(true);
      if (!incoming.length) return;
      const isFirst = lastId.current === 0;
      lastId.current = Math.max(lastId.current, incoming[0].id);
      if (pausedRef.current && !isFirst) {
        setBuffer((current) => merge(current, incoming));
        return;
      }
      setItems((current) => merge(current, incoming));
      setFresh(isFirst ? new Set() : new Set(incoming.map((i) => i.id)));
    } catch (error) {
      handleAuthError(error);
      throw error;
    }
    // `filters` es estable durante la vida de este componente (cambia con su `key`).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handleAuthError]);

  usePolling(poll, 4000);

  const resume = () => {
    setItems((current) => merge(current, buffer));
    setFresh(new Set(buffer.map((i) => i.id)));
    setBuffer([]);
    setPaused(false);
  };

  const issues = items.filter((i) => INTERACTION_ISSUES.includes(i.status)).length;

  return (
    <>
      <Stack direction="row" spacing={1.5} sx={{ px: 2.5, pb: 1.25, alignItems: 'center', borderBottom: `1px solid ${palette.divider}` }}>
        <Box role="status" aria-live="polite" sx={{ display: 'flex', alignItems: 'center', gap: 1, flex: 1, minWidth: 0 }}>
          {paused ? (
            <StatusBadge tone="warning" label={buffer.length ? `En pausa · ${buffer.length} nuevas` : 'En pausa'} />
          ) : <StatusBadge tone="success" label="En vivo" pulse />}
          <Typography variant="caption" sx={{ color: palette.textMuted }} noWrap>
            {items.length} lecturas{issues ? ` · ${issues} con incidencia` : ''}
          </Typography>
        </Box>
        {paused ? (
          <Button size="small" variant="ghost" startIcon={<PlayArrowRoundedIcon />} onClick={resume}>
            Reanudar{buffer.length ? ` (${buffer.length})` : ''}
          </Button>
        ) : (
          <Button size="small" variant="ghost" startIcon={<PauseRoundedIcon />} onClick={() => setPaused(true)}>Pausar</Button>
        )}
      </Stack>

      {!loaded ? (
        <Box sx={{ p: 4, textAlign: 'center' }}><Typography variant="body2" sx={{ color: palette.textMuted }}>Cargando lecturas…</Typography></Box>
      ) : items.length === 0 ? (
        <EmptyState dense icon={<NfcRoundedIcon />} title="Sin lecturas"
          description={filters.station || filters.status ? 'No hay lecturas con estos filtros.' : 'Aparecerán aquí en cuanto un monolito lea un cubo.'} />
      ) : compact ? (
        <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none', maxHeight: 560, overflowY: 'auto' }}>
          {items.map((item) => <FeedCard key={item.id} item={item} fresh={fresh.has(item.id)} />)}
        </Box>
      ) : (
        <TableContainer sx={{ maxHeight: 560 }}>
          <Table size="small" stickyHeader aria-label="Lecturas en vivo">
            <TableHead>
              <TableRow>
                <TableCell sx={{ pl: 2.5 }}>Hora</TableCell>
                <TableCell>Monolito</TableCell>
                <TableCell>Invitado</TableCell>
                <TableCell>Resultado</TableCell>
                <TableCell sx={{ pr: 2.5 }}>Respuesta del monolito</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.id} sx={rowAnimation(fresh.has(item.id), INTERACTION_ISSUES.includes(item.status))}>
                  <TableCell sx={{ pl: 2.5, whiteSpace: 'nowrap', color: palette.textSecondary, ...tabular }}>{formatTime(item.created_at)}</TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>
                    <Box component="span" sx={{ fontWeight: 700, color: stationColors[item.station] }}>{item.station}</Box>
                    <Typography component="span" variant="caption" sx={{ color: palette.textMuted, ml: 1 }}>
                      {item.type === 'BUTTON' ? 'botón' : 'cubo'}
                    </Typography>
                  </TableCell>
                  <TableCell sx={{ maxWidth: 260 }}>
                    <Typography variant="body2" noWrap>{item.participant || 'Sin identificar'}</Typography>
                    <Typography variant="caption" noWrap component="div" sx={{ color: palette.textMuted }}>
                      {[item.cube_code, item.company].filter(Boolean).join(' · ') || item.device}
                    </Typography>
                  </TableCell>
                  <TableCell><StatusBadge map={INTERACTION_STATUS} value={item.status} /></TableCell>
                  <TableCell sx={{ pr: 2.5, color: palette.textSecondary, fontSize: type.small, maxWidth: 280 }}>
                    {item.display ? [item.display.line1, item.display.line2].filter(Boolean).join(' · ') : '—'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </>
  );
}

const rowAnimation = (fresh, issue) => ({
  ...(issue && { boxShadow: `inset 3px 0 0 ${tones.danger.fg}` }),
  ...(fresh && {
    animation: 'feedIn 1.6s ease-out',
    '@keyframes feedIn': { from: { backgroundColor: palette.surfaceSelected }, to: { backgroundColor: 'transparent' } },
  }),
});

function FeedCard({ item, fresh }) {
  return (
    <Box component="li" sx={{ px: 2, py: 1.25, borderBottom: `1px solid ${palette.divider}`,
      ...rowAnimation(fresh, INTERACTION_ISSUES.includes(item.status)) }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <Box component="span" sx={{ fontWeight: 700, color: stationColors[item.station] }}>{item.station}</Box>
        <Typography variant="caption" sx={{ color: palette.textMuted, ...tabular }}>{formatTime(item.created_at)}</Typography>
        <Box sx={{ flex: 1 }} />
        <StatusBadge map={INTERACTION_STATUS} value={item.status} />
      </Stack>
      <Typography variant="body2" noWrap sx={{ mt: 0.5 }}>{item.participant || 'Sin identificar'}</Typography>
      {item.display?.line1 && (
        <Typography variant="caption" sx={{ color: palette.textMuted }}>
          {[item.display.line1, item.display.line2].filter(Boolean).join(' · ')}
        </Typography>
      )}
    </Box>
  );
}
