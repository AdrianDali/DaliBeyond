import { useEffect, useState } from 'react';
import {
  Box, InputAdornment, Paper, Stack, Tab, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination,
  TableRow, Tabs, TextField, Typography,
} from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import { Navigate } from 'react-router-dom';

import { staffApi } from '../../../api/staff';
import { ErrorState } from '../../../components/ui';
import { useDebounced } from '../../../hooks/useDebounced';
import { fonts, palette, tabular, type } from '../../../theme/tokens';
import { formatDateTime } from '../../../utils/format';
import { describeDevice } from '../../../utils/userAgent';
import EmptyState from '../components/EmptyState';
import FilterSelect from '../components/FilterSelect';
import PageHeader from '../components/PageHeader';
import { TableSkeleton } from '../components/Skeletons';
import StatusBadge from '../components/StatusBadge';
import { INTERACTION_STATUS, LOG_ACTION } from '../labels';
import { useStaffAuth } from '../StaffAuth';
import { useStaffData, useUrlFilters } from '../useStaffData';

const DEFAULTS = { category: 'ACCESS', q: '', issues: '', page: 1, size: 25 };
const ISSUES = [{ value: '', label: 'Todo' }, { value: '1', label: 'Solo problemas' }];
const TABS = [
  { value: 'ACCESS', label: 'Accesos de clientes', empty: 'Nadie ha abierto un enlace todavía' },
  { value: 'STAFF', label: 'Acciones del staff', empty: 'Sin acciones del staff' },
  { value: 'ERROR', label: 'Errores del sistema', empty: 'Sin errores registrados' },
  { value: 'READS', label: 'Lecturas de monolitos', empty: 'Los monolitos no han leído ningún cubo' },
];

/** Bitácora del sistema. La API también la restringe a superusuarios; aquí solo se evita mostrarla. */
export default function LogsPage() {
  const { user } = useStaffAuth();
  return user.is_superuser ? <Logs /> : <Navigate to="/staff" replace />;
}

function Logs() {
  const [filters, setFilters] = useUrlFilters(DEFAULTS);
  const [search, setSearch] = useState(filters.q);
  const query = useDebounced(search);
  const tab = TABS.find((t) => t.value === filters.category) || TABS[0];
  const reads = tab.value === 'READS';

  useEffect(() => {
    if (query !== filters.q) setFilters({ q: query, page: 1 });
  }, [query, filters.q, setFilters]);

  const { data, error, reload, loading } = useStaffData(
    () => staffApi.logs({ category: tab.value, search: filters.q || undefined, issues: filters.issues || undefined,
      page: filters.page, page_size: filters.size }),
    [tab.value, filters.q, filters.issues, filters.page, filters.size],
    { interval: 15000 },
  );
  const rows = data?.results || [];
  const filtered = Boolean(filters.q || filters.issues);

  return (
    <>
      <PageHeader title="Bitácora" description="Quién entró, qué cambió y qué falló. Solo la ven los superusuarios." />
      <Paper sx={{ overflow: 'hidden' }}>
        <Tabs value={tab.value} variant="scrollable" allowScrollButtonsMobile aria-label="Tipo de registro"
          onChange={(_, category) => setFilters({ category, page: 1 })} sx={{ borderBottom: `1px solid ${palette.divider}` }}>
          {TABS.map((t) => <Tab key={t.value} value={t.value} label={t.label} />)}
        </Tabs>
        <Stack direction="row" spacing={1.5} sx={{ p: 1.5, alignItems: 'center' }}>
          <TextField size="small" value={search} onChange={(e) => setSearch(e.target.value)} sx={{ maxWidth: 380 }}
            placeholder={reads ? 'Invitado, estación o cubo' : 'Nombre, detalle, ruta o IP'}
            slotProps={{
              htmlInput: { 'aria-label': 'Buscar en la bitácora' },
              input: { startAdornment: <InputAdornment position="start"><SearchRoundedIcon fontSize="small" /></InputAdornment> },
            }} />
          {tab.value !== 'ERROR' && (
            <FilterSelect label="Ver" value={filters.issues} options={ISSUES} onChange={(issues) => setFilters({ issues, page: 1 })} />
          )}
        </Stack>
        {error && !data ? <ErrorState error={error} onRetry={reload} /> : !data ? <TableSkeleton rows={8} /> : (
          <Box aria-busy={loading} sx={{ opacity: loading ? 0.55 : 1 }}>
            {rows.length === 0 ? (
              <EmptyState icon={<ReceiptLongOutlinedIcon />} title={filtered ? 'Nada coincide con esos filtros' : tab.empty} />
            ) : (
              <TableContainer>
                <Table size="small" aria-label={tab.label}>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ pl: 2.5 }}>Fecha</TableCell>
                      <TableCell>{reads ? 'Resultado' : 'Qué pasó'}</TableCell>
                      <TableCell>Quién</TableCell>
                      <TableCell>Detalle</TableCell>
                      {!reads && <TableCell>Desde</TableCell>}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {rows.map((row) => <LogRow key={row.id} row={row} reads={reads} />)}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
            <TablePagination component="div" count={data.count} page={Math.max(0, filters.page - 1)} rowsPerPage={filters.size}
              onPageChange={(_, page) => setFilters({ page: page + 1 })} rowsPerPageOptions={[25, 50, 100]}
              onRowsPerPageChange={(e) => setFilters({ size: Number(e.target.value), page: 1 })}
              labelRowsPerPage="Por página" labelDisplayedRows={({ from, to, count }) => `${from}–${to} de ${count}`} />
          </Box>
        )}
      </Paper>
    </>
  );
}

function LogRow({ row, reads }) {
  const label = reads ? undefined : LOG_ACTION[row.action] || row.action;
  return (
    <TableRow hover>
      <TableCell sx={{ pl: 2.5, whiteSpace: 'nowrap', ...tabular }}>{formatDateTime(row.created_at)}</TableCell>
      <TableCell>
        {reads ? <StatusBadge map={INTERACTION_STATUS} value={row.action} />
          : <StatusBadge tone={row.ok ? 'neutral' : 'danger'} label={label} />}
      </TableCell>
      <TableCell sx={{ minWidth: 140 }}>{row.actor || '—'}</TableCell>
      <TableCell sx={{ minWidth: 220, overflowWrap: 'anywhere' }}>
        {row.detail || '—'}
        {row.action === 'SERVER_ERROR' && row.path && (
          <Typography variant="caption" component="div" sx={{ color: palette.textMuted, fontFamily: fonts.mono }}>{row.path}</Typography>
        )}
      </TableCell>
      {!reads && (
        <TableCell sx={{ whiteSpace: 'nowrap' }} title={row.user_agent}>
          {describeDevice(row.user_agent) || '—'}
          {row.ip && (
            <Typography component="div" sx={{ color: palette.textMuted, fontFamily: fonts.mono, fontSize: type.caption }}>{row.ip}</Typography>
          )}
        </TableCell>
      )}
    </TableRow>
  );
}
