import { useEffect, useState, useSyncExternalStore } from 'react';
import { Box, Tooltip, Typography } from '@mui/material';
import CloudOffRoundedIcon from '@mui/icons-material/CloudOffRounded';

import { staffConnection } from '../../../api/staff';
import { palette, status } from '../../../theme/tokens';

/**
 * Conexión de ESTE panel con el servidor (no la de los ESP32). Se alimenta de todas las
 * respuestas de la API de staff: si dos peticiones seguidas no obtienen respuesta, avisa.
 */
export default function SyncIndicator({ compact = false }) {
  const { online, lastSuccessAt } = useSyncExternalStore(staffConnection.subscribe, staffConnection.getSnapshot);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 5000);
    return () => window.clearInterval(id);
  }, []);

  const seconds = lastSuccessAt ? Math.max(0, Math.round((now - lastSuccessAt) / 1000)) : null;
  const label = !online ? 'Sin conexión con el servidor'
    : seconds === null ? 'Conectando…'
      : seconds < 10 ? 'Sincronizado' : `Sincronizado hace ${seconds < 60 ? `${seconds} s` : `${Math.round(seconds / 60)} min`}`;
  const tone = online ? status.success : status.danger;

  return (
    <Tooltip title={online ? 'El panel recibe datos del servidor. Se actualiza solo.' : 'Reintentando automáticamente. Los datos en pantalla pueden estar desactualizados.'}>
      <Box role="status" aria-live="polite" sx={{ display: 'inline-flex', alignItems: 'center', gap: 1, px: 1.25, height: 28,
        borderRadius: 1, border: `1px solid ${online ? palette.border : tone.border}`,
        backgroundColor: online ? 'transparent' : tone.bg, color: online ? palette.textSecondary : tone.fg }}>
        {online ? (
          <Box component="span" aria-hidden sx={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: tone.fg }} />
        ) : <CloudOffRoundedIcon sx={{ fontSize: 16 }} />}
        {!compact && <Typography variant="caption" sx={{ color: 'inherit', whiteSpace: 'nowrap' }}>{label}</Typography>}
      </Box>
    </Tooltip>
  );
}
