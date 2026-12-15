import { useCallback, useRef, useState } from 'react';
import {
  Box, Button, Chip, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography,
} from '@mui/material';
import SensorsRoundedIcon from '@mui/icons-material/SensorsRounded';
import TvRoundedIcon from '@mui/icons-material/TvRounded';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import MemoryRoundedIcon from '@mui/icons-material/MemoryRounded';

import { staffApi } from '../../../api/staff';
import { ErrorState, LoadingState, StatusDot } from '../../../components/ui';
import { usePolling } from '../../../hooks/usePolling';
import { palette, stationColors } from '../../../theme/tokens';
import { formatTime, timeAgo } from '../../../utils/format';
import SectionCard from '../components/SectionCard';
import StaffHeader from '../components/StaffHeader';
import StatusChip from '../components/StatusChip';
import { EXPERIENCE_TYPE, INTERACTION_STATUS } from '../labels';
import { useStaffAuth } from '../StaffAuth';
import { useStaffData } from '../useStaffData';

const FEED_LIMIT = 60;

/** Estado de los monolitos (ESP32), las pantallas y la bitácora de lecturas en vivo. */
export default function EquipmentPage() {
  const { data, error, loading, reload } = useStaffData(() => staffApi.equipment(), [], { interval: 10000 });

  if (loading && !data) return <LoadingState minHeight="60vh" />;
  if (error && !data) return <ErrorState error={error} onRetry={reload} minHeight="60vh" />;

  const devices = data.stations.flatMap((s) => s.devices);
  const online = devices.filter((d) => d.online).length;

  return (
    <>
      <StaffHeader icon={<SensorsRoundedIcon />} title="Monolitos y pantallas"
        description="Conexión de cada ESP32 (heartbeat cada 60 s) y de las pantallas del evento."
        live updatedAt={data.server_time}
        actions={<Chip variant="outlined" label={`${online} de ${devices.length} ESP32 en línea`}
          sx={{ color: online === devices.length ? palette.mint : palette.orange }} />} />

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', mb: 2 }}>
        {data.stations.map((station) => <StationCard key={station.code} station={station} />)}
      </Box>

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', lg: '4fr 8fr' } }}>
        <SectionCard title="Pantallas" subtitle="Muro colectivo y escenas del Challenge">
          <Stack spacing={1.5}>
            {data.screens.map((screen) => (
              <Paper key={screen.code} sx={{ p: 2, borderRadius: 2.5, backgroundColor: palette.bgElevated }}>
                <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                  <TvRoundedIcon sx={{ color: palette.textSecondary }} />
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="body2" fontWeight={500} noWrap>{screen.name}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {screen.code}{screen.station ? ` · ${screen.station}` : ''} · {timeAgo(screen.last_seen_at)}
                    </Typography>
                  </Box>
                  <StatusDot color={screen.online ? palette.mint : palette.red} pulse={screen.online} />
                </Stack>
                <Button size="small" href={`/screen/${screen.code}`} target="_blank" rel="noopener"
                  endIcon={<OpenInNewRoundedIcon sx={{ fontSize: 14 }} />} sx={{ mt: 1 }}>
                  Abrir vista
                </Button>
              </Paper>
            ))}
            <Typography variant="caption" color="text.secondary">
              La primera vez, la pantalla se abre con su key: /screen/código?key=… (se genera en Django Admin).
            </Typography>
          </Stack>
        </SectionCard>
        <LiveFeed />
      </Box>
    </>
  );
}

