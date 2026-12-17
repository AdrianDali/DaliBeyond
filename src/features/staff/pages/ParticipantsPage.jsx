import { useEffect, useRef, useState } from 'react';
import {
  Box, Button, ButtonBase, Chip, IconButton, InputAdornment, Paper, Stack, Table, TableBody, TableCell, TableContainer,
  TableHead, TablePagination, TableRow, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography, useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import QrCode2RoundedIcon from '@mui/icons-material/QrCode2Rounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import PersonSearchOutlinedIcon from '@mui/icons-material/PersonSearchOutlined';
import FilterAltOffOutlinedIcon from '@mui/icons-material/FilterAltOffOutlined';
import { AnimatePresence, motion as m } from 'motion/react';
import { useLocation } from 'react-router-dom';

import { staffApi } from '../../../api/staff';
import { ErrorState } from '../../../components/ui';
import { useDebounced } from '../../../hooks/useDebounced';
import { variants } from '../../../theme/motion';
import { focusRing, fonts, palette, radius, tabular, transition, type } from '../../../theme/tokens';
import { formatNumber, formatTime } from '../../../utils/format';
import AccessLinkDialog from '../components/AccessLinkDialog';
import AssessmentScore from '../components/AssessmentScore';
import EmptyState from '../components/EmptyState';
import FilterSelect from '../components/FilterSelect';
import FilterSheet from '../components/FilterSheet';
import PageHeader from '../components/PageHeader';
import ParticipantDrawer from '../components/ParticipantDrawer';
import { TableSkeleton } from '../components/Skeletons';
import StatusBadge from '../components/StatusBadge';
import { REGISTRATION_STATUS } from '../labels';
import { useStaffData, useUrlFilters } from '../useStaffData';

const DEFAULTS = { q: '', status: '', cube: '', assessment: '', lead: '', ordering: 'name', page: 1, size: 25 };

const CUBE = [{ value: '', label: 'Todos' }, { value: 'assigned', label: 'Con cubo' }, { value: 'none', label: 'Sin cubo' }];
const ASSESSMENT = [
  { value: '', label: 'Todos' }, { value: 'completed', label: 'Completó alguno' },
  { value: 'in_progress', label: 'Con uno en curso' }, { value: 'none', label: 'Sin iniciar' },
];
const LEAD = [{ value: '', label: 'Todos' }, { value: 'yes', label: 'Pidió información' }, { value: 'no', label: 'Sin solicitud' }];
const ORDERING = [
  { value: 'name', label: 'Nombre' }, { value: 'company', label: 'Empresa' }, { value: 'arrival', label: 'Llegada reciente' },
];

export default function ParticipantsPage() {
  const theme = useTheme();
  const compact = useMediaQuery(theme.breakpoints.down('md'));
  const [filters, setFilters] = useUrlFilters(DEFAULTS);
  const [search, setSearch] = useState(filters.q);
  const query = useDebounced(search);
  const location = useLocation();
  const [selected, setSelected] = useState(() => location.state?.openParticipant || null);
  const [qrFor, setQrFor] = useState(null);
  const searchRef = useRef(null);

  // La paleta de comandos puede pedir abrir a un invitado aunque esta página ya esté abierta.
  const [openedFrom, setOpenedFrom] = useState(location.key);
  if (openedFrom !== location.key) {
    setOpenedFrom(location.key);
    if (location.state?.openParticipant) {
      setSelected(location.state.openParticipant);
      setSearch(new URLSearchParams(location.search).get('q') || '');
    }
  }

  // La búsqueda escrita pasa a la URL ya "debounceada" y regresa a la primera página.
  useEffect(() => {
    if (query !== filters.q) setFilters({ q: query, page: 1 });
  }, [query, filters.q, setFilters]);

  // "/" enfoca la búsqueda, como en la mayoría de herramientas de operación.
  useEffect(() => {
    const onKey = (event) => {
      const tag = document.activeElement?.tagName;
      if (event.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) && !document.activeElement?.isContentEditable) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const { data, error, loading, reload } = useStaffData(
    () => staffApi.participants({
      search: filters.q || undefined, status: filters.status || undefined, cube: filters.cube || undefined,
      assessment: filters.assessment || undefined, lead: filters.lead || undefined, ordering: filters.ordering,
      page: filters.page, page_size: filters.size,
    }),
    [filters.q, filters.status, filters.cube, filters.assessment, filters.lead, filters.ordering, filters.page, filters.size],
    { interval: 30000 },
  );

  const set = (changes) => setFilters({ ...changes, page: 1 });
  const activeFilters = ['status', 'cube', 'assessment', 'lead'].filter((k) => filters[k]).length + (filters.q ? 1 : 0);
  const clear = () => {
    setSearch('');
    setFilters({ q: '', status: '', cube: '', assessment: '', lead: '', page: 1 });
  };
  const chips = [
    filters.q && { key: 'q', label: `“${filters.q}”`, clear: () => setSearch('') },
    filters.status && { key: 'status', label: REGISTRATION_STATUS[filters.status]?.label, clear: () => set({ status: '' }) },
    filters.cube && { key: 'cube', label: CUBE.find((o) => o.value === filters.cube)?.label, clear: () => set({ cube: '' }) },
    filters.assessment && { key: 'assessment', label: `Diagnóstico: ${ASSESSMENT.find((o) => o.value === filters.assessment)?.label.toLowerCase()}`,
      clear: () => set({ assessment: '' }) },
    filters.lead && { key: 'lead', label: LEAD.find((o) => o.value === filters.lead)?.label, clear: () => set({ lead: '' }) },
  ].filter(Boolean);
  const counts = data?.counts || {};
  const totalRegistered = Object.values(counts).reduce((a, b) => a + b, 0);
  const rows = data?.results || [];

  const statusToggle = (vertical) => (
    <Box sx={{ overflowX: 'auto', maxWidth: '100%' }}>
      <ToggleButtonGroup exclusive size="small" value={filters.status} aria-label="Asistencia" fullWidth={vertical}
        orientation={vertical ? 'vertical' : 'horizontal'} onChange={(_, value) => value !== null && set({ status: value })}
        sx={vertical ? { '& .MuiToggleButton-root': { justifyContent: 'space-between', minHeight: 44 } } : undefined}>
        <ToggleButton value="">Todos <Count n={totalRegistered} /></ToggleButton>
        <ToggleButton value="CHECKED_IN">Presentes <Count n={counts.CHECKED_IN} /></ToggleButton>
        <ToggleButton value="CONFIRMED">Confirmados <Count n={counts.CONFIRMED} /></ToggleButton>
        <ToggleButton value="INVITED">Sin confirmar <Count n={counts.INVITED} /></ToggleButton>
      </ToggleButtonGroup>
    </Box>
  );
  const selects = (
    <>
      <FilterSelect label="Cubo" value={filters.cube} options={CUBE} onChange={(v) => set({ cube: v })} />
      <FilterSelect label="Diagnóstico" value={filters.assessment} options={ASSESSMENT} onChange={(v) => set({ assessment: v })} />
      <FilterSelect label="Interés" value={filters.lead} options={LEAD} onChange={(v) => set({ lead: v })} />
      <FilterSelect label="Orden" value={filters.ordering} defaultValue="name" options={ORDERING}
        onChange={(v) => set({ ordering: v })} />
    </>
  );

  return (
    <>
      <PageHeader
        title="Invitados"
        description="Localiza a un invitado, revisa su avance y genera su acceso con QR si el WhatsApp no llegó."
        meta={data && (
          <Typography variant="caption" sx={{ color: palette.textMuted, ...tabular }}>
            {formatNumber(totalRegistered)} registrados · {formatNumber(counts.CHECKED_IN || 0)} presentes ·{' '}
            {formatNumber(counts.CONFIRMED || 0)} confirmados sin llegar
          </Typography>
        )}
      />

      <Paper sx={{ overflow: 'hidden' }}>
        <Stack spacing={1.5} sx={{ p: 1.5, borderBottom: `1px solid ${palette.divider}` }}>
          <Stack direction={{ xs: 'row', md: 'column', lg: 'row' }} spacing={1.5} sx={{ alignItems: { xs: 'center', md: 'stretch', lg: 'center' } }}>
            <TextField inputRef={searchRef} placeholder={compact ? "Nombre, empresa, correo, cubo" : "Buscar por nombre, empresa, correo o cubo"} value={search} size="small"
              onChange={(e) => setSearch(e.target.value)} sx={{ maxWidth: { lg: 420 }, flex: { xs: 1, md: 'none' } }}
              slotProps={{
                htmlInput: { 'aria-label': 'Buscar invitados' },
                input: {
                  startAdornment: <InputAdornment position="start"><SearchRoundedIcon fontSize="small" /></InputAdornment>,
                  endAdornment: search ? (
                    <InputAdornment position="end">
                      <IconButton size="small" aria-label="Borrar búsqueda" onClick={() => setSearch('')}>
                        <CloseRoundedIcon fontSize="small" />
                      </IconButton>
                    </InputAdornment>
                  ) : (
                    <InputAdornment position="end">
                      <Box component="kbd" sx={{ fontFamily: fonts.mono, fontSize: '0.7rem', color: palette.textMuted, px: 0.75,
                        border: `1px solid ${palette.border}`, borderRadius: `${radius.xs}px`, display: { xs: 'none', md: 'block' } }}>/</Box>
                    </InputAdornment>
                  ),
                },
              }} />
            {compact ? (
              <FilterSheet count={activeFilters - (filters.q ? 1 : 0)} results={data?.count} onClear={clear}>
                {statusToggle(true)}
                {selects}
              </FilterSheet>
            ) : statusToggle(false)}
          </Stack>
          {!compact && (
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
              {selects}
              {activeFilters > 0 && (
                <Button size="small" onClick={clear} startIcon={<FilterAltOffOutlinedIcon fontSize="small" />}
                  sx={{ color: palette.textSecondary }}>
                  Limpiar filtros
                </Button>
              )}
              <Box sx={{ flex: 1 }} />
              {data && (
                <Typography variant="caption" role="status" sx={{ color: palette.textMuted, ...tabular }}>
                  {formatNumber(data.count)} {data.count === 1 ? 'resultado' : 'resultados'}
                </Typography>
              )}
            </Stack>
          )}
          {chips.length > 0 && (
            <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center' }} aria-label="Filtros activos">
              <AnimatePresence initial={false}>
                {chips.map((chip) => (
                  <m.div key={chip.key} layout variants={variants.pop} initial="hidden" animate="show" exit="exit">
                    <Chip size="small" label={chip.label} onDelete={chip.clear}
                      aria-label={`Filtro ${chip.label}. Pulsa Suprimir o la equis para quitarlo`}
                      sx={{ backgroundColor: palette.surfaceSelected, border: '1px solid rgba(232,197,131,0.3)', color: palette.text }} />
                  </m.div>
                ))}
              </AnimatePresence>
            </Stack>
          )}
        </Stack>

        {error && !data ? <ErrorState error={error} onRetry={reload} /> : !data ? <TableSkeleton rows={10} /> : (
          <Box sx={{ opacity: loading ? 0.55 : 1, transition: transition(['opacity']) }} aria-busy={loading}>
            {rows.length === 0 ? (
              <EmptyState icon={<PersonSearchOutlinedIcon />} title="No encontramos invitados con esos filtros"
                description="Revisa la búsqueda o quita algún filtro."
                action={activeFilters > 0 && <Button variant="ghost" size="small" onClick={clear}>Limpiar filtros</Button>} />
            ) : compact ? (
              <Stack component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
                {rows.map((p) => (
                  <ParticipantCard key={p.id} p={p} onOpen={() => setSelected(p)} onQr={() => setQrFor(p)} />
                ))}
              </Stack>
            ) : (
              // Encabezado fijo: con la tabla desplazada siguen visibles las columnas y los filtros.
              <TableContainer sx={{ maxHeight: 'max(420px, calc(100vh - 330px))' }}>
                <Table size="small" stickyHeader aria-label="Invitados">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ pl: 2.5 }}>Invitado</TableCell>
                      <TableCell>Cubo</TableCell>
                      <TableCell>Asistencia</TableCell>
                      <TableCell>B27 Pulse</TableCell>
                      <TableCell align="right">Leads</TableCell>
                      <TableCell align="right" sx={{ pr: 2 }}><Box component="span" sx={visuallyHidden}>Acciones</Box></TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {rows.map((p) => (
                      <TableRow key={p.id} hover selected={selected?.id === p.id} onClick={() => setSelected(p)}
                        sx={{ cursor: 'pointer', '&:hover .row-actions': { opacity: 1 } }}>
                        <TableCell sx={{ pl: 2.5, minWidth: 260 }}>
                          <ButtonBase onClick={(e) => { e.stopPropagation(); setSelected(p); }}
                            sx={{ display: 'block', textAlign: 'left', borderRadius: `${radius.xs}px`, '&.Mui-focusVisible': focusRing }}>
                            <Typography variant="body2" sx={{ fontWeight: 500 }}>{p.full_name}</Typography>
                            <Typography variant="caption" sx={{ color: palette.textSecondary }}>
                              {[p.company, p.job_title].filter(Boolean).join(' · ') || 'Sin empresa'}
                            </Typography>
                          </ButtonBase>
                        </TableCell>
                        <TableCell><CubeCode code={p.cube_code} /></TableCell>
                        <TableCell sx={{ whiteSpace: 'nowrap' }}>
                          <StatusBadge map={REGISTRATION_STATUS} value={p.registration_status} />
                          {p.checked_in_at && (
                            <Typography variant="caption" sx={{ color: palette.textMuted, ml: 1, ...tabular }}>
                              {formatTime(p.checked_in_at)}
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell>
                          {p.assessments.length ? (
                            <Stack direction="row" spacing={0.75}>
                              {p.assessments.map((a) => <AssessmentScore key={a.slug} assessment={a} />)}
                            </Stack>
                          ) : <Typography variant="caption" sx={{ color: palette.textMuted }}>Sin iniciar</Typography>}
                        </TableCell>
                        <TableCell align="right" sx={{ ...tabular, color: p.leads ? palette.text : palette.textMuted }}>
                          {p.leads || '—'}
                        </TableCell>
                        <TableCell align="right" sx={{ pr: 1.5, whiteSpace: 'nowrap' }} onClick={(e) => e.stopPropagation()}>
                          <Tooltip title="Generar acceso con QR">
                            <IconButton size="small" onClick={() => setQrFor(p)} aria-label={`Generar acceso con QR para ${p.full_name}`}>
                              <QrCode2RoundedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Ver detalle">
                            <IconButton size="small" onClick={() => setSelected(p)} aria-label={`Ver detalle de ${p.full_name}`}>
                              <ChevronRightRoundedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
            <TablePagination component="div" count={data.count} page={Math.max(0, filters.page - 1)} rowsPerPage={filters.size}
              onPageChange={(_, p) => setFilters({ page: p + 1 })} rowsPerPageOptions={[25, 50, 100]}
              onRowsPerPageChange={(e) => setFilters({ size: Number(e.target.value), page: 1 })}
              labelRowsPerPage="Por página" labelDisplayedRows={({ from, to, count }) => `${from}–${to} de ${count}`}
              getItemAriaLabel={(type) => ({ first: 'Primera página', last: 'Última página', next: 'Página siguiente',
                previous: 'Página anterior' }[type])}
              // En móvil el selector de tamaño no cabe junto a la paginación; se queda en 25 por página.
              sx={{ '& .MuiTablePagination-selectLabel, & .MuiTablePagination-input': { display: { xs: 'none', sm: 'flex' } },
                '& .MuiTablePagination-toolbar': { px: { xs: 1, sm: 2 } }, '& .MuiTablePagination-actions': { ml: { xs: 1, sm: 2.5 } } }} />
          </Box>
        )}
      </Paper>

      <ParticipantDrawer participant={selected} onClose={() => setSelected(null)} onAccessLink={setQrFor} />
      <AccessLinkDialog participant={qrFor} onClose={() => setQrFor(null)} />
    </>
  );
}

const visuallyHidden = {
  position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap',
};

function Count({ n }) {
  if (n === undefined) return null;
  return <Box component="span" sx={{ ml: 0.75, color: palette.textMuted, ...tabular }}>{formatNumber(n)}</Box>;
}

function CubeCode({ code }) {
  if (!code) return <Typography variant="caption" sx={{ color: palette.textMuted }}>Sin cubo</Typography>;
  return (
    <Box component="span" sx={{ fontFamily: fonts.mono, fontSize: type.small, letterSpacing: '0.04em', px: 0.75, py: 0.25,
      borderRadius: `${radius.xs}px`, backgroundColor: palette.surfaceRaised, border: `1px solid ${palette.border}` }}>
      {code}
    </Box>
  );
}

/** Tablet vertical y móvil: una tarjeta por invitado, con objetivos táctiles de 44 px. */
function ParticipantCard({ p, onOpen, onQr }) {
  return (
    <Box component="li" sx={{ borderBottom: `1px solid ${palette.divider}` }}>
      <Stack direction="row" sx={{ alignItems: 'center' }}>
        <ButtonBase onClick={onOpen} sx={{ flex: 1, minWidth: 0, display: 'block', textAlign: 'left', px: 2, py: 1.5,
          '&.Mui-focusVisible': { ...focusRing, outlineOffset: -2 } }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <Typography variant="body2" sx={{ fontWeight: 500, flex: 1 }} noWrap>{p.full_name}</Typography>
            <CubeCode code={p.cube_code} />
          </Stack>
          <Typography variant="caption" component="div" sx={{ color: palette.textSecondary }} noWrap>
            {[p.company, p.job_title].filter(Boolean).join(' · ') || 'Sin empresa'}
          </Typography>
          <Stack direction="row" spacing={0.75} useFlexGap sx={{ mt: 1, flexWrap: 'wrap', alignItems: 'center' }}>
            <StatusBadge map={REGISTRATION_STATUS} value={p.registration_status} />
            {p.assessments.map((a) => <AssessmentScore key={a.slug} assessment={a} />)}
          </Stack>
        </ButtonBase>
        <IconButton onClick={onQr} aria-label={`Generar acceso con QR para ${p.full_name}`} sx={{ mr: 1, width: 44, height: 44 }}>
          <QrCode2RoundedIcon />
        </IconButton>
      </Stack>
    </Box>
  );
}
