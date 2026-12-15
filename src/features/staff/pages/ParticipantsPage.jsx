import { useState } from 'react';
import {
  Box, Button, Chip, InputAdornment, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead,
  TablePagination, TableRow, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography,
} from '@mui/material';
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import QrCode2RoundedIcon from '@mui/icons-material/QrCode2Rounded';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';

import { staffApi } from '../../../api/staff';
import { ErrorState, LoadingState } from '../../../components/ui';
import { useDebounced } from '../../../hooks/useDebounced';
import { bandColors, palette } from '../../../theme/tokens';
import { formatNumber, formatTime } from '../../../utils/format';
import { shortTitle } from '../../guest/pulse';
import AccessLinkDialog from '../components/AccessLinkDialog';
import StaffHeader from '../components/StaffHeader';
import StatusChip from '../components/StatusChip';
import { REGISTRATION_STATUS } from '../labels';
import { useStaffData } from '../useStaffData';

export default function ParticipantsPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [qrFor, setQrFor] = useState(null);
  const query = useDebounced(search);

  const { data, error, loading, reload } = useStaffData(
    () => staffApi.participants({ search: query || undefined, status: status || undefined, page: page + 1,
      page_size: pageSize }),
    [query, status, page, pageSize],
  );

  return (
    <>
      <StaffHeader icon={<GroupsRoundedIcon />} title="Invitados"
        description="Cubo asignado, llegada y avance en B27 Pulse. Genera un enlace con QR si el WhatsApp no llegó."
        actions={data && <Chip label={`${formatNumber(data.count)} resultados`} variant="outlined" />} />

      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ alignItems: { md: 'center' }, mb: 2 }}>
        <TextField placeholder="Buscar por nombre, empresa, correo o código de cubo" value={search} size="small"
          onChange={(e) => { setSearch(e.target.value); setPage(0); }} sx={{ maxWidth: { md: 440 } }}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchRoundedIcon /></InputAdornment> } }} />
        <ToggleButtonGroup exclusive size="small" value={status}
          onChange={(_, value) => { setStatus(value ?? ''); setPage(0); }}>
          <ToggleButton value="">Todos</ToggleButton>
          {Object.entries(REGISTRATION_STATUS).map(([key, meta]) => (
            <ToggleButton key={key} value={key}>{meta.label}</ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Stack>

      <Paper sx={{ borderRadius: 3, overflow: 'hidden' }}>
        {error && !data ? <ErrorState error={error} onRetry={reload} /> : !data ? <LoadingState /> : (
          <>
            <TableContainer sx={{ opacity: loading ? 0.6 : 1, transition: 'opacity 150ms' }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Invitado</TableCell>
                    <TableCell>Cubo</TableCell>
                    <TableCell>Asistencia</TableCell>
                    <TableCell>B27 Pulse</TableCell>
                    <TableCell align="right">Leads</TableCell>
                    <TableCell align="right">Acceso</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.results.map((p) => (
                    <TableRow key={p.id} hover>
                      <TableCell sx={{ minWidth: 240 }}>
                        <Typography variant="body2" fontWeight={500}>{p.full_name}</Typography>
                        <Typography variant="caption" color="text.secondary" component="div">
                          {[p.job_title, p.company].filter(Boolean).join(' · ') || 'Sin empresa'}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" component="div">
                          {p.email || p.phone || '—'}
                          {p.whatsapp_opt_in && (
                            <Tooltip title="Aceptó recibir WhatsApp">
                              <WhatsAppIcon sx={{ fontSize: 14, color: palette.mint, ml: 0.75, verticalAlign: 'middle' }} />
                            </Tooltip>
                          )}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        {p.cube_code ? (
                          <Chip size="small" label={p.cube_code} variant="outlined" sx={{ fontFamily: 'monospace' }} />
                        ) : <Typography variant="caption" color="text.secondary">Sin cubo</Typography>}
                      </TableCell>
                      <TableCell>
                        <StatusChip map={REGISTRATION_STATUS} value={p.registration_status} />
                        {p.checked_in_at && (
                          <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 0.5 }}>
                            {formatTime(p.checked_in_at)}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        <Stack spacing={0.5}>
                          {p.assessments.length === 0 && <Typography variant="caption" color="text.secondary">—</Typography>}
                          {p.assessments.map((a) => (
                            <Stack key={a.slug} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                              <Typography variant="caption" color="text.secondary" sx={{ minWidth: 170 }}>
                                {shortTitle(a.title)}
                              </Typography>
                              {a.status === 'COMPLETED' ? (
                                <Typography variant="body2" fontWeight={700} sx={{ color: bandColors[a.color] }}>
                                  {a.score} <Box component="span" sx={{ fontWeight: 400, fontSize: '0.75rem' }}>{a.band}</Box>
                                </Typography>
                              ) : <Typography variant="caption">En curso</Typography>}
                            </Stack>
                          ))}
                        </Stack>
                      </TableCell>
                      <TableCell align="right">{p.leads || '—'}</TableCell>
                      <TableCell align="right">
                        <Button size="small" startIcon={<QrCode2RoundedIcon />} onClick={() => setQrFor(p)}>QR</Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {data.results.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} sx={{ py: 6, textAlign: 'center', color: palette.textSecondary }}>
                        No encontramos invitados con esos filtros.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            <TablePagination component="div" count={data.count} page={page} rowsPerPage={pageSize}
              onPageChange={(_, p) => setPage(p)} rowsPerPageOptions={[25, 50, 100]}
              onRowsPerPageChange={(e) => { setPageSize(Number(e.target.value)); setPage(0); }}
              labelRowsPerPage="Por página" labelDisplayedRows={({ from, to, count }) => `${from}–${to} de ${count}`} />
          </>
        )}
      </Paper>

      <AccessLinkDialog participant={qrFor} onClose={() => setQrFor(null)} />
    </>
  );
}