function StationCard({ station }) {
  const color = stationColors[station.code] || palette.textSecondary;
  return (
    <Paper sx={{ borderRadius: 3, p: 2.25, borderTop: `3px solid ${color}` }}>
      <Stack direction="row" sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <Box>
          <Typography variant="h6" sx={{ lineHeight: 1.2 }}>{station.code}</Typography>
          <Typography variant="body2" color="text.secondary">{station.name}</Typography>
        </Box>
        <Chip size="small" label={EXPERIENCE_TYPE[station.type] || station.type}
          sx={{ color, backgroundColor: `${color}1f` }} />
      </Stack>
      <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 1 }}>
        Última lectura: {station.last_interaction_at ? `${formatTime(station.last_interaction_at)} (${timeAgo(station.last_interaction_at)})` : 'ninguna'}
        {!station.is_active && ' · estación inactiva'}
      </Typography>
      <Stack spacing={1} sx={{ mt: 1.5 }}>
        {station.devices.length === 0 && (
          <Typography variant="body2" sx={{ color: palette.orange }}>Sin ESP32 asignado</Typography>
        )}
        {station.devices.map((device) => (
          <Stack key={device.code} direction="row" spacing={1.25}
            sx={{ alignItems: 'center', p: 1.25, borderRadius: 2, backgroundColor: palette.bgElevated }}>
            <MemoryRoundedIcon fontSize="small" sx={{ color: palette.textSecondary }} />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="body2" noWrap sx={{ fontFamily: 'monospace' }}>{device.code}</Typography>
              <Typography variant="caption" color="text.secondary">
                {device.online ? 'En línea' : `Desconectado · ${timeAgo(device.last_seen_at)}`}
                {device.firmware_version && ` · fw ${device.firmware_version}`}
              </Typography>
            </Box>
            <StatusDot color={device.online ? palette.mint : device.is_active ? palette.red : palette.textMuted}
              pulse={device.online} />
          </Stack>
        ))}
      </Stack>
    </Paper>
  );
}

/** Bitácora de lecturas: pide solo las nuevas (`after`) cada 4 s. */
function LiveFeed() {
  const { handleAuthError } = useStaffAuth();
  const [items, setItems] = useState([]);
  const [fresh, setFresh] = useState(() => new Set());
  const lastId = useRef(0);

  const poll = useCallback(async () => {
    try {
      const { items: incoming } = await staffApi.interactions(lastId.current);
      if (!incoming.length) return;
      const isFirst = lastId.current === 0;
      lastId.current = Math.max(lastId.current, incoming[0].id);
      // Dos sondeos pueden cruzarse (p. ej. StrictMode o una red lenta): se fusiona sin repetir ids.
      setItems((current) => {
        const seen = new Set(current.map((i) => i.id));
        return [...incoming.filter((i) => !seen.has(i.id)), ...current].slice(0, FEED_LIMIT);
      });
      setFresh(isFirst ? new Set() : new Set(incoming.map((i) => i.id)));
    } catch (error) {
      handleAuthError(error);
      throw error;
    }
  }, [handleAuthError]);

  usePolling(poll, 4000);

  return (
    <SectionCard title="Lecturas en vivo" subtitle="Cada cubo o botón que leen los monolitos"
      action={<StatusDot color={palette.mint} pulse />}>
      <TableContainer sx={{ maxHeight: 520 }}>
        <Table size="small" stickyHeader>
          <TableHead>
            <TableRow>
              <TableCell>Hora</TableCell>
              <TableCell>Estación</TableCell>
              <TableCell>Invitado</TableCell>
              <TableCell>Resultado</TableCell>
              <TableCell>Pantalla del monolito</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id} sx={{
                animation: fresh.has(item.id) ? 'feedIn 1.6s ease' : 'none',
                '@keyframes feedIn': { from: { backgroundColor: palette.surfaceSelected }, to: { backgroundColor: 'transparent' } },
              }}>
                <TableCell sx={{ whiteSpace: 'nowrap', color: palette.textSecondary }}>{formatTime(item.created_at)}</TableCell>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>
                  <b style={{ color: stationColors[item.station] }}>{item.station}</b>
                  <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                    {item.type === 'BUTTON' ? 'botón' : 'cubo'}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2" noWrap>{item.participant || '—'}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {[item.cube_code, item.company].filter(Boolean).join(' · ')}
                  </Typography>
                </TableCell>
                <TableCell><StatusChip map={INTERACTION_STATUS} value={item.status} /></TableCell>
                <TableCell sx={{ color: palette.textSecondary, fontSize: '0.8rem' }}>
                  {item.display ? [item.display.line1, item.display.line2].filter(Boolean).join(' · ') : '—'}
                </TableCell>
              </TableRow>
            ))}
            {items.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} sx={{ py: 6, textAlign: 'center', color: palette.textSecondary }}>
                  Esperando lecturas…
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </SectionCard>
  );
}
