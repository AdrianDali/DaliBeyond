import { useEffect, useState } from 'react';
import {
  Box, Button, ButtonBase, Divider, Drawer, IconButton, InputAdornment, Menu, MenuItem, Paper, Stack, Table, TableBody,
  TableCell, TableContainer, TableHead, TablePagination, TableRow, TextField, ToggleButton, ToggleButtonGroup, Tooltip,
  Typography, useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import MailOutlineRoundedIcon from '@mui/icons-material/MailOutlineRounded';
import PhoneRoundedIcon from '@mui/icons-material/PhoneRounded';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import TableRowsOutlinedIcon from '@mui/icons-material/TableRowsOutlined';
import ViewKanbanOutlinedIcon from '@mui/icons-material/ViewKanbanOutlined';
import HandshakeOutlinedIcon from '@mui/icons-material/HandshakeOutlined';
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded';
import DragIndicatorRoundedIcon from '@mui/icons-material/DragIndicatorRounded';
import { LayoutGroup, motion as m } from 'motion/react';
import toast from 'react-hot-toast';
import { Link as RouterLink } from 'react-router-dom';

import { staffApi } from '../../../api/staff';
import AnimatedNumber from '../../../components/motion/AnimatedNumber';
import { ErrorState } from '../../../components/ui';
import { useDebounced } from '../../../hooks/useDebounced';
import { flash, spring } from '../../../theme/motion';
import { bandColors, focusRing, palette, radius, status as tones, tabular, transition, type } from '../../../theme/tokens';
import { formatDateTime, formatNumber, timeAgo } from '../../../utils/format';
import { shortTitle } from '../../guest/pulse';
import EmptyState from '../components/EmptyState';
import FilterSelect from '../components/FilterSelect';
import PageHeader from '../components/PageHeader';
import { TableSkeleton } from '../components/Skeletons';
import StatusBadge from '../components/StatusBadge';
import { LEAD_SOURCE, LEAD_STATUS } from '../labels';
import { useStaffBadges } from '../StaffBadges';
import { useStaffData, useUrlFilters } from '../useStaffData';

const DEFAULTS = { q: '', status: '', source: '', view: 'table', page: 1, size: 25 };
const SOURCES = [{ value: '', label: 'Todos' }, ...Object.entries(LEAD_SOURCE).map(([value, label]) => ({ value, label }))];
const BOARD_LIMIT = 100;
const whatsappLink = (phone) => `https://wa.me/${(phone || '').replace(/\D/g, '')}`;

export default function LeadsPage() {
  const theme = useTheme();
  const compact = useMediaQuery(theme.breakpoints.down('md'));
  const [filters, setFilters] = useUrlFilters(DEFAULTS);
  const [search, setSearch] = useState(filters.q);
  const query = useDebounced(search);
  const [selectedId, setSelectedId] = useState(null);
  const { refreshBadges } = useStaffBadges();
  const board = filters.view === 'board' && !compact;

  useEffect(() => {
    if (query !== filters.q) setFilters({ q: query, page: 1 });
  }, [query, filters.q, setFilters]);

  // En el tablero se ven todas las columnas: el filtro de estado no aplica y se cargan hasta 100.
  const { data, error, loading, reload, setData } = useStaffData(
    () => staffApi.leads({
      status: board ? undefined : filters.status || undefined, search: filters.q || undefined,
      source: filters.source || undefined, page: board ? 1 : filters.page, page_size: board ? BOARD_LIMIT : filters.size,
    }),
    [board, filters.status, filters.q, filters.source, filters.page, filters.size], { interval: 30000 },
  );

  const changeStatus = async (lead, next) => {
    if (lead.status === next) return;
    const previous = lead.status;
    // Mueve el lead de un estado a otro en la lista y en los contadores (optimista y reversible).
    const move = (from, to) => setData((d) => d && ({
      ...d,
      results: d.results.map((r) => (r.id === lead.id ? { ...r, status: to } : r)),
      counts: { ...d.counts, [from]: Math.max(0, (d.counts[from] || 0) - 1), [to]: (d.counts[to] || 0) + 1 },
    }));
    move(previous, next);
    try {
      const updated = await staffApi.updateLead(lead.id, next);
      setData((d) => d && ({ ...d, results: d.results.map((r) => (r.id === lead.id ? updated : r)) }));
      refreshBadges();
      toast.success(`${lead.contact_name}: ${LEAD_STATUS[next].label.toLowerCase()}`);
    } catch (err) {
      move(next, previous);
      toast.error(err.message || 'No se pudo actualizar el lead.');
    }
  };

  const counts = data?.counts || {};
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const rows = data?.results || [];
  const selected = rows.find((r) => r.id === selectedId) || null;
  const filtered = Boolean(filters.q || filters.source);

  return (
    <>
      <PageHeader
        title="Leads"
        description="Solicitudes de información de los invitados. Da seguimiento y actualiza su estado desde aquí."
        actions={!compact && (
          <ToggleButtonGroup exclusive size="small" value={filters.view} aria-label="Vista"
            onChange={(_, v) => v && setFilters({ view: v, page: 1 })}>
            <ToggleButton value="table" aria-label="Tabla"><TableRowsOutlinedIcon sx={{ fontSize: 18, mr: 0.75 }} />Tabla</ToggleButton>
            <ToggleButton value="board" aria-label="Tablero"><ViewKanbanOutlinedIcon sx={{ fontSize: 18, mr: 0.75 }} />Tablero</ToggleButton>
          </ToggleButtonGroup>
        )}
      />

      <Box sx={{ display: 'grid', gap: 1.5, mb: 2, gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(5, 1fr)' } }}
        role={board ? undefined : 'radiogroup'} aria-label={board ? undefined : 'Filtrar por estado'}>
        <StatusTile label="Todos" hint="Solicitudes recibidas" value={total} active={!board && !filters.status} disabled={board}
          onClick={() => setFilters({ status: '', page: 1 })} />
        {Object.entries(LEAD_STATUS).map(([key, meta]) => (
          <StatusTile key={key} label={meta.label} hint={meta.hint} value={counts[key] || 0} tone={meta.tone}
            active={!board && filters.status === key} disabled={board} onClick={() => setFilters({ status: key, page: 1 })} />
        ))}
      </Box>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mb: 1.5, alignItems: { sm: 'center' } }}>
        <TextField placeholder="Buscar por contacto, empresa, correo o tema" value={search} size="small"
          onChange={(e) => setSearch(e.target.value)} sx={{ maxWidth: { sm: 400 } }}
          slotProps={{
            htmlInput: { 'aria-label': 'Buscar leads' },
            input: {
              startAdornment: <InputAdornment position="start"><SearchRoundedIcon fontSize="small" /></InputAdornment>,
              endAdornment: search && (
                <InputAdornment position="end">
                  <IconButton size="small" aria-label="Borrar búsqueda" onClick={() => setSearch('')}><CloseRoundedIcon fontSize="small" /></IconButton>
                </InputAdornment>
              ),
            },
          }} />
        <FilterSelect label="Origen" value={filters.source} options={SOURCES} onChange={(v) => setFilters({ source: v, page: 1 })} />
        <Box sx={{ flex: 1 }} />
        {data && (
          <Typography variant="caption" role="status" sx={{ color: palette.textMuted, ...tabular }}>
            {formatNumber(data.count)} {data.count === 1 ? 'lead' : 'leads'}{filtered ? ' con estos filtros' : ''}
          </Typography>
        )}
      </Stack>

      {error && !data ? <Paper><ErrorState error={error} onRetry={reload} /></Paper>
        : !data ? <Paper><TableSkeleton rows={8} /></Paper>
          : rows.length === 0 ? (
            <Paper>
              <EmptyState icon={<HandshakeOutlinedIcon />} minHeight={260}
                title={filtered || filters.status ? 'Sin leads con estos filtros' : 'Todavía no hay solicitudes'}
                description={filtered || filters.status ? 'Prueba con otra búsqueda u otro estado.'
                  : 'Aparecen cuando un invitado pide información desde su diagnóstico o el formulario.'} />
            </Paper>
          ) : board ? (
            <Board rows={rows} total={data.count} onOpen={(lead) => setSelectedId(lead.id)} onStatus={changeStatus} />
          ) : (
            <Paper sx={{ overflow: 'hidden', opacity: loading ? 0.55 : 1, transition: transition(['opacity']) }}>
              {compact ? (
                <Stack component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
                  {rows.map((lead) => (
                    <Box component="li" key={lead.id} sx={{ borderBottom: `1px solid ${palette.divider}` }}>
                      <LeadSummary lead={lead} onOpen={() => setSelectedId(lead.id)} onStatus={changeStatus} />
                    </Box>
                  ))}
                </Stack>
              ) : (
                <TableContainer>
                  <Table size="small" aria-label="Leads">
                    <TableHead>
                      <TableRow>
                        <TableCell sx={{ pl: 2.5 }}>Contacto</TableCell>
                        <TableCell>Interés</TableCell>
                        <TableCell>Diagnóstico</TableCell>
                        <TableCell>Origen</TableCell>
                        <TableCell>Recibido</TableCell>
                        <TableCell sx={{ pr: 2.5 }}>Estado</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {rows.map((lead) => (
                        <TableRow key={lead.id} hover selected={selectedId === lead.id} onClick={() => setSelectedId(lead.id)}
                          sx={{ cursor: 'pointer' }}>
                          <TableCell sx={{ pl: 2.5, minWidth: 200 }}>
                            <ButtonBase onClick={(e) => { e.stopPropagation(); setSelectedId(lead.id); }}
                              sx={{ display: 'block', textAlign: 'left', borderRadius: `${radius.xs}px`, '&.Mui-focusVisible': focusRing }}>
                              <Typography variant="body2" sx={{ fontWeight: 500 }}>{lead.contact_name}</Typography>
                              <Typography variant="caption" sx={{ color: palette.textSecondary }}>{lead.company_name || 'Sin empresa'}</Typography>
                            </ButtonBase>
                          </TableCell>
                          <TableCell sx={{ maxWidth: 300 }}>
                            <Typography variant="body2" noWrap>{lead.interest}</Typography>
                            {lead.message && (
                              <Typography variant="caption" noWrap component="div" sx={{ color: palette.textMuted }}>{lead.message}</Typography>
                            )}
                          </TableCell>
                          <TableCell><AssessmentRef assessment={lead.assessment} /></TableCell>
                          <TableCell sx={{ color: palette.textSecondary, whiteSpace: 'nowrap' }}>{LEAD_SOURCE[lead.source] || lead.source}</TableCell>
                          <TableCell sx={{ whiteSpace: 'nowrap', color: palette.textSecondary }}>
                            <Tooltip title={formatDateTime(lead.created_at)}><span>{timeAgo(lead.created_at)}</span></Tooltip>
                          </TableCell>
                          <TableCell sx={{ pr: 2.5 }} onClick={(e) => e.stopPropagation()}>
                            <StatusMenu lead={lead} onChange={changeStatus} />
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
                labelRowsPerPage="Por página" labelDisplayedRows={({ from, to, count }) => `${from}–${to} de ${count}`} />
            </Paper>
          )}

      <LeadDrawer lead={selected} onClose={() => setSelectedId(null)} onStatus={changeStatus} />
    </>
  );
}

function StatusTile({ label, hint, value, tone, active, disabled, onClick }) {
  const t = tone ? tones[tone] : null;
  return (
    <ButtonBase role="radio" aria-checked={active} disabled={disabled} onClick={onClick} sx={{
      display: 'block', textAlign: 'left', p: 1.75, borderRadius: `${radius.lg}px`,
      border: `1px solid ${active ? palette.borderStrong : palette.border}`,
      backgroundColor: active ? palette.surfaceAlt : palette.surface, transition: transition(),
      '&:hover': { borderColor: palette.borderStrong }, '&.Mui-focusVisible': focusRing,
      '&.Mui-disabled': { opacity: 1 },
    }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        {t && <Box aria-hidden sx={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: t.fg }} />}
        <Typography variant="body2" sx={{ color: palette.textSecondary, fontSize: type.small }}>{label}</Typography>
      </Stack>
      <Typography sx={{ fontSize: type.metric, fontWeight: 600, lineHeight: 1.2, mt: 0.5, ...tabular,
        color: tone === 'pending' && value ? t.fg : palette.text }}>
        <AnimatedNumber value={value} />
      </Typography>
      <Typography variant="caption" sx={{ color: palette.textMuted }}>{hint}</Typography>
    </ButtonBase>
  );
}

function AssessmentRef({ assessment, inline = false }) {
  if (!assessment) return <Typography variant="caption" sx={{ color: palette.textMuted }}>—</Typography>;
  return (
    <Tooltip title={`${assessment.title}: ${assessment.band || ''}`}>
      <Typography variant={inline ? 'caption' : 'body2'} component="span" sx={{ whiteSpace: 'nowrap' }}>
        <Box component="span" sx={{ color: palette.textSecondary }}>{shortTitle(assessment.title).split(' ')[0]} </Box>
        <Box component="span" sx={{ fontWeight: 600, color: bandColors[assessment.color], ...tabular }}>{assessment.score}</Box>
      </Typography>
    </Tooltip>
  );
}

/** Estado del lead como botón con menú: se ve el estado y se cambia en dos clics, también con teclado. */
function StatusMenu({ lead, onChange, label = false }) {
  const [anchor, setAnchor] = useState(null);
  return (
    <>
      <ButtonBase onClick={(e) => { e.stopPropagation(); setAnchor(e.currentTarget); }} aria-haspopup="menu"
        aria-label={`Estado: ${LEAD_STATUS[lead.status]?.label}. Cambiar estado`}
        sx={{ borderRadius: `${radius.sm}px`, gap: 0.25, '&.Mui-focusVisible': focusRing }}>
        <StatusBadge map={LEAD_STATUS} value={lead.status} />
        <ExpandMoreRoundedIcon sx={{ fontSize: 16, color: palette.textMuted }} />
        {label && <Typography variant="caption" sx={{ color: palette.textMuted, ml: 0.5 }}>Cambiar</Typography>}
      </ButtonBase>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)} onClick={(e) => e.stopPropagation()}>
        {Object.entries(LEAD_STATUS).map(([key, meta]) => (
          <MenuItem key={key} selected={lead.status === key} onClick={() => { setAnchor(null); onChange(lead, key); }}>
            <Box aria-hidden sx={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: meta.color, mr: 1.25 }} />
            <Box>
              <Typography variant="body2">{meta.label}</Typography>
              <Typography variant="caption" sx={{ color: palette.textMuted }}>{meta.hint}</Typography>
            </Box>
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

function LeadSummary({ lead, onOpen, onStatus, dense = false }) {
  return (
    <Stack spacing={1} sx={{ p: dense ? 1.5 : 2 }}>
      <ButtonBase onClick={onOpen} sx={{ display: 'block', textAlign: 'left', borderRadius: `${radius.xs}px`,
        '&.Mui-focusVisible': focusRing }}>
        <Typography variant="body2" sx={{ fontWeight: 500 }}>{lead.contact_name}</Typography>
        <Typography variant="caption" component="div" sx={{ color: palette.textSecondary }}>{lead.company_name || 'Sin empresa'}</Typography>
        <Typography variant="body2" sx={{ mt: 0.75, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {lead.interest}
        </Typography>
      </ButtonBase>
      <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.5 }}>
        <StatusMenu lead={lead} onChange={onStatus} />
        <Box sx={{ flex: 1 }} />
        <Typography variant="caption" sx={{ color: palette.textMuted, whiteSpace: 'nowrap' }}>{timeAgo(lead.created_at)}</Typography>
      </Stack>
      {lead.assessment && (
        <Typography variant="caption" sx={{ color: palette.textMuted }}>
          Diagnóstico <AssessmentRef assessment={lead.assessment} inline />
        </Typography>
      )}
    </Stack>
  );
}

/**
 * Vista Kanban: una columna por estado. Las tarjetas se arrastran entre columnas (ratón) o se
 * mueven con el menú de estado (teclado, lector de pantalla y táctil). Al cambiar de columna la
 * tarjeta viaja a su nuevo lugar (layoutId) y se resalta un momento al llegar.
 */
function Board({ rows, total, onOpen, onStatus }) {
  const [dragging, setDragging] = useState(null);
  const [over, setOver] = useState(null);
  const draggedLead = rows.find((r) => r.id === dragging);

  const drop = (key) => (event) => {
    event.preventDefault();
    const lead = rows.find((r) => String(r.id) === event.dataTransfer.getData('text/plain'));
    setOver(null);
    setDragging(null);
    if (lead && lead.status !== key) onStatus(lead, key);
  };

  return (
    <>
      <Typography variant="caption" component="p" sx={{ color: palette.textMuted, mb: 1 }}>
        Arrastra una tarjeta a otra columna o usa su menú de estado.
      </Typography>
      <LayoutGroup>
        <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: 'repeat(4, minmax(240px, 1fr))', overflowX: 'auto', pb: 1 }}>
          {Object.entries(LEAD_STATUS).map(([key, meta]) => {
            const items = rows.filter((r) => r.status === key);
            const target = Boolean(draggedLead) && draggedLead.status !== key;
            const isOver = over === key && target;
            return (
              <Box key={key} component="section" aria-label={`${meta.label}: ${items.length}`}
                onDragOver={(e) => { if (target) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; if (over !== key) setOver(key); } }}
                onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(null); }}
                onDrop={drop(key)}
                sx={{
                  backgroundColor: palette.bgElevated,
                  border: `1px ${target ? 'dashed' : 'solid'} ${isOver ? meta.color : target ? palette.borderStrong : palette.border}`,
                  borderRadius: `${radius.lg}px`, p: 1, minHeight: 320,
                  transition: transition(['background-color', 'border-color']),
                  ...(isOver && { backgroundColor: tones[meta.tone].bg }),
                }}>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', px: 1, py: 1 }}>
                  <Box aria-hidden sx={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: meta.color }} />
                  <Typography variant="body2" sx={{ fontWeight: 600, flex: 1 }}>{meta.label}</Typography>
                  <Typography variant="caption" sx={{ color: palette.textMuted, ...tabular }}><AnimatedNumber value={items.length} countUp={false} /></Typography>
                </Stack>
                <Stack spacing={1}>
                  {items.map((lead) => (
                    <BoardCard key={lead.id} lead={lead} dragging={dragging === lead.id} onOpen={onOpen} onStatus={onStatus}
                      onDragStart={() => setDragging(lead.id)} onDragEnd={() => { setDragging(null); setOver(null); }} />
                  ))}
                  {items.length === 0 && (
                    <Typography variant="caption" sx={{ color: palette.textMuted, textAlign: 'center', py: 3 }}>
                      {isOver ? `Soltar para marcar como ${meta.label.toLowerCase()}` : 'Sin leads'}
                    </Typography>
                  )}
                </Stack>
              </Box>
            );
          })}
        </Box>
      </LayoutGroup>
      {total > BOARD_LIMIT && (
        <Typography variant="caption" component="p" sx={{ color: palette.textMuted, mt: 1 }}>
          Se muestran los {BOARD_LIMIT} más recientes de {formatNumber(total)}. Usa la búsqueda o la vista de tabla para ver el resto.
        </Typography>
      )}
    </>
  );
}

function BoardCard({ lead, dragging, onOpen, onStatus, onDragStart, onDragEnd }) {
  // Cada cambio de estado vuelve a montar el resalte (key) para confirmar dónde quedó la tarjeta.
  const [seen, setSeen] = useState({ status: lead.status, moves: 0 });
  if (seen.status !== lead.status) setSeen({ status: lead.status, moves: seen.moves + 1 });
  return (
    <Paper component={m.div} layoutId={`lead-${lead.id}`} layout transition={spring.layout}
      draggable onDragStart={(e) => { e.dataTransfer.setData('text/plain', String(lead.id)); e.dataTransfer.effectAllowed = 'move'; onDragStart(); }}
      onDragEnd={onDragEnd}
      sx={{ position: 'relative', cursor: 'grab', opacity: dragging ? 0.45 : 1,
        transition: transition(['border-color', 'opacity']), '&:hover': { borderColor: palette.borderStrong },
        '&:hover .drag-handle': { opacity: 1 }, '&:active': { cursor: 'grabbing' } }}>
      {seen.moves > 0 && <Box key={seen.moves} aria-hidden sx={{ position: 'absolute', inset: 0, borderRadius: 'inherit', pointerEvents: 'none',
        ...flash(tones.success.bg) }} />}
      <DragIndicatorRoundedIcon className="drag-handle" aria-hidden
        sx={{ position: 'absolute', top: 10, right: 8, fontSize: 16, color: palette.textMuted, opacity: 0, transition: transition(['opacity']) }} />
      <LeadSummary dense lead={lead} onOpen={() => onOpen(lead)} onStatus={onStatus} />
    </Paper>
  );
}

function LeadDrawer({ lead, onClose, onStatus }) {
  return (
    <Drawer anchor="right" open={Boolean(lead)} onClose={onClose}
      slotProps={{ paper: { sx: { width: { xs: '100%', sm: 440 }, borderLeft: `1px solid ${palette.border}` } } }}>
      {lead && (
        <Stack sx={{ height: '100%' }} role="region" aria-label={`Lead de ${lead.contact_name}`}>
          <Stack direction="row" spacing={1.5} sx={{ p: 2.5, pb: 2, alignItems: 'flex-start' }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="h6" component="h2" sx={{ fontSize: type.title, fontWeight: 600 }}>{lead.contact_name}</Typography>
              <Typography variant="body2" sx={{ color: palette.textSecondary }}>{lead.company_name || 'Sin empresa'}</Typography>
            </Box>
            <IconButton onClick={onClose} aria-label="Cerrar detalle" edge="end"><CloseRoundedIcon /></IconButton>
          </Stack>

          <Box sx={{ px: 2.5, pb: 2 }}>
            <Typography variant="caption" sx={{ color: palette.textMuted }}>Estado</Typography>
            <ToggleButtonGroup exclusive fullWidth size="small" value={lead.status} sx={{ mt: 0.5 }} aria-label="Estado del lead"
              onChange={(_, v) => v && onStatus(lead, v)}>
              {Object.entries(LEAD_STATUS).map(([key, meta]) => (
                <ToggleButton key={key} value={key} sx={{ '&.Mui-selected, &.Mui-selected:hover': { color: meta.color } }}>
                  {meta.label}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          </Box>
          <Divider />

          <Box sx={{ flex: 1, overflowY: 'auto', p: 2.5 }}>
            <Stack spacing={2.5}>
              <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                {lead.contact_email && (
                  <Button variant="ghost" size="small" startIcon={<MailOutlineRoundedIcon />} href={`mailto:${lead.contact_email}`}>
                    Correo
                  </Button>
                )}
                {lead.contact_phone && (
                  <>
                    <Button variant="ghost" size="small" startIcon={<PhoneRoundedIcon />} href={`tel:${lead.contact_phone}`}>Llamar</Button>
                    <Button variant="ghost" size="small" startIcon={<WhatsAppIcon />} href={whatsappLink(lead.contact_phone)}
                      target="_blank" rel="noopener">
                      WhatsApp
                    </Button>
                  </>
                )}
              </Stack>

              <Field label="Interés">{lead.interest}</Field>
              {lead.message && <Field label="Mensaje"><Box component="span" sx={{ whiteSpace: 'pre-wrap' }}>{lead.message}</Box></Field>}
              {lead.assessment && (
                <Field label="Diagnóstico relacionado">
                  {lead.assessment.title} ·{' '}
                  <Box component="b" sx={{ color: bandColors[lead.assessment.color], ...tabular }}>{lead.assessment.score}</Box>
                  {lead.assessment.band && ` · ${lead.assessment.band}`}
                </Field>
              )}
              <Field label="Contacto">
                <Stack spacing={0.25}>
                  {lead.contact_email && <span>{lead.contact_email}</span>}
                  {lead.contact_phone && <span>{lead.contact_phone}</span>}
                  {!lead.contact_email && !lead.contact_phone && <span>—</span>}
                </Stack>
              </Field>
              <Field label="Seguimiento">
                Recibido {formatDateTime(lead.created_at)} · {LEAD_SOURCE[lead.source] || lead.source}
                {lead.updated_at && lead.updated_at !== lead.created_at && (
                  <Box component="span" sx={{ display: 'block', color: palette.textMuted }}>
                    Último cambio {formatDateTime(lead.updated_at)}
                  </Box>
                )}
              </Field>
              {lead.participant_id && (
                <Button component={RouterLink} to={`/staff/invitados?q=${encodeURIComponent(lead.contact_name)}`}
                  startIcon={<PersonOutlineRoundedIcon />} sx={{ alignSelf: 'flex-start', color: palette.textSecondary }}>
                  Ver invitado
                </Button>
              )}
            </Stack>
          </Box>
        </Stack>
      )}
    </Drawer>
  );
}

function Field({ label, children }) {
  return (
    <Box>
      <Typography variant="caption" sx={{ color: palette.textMuted }}>{label}</Typography>
      <Typography variant="body2" component="div" sx={{ mt: 0.25 }}>{children}</Typography>
    </Box>
  );
}
