import { useState } from 'react';
import {
  Box, Button, Divider, Drawer, IconButton, InputAdornment, MenuItem, Paper, Select, Stack, Tab, Table, TableBody,
  TableCell, TableContainer, TableHead, TablePagination, TableRow, Tabs, TextField, Typography,
} from '@mui/material';
import HandshakeRoundedIcon from '@mui/icons-material/HandshakeRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import MailOutlineRoundedIcon from '@mui/icons-material/MailOutlineRounded';
import PhoneRoundedIcon from '@mui/icons-material/PhoneRounded';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import toast from 'react-hot-toast';

import { staffApi } from '../../../api/staff';
import { ErrorState, LoadingState, Overline } from '../../../components/ui';
import { useDebounced } from '../../../hooks/useDebounced';
import { bandColors, palette } from '../../../theme/tokens';
import { formatDateTime } from '../../../utils/format';
import { shortTitle } from '../../guest/pulse';
import StaffHeader from '../components/StaffHeader';
import { LEAD_SOURCE, LEAD_STATUS } from '../labels';
import { useStaffBadges } from '../StaffBadges';
import { useStaffData } from '../useStaffData';

const whatsappLink = (phone) => `https://wa.me/${(phone || '').replace(/\D/g, '')}`;

export default function LeadsPage() {
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [selected, setSelected] = useState(null);
  const query = useDebounced(search);
  const { refreshBadges } = useStaffBadges();

  const { data, error, loading, reload, setData } = useStaffData(
    () => staffApi.leads({ status: status || undefined, search: query || undefined, page: page + 1, page_size: pageSize }),
    [status, query, page, pageSize], { interval: 30000 },
  );

  const changeStatus = async (lead, next) => {
    try {
      const updated = await staffApi.updateLead(lead.id, next);
      setData((d) => ({
        ...d,
        results: d.results.map((r) => (r.id === lead.id ? updated : r)),
        counts: { ...d.counts, [lead.status]: (d.counts[lead.status] || 1) - 1, [next]: (d.counts[next] || 0) + 1 },
      }));
      if (selected?.id === lead.id) setSelected(updated);
      refreshBadges();
      toast.success(`Lead marcado como ${LEAD_STATUS[next].label.toLowerCase()}`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const counts = data?.counts || {};
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <>
      <StaffHeader icon={<HandshakeRoundedIcon />} title="Leads"
        description="Solicitudes de información que dejaron los invitados. Dales seguimiento desde aquí.">
        <Tabs value={status} onChange={(_, v) => { setStatus(v); setPage(0); }} variant="scrollable"
          sx={{ px: { xs: 1, md: 2 }, borderTop: `1px solid ${palette.border}` }}>
          <Tab value="" label={`Todos (${total})`} sx={{ textTransform: 'none' }} />
          {Object.entries(LEAD_STATUS).map(([key, meta]) => (
            <Tab key={key} value={key} label={`${meta.label} (${counts[key] || 0})`} sx={{ textTransform: 'none' }} />
          ))}
        </Tabs>
      </StaffHeader>

      <TextField placeholder="Buscar por contacto, empresa, correo o tema" value={search} size="small"
        onChange={(e) => { setSearch(e.target.value); setPage(0); }} sx={{ maxWidth: 440, mb: 2 }}
        slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchRoundedIcon /></InputAdornment> } }} />

      <Paper sx={{ borderRadius: 3, overflow: 'hidden' }}>
        {error && !data ? <ErrorState error={error} onRetry={reload} /> : !data ? <LoadingState /> : (
          <>
            <TableContainer sx={{ opacity: loading ? 0.6 : 1 }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Contacto</TableCell>
                    <TableCell>Interés</TableCell>
                    <TableCell>Origen</TableCell>
                    <TableCell>Recibido</TableCell>
                    <TableCell>Estado</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.results.map((lead) => (
                    <TableRow key={lead.id} hover sx={{ cursor: 'pointer' }} onClick={() => setSelected(lead)}>
                      <TableCell sx={{ minWidth: 220 }}>
                        <Typography variant="body2" fontWeight={500}>{lead.contact_name}</Typography>
                        <Typography variant="caption" color="text.secondary">{lead.company_name || '—'}</Typography>
                      </TableCell>
                      <TableCell sx={{ maxWidth: 260 }}>
                        <Typography variant="body2" noWrap>{lead.interest}</Typography>
                        {lead.message && (
                          <Typography variant="caption" color="text.secondary" noWrap component="div">{lead.message}</Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">{LEAD_SOURCE[lead.source] || lead.source}</Typography>
                        {lead.assessment && (
                          <Typography variant="caption" sx={{ color: bandColors[lead.assessment.color] }}>
                            {shortTitle(lead.assessment.title)} · {lead.assessment.score}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDateTime(lead.created_at)}</TableCell>
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <LeadStatusSelect lead={lead} onChange={changeStatus} />
                      </TableCell>
                    </TableRow>
                  ))}
                  {data.results.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} sx={{ py: 6, textAlign: 'center', color: palette.textSecondary }}>
                        Sin leads con estos filtros.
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

      <LeadDrawer lead={selected} onClose={() => setSelected(null)} onStatus={changeStatus} />
    </>
  );
}

function LeadStatusSelect({ lead, onChange }) {
  const meta = LEAD_STATUS[lead.status];
  return (
    <Select size="small" value={lead.status} onChange={(e) => onChange(lead, e.target.value)}
      sx={{ minWidth: 150, color: meta?.color, '& .MuiSelect-select': { py: 0.75 } }}>
      {Object.entries(LEAD_STATUS).map(([key, m]) => (
        <MenuItem key={key} value={key} sx={{ color: m.color }}>{m.label}</MenuItem>
      ))}
    </Select>
  );
}

function LeadDrawer({ lead, onClose, onStatus }) {
  return (
    <Drawer anchor="right" open={Boolean(lead)} onClose={onClose}
      slotProps={{ paper: { sx: { width: { xs: '100%', sm: 420 }, backgroundColor: palette.bgElevated } } }}>
      {lead && (
        <Stack sx={{ p: 3 }} spacing={2.5}>
          <Stack direction="row" sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <Box>
              <Overline color={palette.mint}>Lead</Overline>
              <Typography variant="h6">{lead.contact_name}</Typography>
              <Typography color="text.secondary">{lead.company_name || 'Sin empresa'}</Typography>
            </Box>
            <IconButton onClick={onClose} aria-label="Cerrar"><CloseRoundedIcon /></IconButton>
          </Stack>
          <LeadStatusSelect lead={lead} onChange={onStatus} />
          <Divider />
          <Box>
            <Overline>Interés</Overline>
            <Typography>{lead.interest}</Typography>
          </Box>
          {lead.message && (
            <Box>
              <Overline>Mensaje</Overline>
              <Typography sx={{ whiteSpace: 'pre-wrap' }}>{lead.message}</Typography>
            </Box>
          )}
          {lead.assessment && (
            <Box>
              <Overline>Diagnóstico de origen</Overline>
              <Typography>
                {lead.assessment.title}:{' '}
                <b style={{ color: bandColors[lead.assessment.color] }}>{lead.assessment.score} · {lead.assessment.band}</b>
              </Typography>
            </Box>
          )}
          <Box>
            <Overline>Recibido</Overline>
            <Typography>{formatDateTime(lead.created_at)} · {LEAD_SOURCE[lead.source]}</Typography>
          </Box>
          <Divider />
          <Stack spacing={1}>
            {lead.contact_email && (
              <Button variant="ghost" startIcon={<MailOutlineRoundedIcon />} href={`mailto:${lead.contact_email}`}
                sx={{ justifyContent: 'flex-start' }}>
                {lead.contact_email}
              </Button>
            )}
            {lead.contact_phone && (
              <>
                <Button variant="ghost" startIcon={<PhoneRoundedIcon />} href={`tel:${lead.contact_phone}`}
                  sx={{ justifyContent: 'flex-start' }}>
                  {lead.contact_phone}
                </Button>
                <Button variant="ghost" startIcon={<WhatsAppIcon />} href={whatsappLink(lead.contact_phone)}
                  target="_blank" rel="noopener" sx={{ justifyContent: 'flex-start' }}>
                  Escribir por WhatsApp
                </Button>
              </>
            )}
          </Stack>
        </Stack>
      )}
    </Drawer>
  );
}
