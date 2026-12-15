import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Paper, Stack, Tab, Tabs,
  ToggleButton, ToggleButtonGroup, Tooltip, Typography,
} from '@mui/material';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import ViewAgendaOutlinedIcon from '@mui/icons-material/ViewAgendaOutlined';
import GridViewOutlinedIcon from '@mui/icons-material/GridViewOutlined';
import ArrowUpwardRoundedIcon from '@mui/icons-material/ArrowUpwardRounded';
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded';
import InboxOutlinedIcon from '@mui/icons-material/InboxOutlined';
import toast from 'react-hot-toast';

import { staffApi } from '../../../api/staff';
import { ErrorState } from '../../../components/ui';
import { focusRing, fonts, palette, radius, status as tones, tabular, transition, type } from '../../../theme/tokens';
import { formatDateTime, timeAgo } from '../../../utils/format';
import EmptyState from '../components/EmptyState';
import PageHeader from '../components/PageHeader';
import { TableSkeleton } from '../components/Skeletons';
import StatusBadge from '../components/StatusBadge';
import { DISPLAY_MODE, FEEDBACK_STATUS } from '../labels';
import { useStaffBadges } from '../StaffBadges';
import { useStaffData, useUrlFilters } from '../useStaffData';

const UNDO_MS = 5000;
const VIEW_KEY = 'beyond.staff.moderationView';

/**
 * Bandeja de moderación del muro (M04): solo lo aprobado llega a la pantalla colectiva.
 * - Lo nuevo que llega por polling no se inserta solo: aparece un aviso para mostrarlo, así la
 *   lista no se mueve mientras el operador lee.
 * - Rechazar se aplica a los 5 s y se puede deshacer; retirar algo ya publicado pide confirmación.
 */
export default function ModerationPage() {
  const [filters, setFilters] = useUrlFilters({ tab: 'PENDING' });
  const tab = filters.tab;
  const [view, setView] = useState(() => readView());
  const [hidden, setHidden] = useState(() => new Set());
  const [busy, setBusy] = useState(null);
  const [confirmWithdraw, setConfirmWithdraw] = useState(null);
  const { refreshBadges } = useStaffBadges();
  const timers = useRef(new Map());

  const { data, error, loading, reload, setData } = useStaffData(
    () => staffApi.feedback({ status: tab, page_size: 100 }), [tab],
    { interval: tab === 'PENDING' ? 8000 : 30000 },
  );

  // Ids "vistos" por el operador en esta pestaña. Se fijan con la primera carga de cada pestaña.
  const [shown, setShown] = useState({ tab: null, ids: new Set() });
  if (data && !loading && shown.tab !== tab) {
    setShown({ tab, ids: new Set(data.results.map((r) => r.id)) });
  }
  const ready = data && shown.tab === tab;
  const results = ready ? data.results : [];
  const visible = results.filter((r) => shown.ids.has(r.id) && !hidden.has(r.id));
  const incoming = results.filter((r) => !shown.ids.has(r.id));

  const showIncoming = () => {
    setShown({ tab, ids: new Set(results.map((r) => r.id)) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const removeLocally = useCallback((item, next) => {
    setData((d) => d && ({
      ...d,
      results: d.results.filter((r) => r.id !== item.id),
      count: Math.max(0, d.count - 1),
      counts: { ...d.counts, [item.status]: Math.max(0, (d.counts[item.status] || 1) - 1), [next]: (d.counts[next] || 0) + 1 },
    }));
  }, [setData]);

  const commit = useCallback(async (item, next) => {
    try {
      await staffApi.moderate(item.id, next);
      removeLocally(item, next);
      refreshBadges();
      return true;
    } catch (err) {
      toast.error(err.message || 'No se pudo guardar la decisión.');
      return false;
    } finally {
      setHidden((current) => {
        const copy = new Set(current);
        copy.delete(item.id);
        return copy;
      });
    }
  }, [removeLocally, refreshBadges]);

  const approve = async (item) => {
    setBusy(item.id);
    const ok = await commit(item, 'APPROVED');
    setBusy(null);
    if (ok) toast.success('Aprobado: ya aparece en el muro');
  };

  const undo = (id) => {
    const pending = timers.current.get(id);
    if (!pending) return;
    window.clearTimeout(pending.timer);
    timers.current.delete(id);
    setHidden((current) => {
      const copy = new Set(current);
      copy.delete(id);
      return copy;
    });
  };

  /** Rechazar: se oculta de inmediato y se envía al terminar la ventana para deshacer. */
  const reject = (item) => {
    setHidden((current) => new Set(current).add(item.id));
    const timer = window.setTimeout(() => {
      timers.current.delete(item.id);
      commit(item, 'REJECTED');
    }, UNDO_MS);
    timers.current.set(item.id, { timer, item });
    toast((t) => (
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
        <span>{item.status === 'APPROVED' ? 'Retirado del muro' : 'Compromiso rechazado'}</span>
        <Button size="small" onClick={() => { undo(item.id); toast.dismiss(t.id); }}
          sx={{ color: palette.mint, minHeight: 28 }}>
          Deshacer
        </Button>
      </Stack>
    ), { duration: UNDO_MS, id: `reject-${item.id}` });
  };

  // Si el operador sale de la página, las decisiones pendientes se envían en ese momento.
  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach(({ timer, item }) => {
        window.clearTimeout(timer);
        staffApi.moderate(item.id, 'REJECTED').catch(() => toast.error('No se pudo guardar un rechazo pendiente.'));
      });
      pending.clear();
    };
  }, []);

  const changeView = (_, value) => {
    if (!value) return;
    setView(value);
    try {
      window.localStorage.setItem(VIEW_KEY, value);
    } catch {
      /* sin almacenamiento */
    }
  };

  const counts = data?.counts || {};
  const hiddenHere = results.filter((r) => hidden.has(r.id)).length;
  const countFor = (key) => Math.max(0, (counts[key] || 0) - (key === tab ? hiddenHere : 0));
  const actions = { approve, reject, withdraw: setConfirmWithdraw, busy };

  return (
    <>
      <PageHeader
        title="Moderación"
        description="Revisa cada compromiso antes de que aparezca en el muro colectivo. Solo lo aprobado se publica."
        actions={(
          <ToggleButtonGroup exclusive size="small" value={view} onChange={changeView} aria-label="Vista">
            <ToggleButton value="list" aria-label="Lista"><ViewAgendaOutlinedIcon sx={{ fontSize: 18 }} /></ToggleButton>
            <ToggleButton value="cards" aria-label="Tarjetas"><GridViewOutlinedIcon sx={{ fontSize: 18 }} /></ToggleButton>
          </ToggleButtonGroup>
        )}
      >
        <Tabs value={tab} onChange={(_, v) => setFilters({ tab: v })} sx={{ borderBottom: `1px solid ${palette.border}` }}
          variant="scrollable" allowScrollButtonsMobile aria-label="Estado de los compromisos">
          {Object.entries(FEEDBACK_STATUS).map(([key, meta]) => (
            <Tab key={key} value={key} label={(
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <span>{meta.label}</span>
                <Box component="span" sx={{ px: 0.75, minWidth: 20, borderRadius: `${radius.xs}px`, fontSize: '0.7rem', fontWeight: 600,
                  backgroundColor: key === 'PENDING' && countFor(key) ? tones.pending.bg : palette.surfaceRaised,
                  color: key === 'PENDING' && countFor(key) ? tones.pending.fg : palette.textSecondary, ...tabular }}>
                  {countFor(key)}
                </Box>
              </Stack>
            )} />
          ))}
        </Tabs>
      </PageHeader>

      {incoming.length > 0 && (
        <Box sx={{ position: 'sticky', top: { xs: 64, md: 12 }, zIndex: 5, display: 'flex', justifyContent: 'center', mb: 1.5 }}>
          <Button variant="bone" size="small" onClick={showIncoming} startIcon={<ArrowUpwardRoundedIcon />}
            sx={{ borderRadius: `${radius.pill}px`, boxShadow: '0 6px 24px rgba(0,0,0,.45)' }}>
            {incoming.length === 1 ? '1 compromiso nuevo' : `${incoming.length} compromisos nuevos`} · Mostrar
          </Button>
        </Box>
      )}

      {error && !data ? <ErrorState error={error} onRetry={reload} />
        : !ready ? <Paper><TableSkeleton rows={6} columns={3} /></Paper>
          : visible.length === 0 ? (
            <Paper>
              {tab === 'PENDING' ? (
                <EmptyState icon={<TaskAltRoundedIcon />} title="Todo moderado"
                  description="No hay compromisos esperando revisión. Los nuevos aparecerán aquí automáticamente." minHeight={280} />
              ) : (
                <EmptyState icon={<InboxOutlinedIcon />} title={tab === 'APPROVED' ? 'El muro aún está vacío' : 'No hay compromisos rechazados'}
                  minHeight={280} />
              )}
            </Paper>
          ) : view === 'list' ? (
            <Paper component="ul" aria-label="Compromisos" sx={{ m: 0, p: 0, listStyle: 'none', overflow: 'hidden' }}>
              {visible.map((item) => <ModerationRow key={item.id} item={item} {...actions} />)}
            </Paper>
          ) : (
            <Box component="ul" aria-label="Compromisos" sx={{ m: 0, p: 0, listStyle: 'none', display: 'grid', gap: 1.5,
              gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }}>
              {visible.map((item) => <ModerationCard key={item.id} item={item} {...actions} />)}
            </Box>
          )}

      {ready && visible.length > 0 && tab === 'PENDING' && (
        <Typography variant="caption" component="p" sx={{ color: palette.textMuted, mt: 1.5, display: { xs: 'none', md: 'block' } }}>
          Atajos: con un compromiso enfocado, <Kbd>A</Kbd> aprueba y <Kbd>R</Kbd> rechaza.
        </Typography>
      )}

      <Dialog open={Boolean(confirmWithdraw)} onClose={() => setConfirmWithdraw(null)} maxWidth="xs" fullWidth>
        <DialogTitle>¿Retirar del muro?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ color: palette.textSecondary, mb: 2 }}>
            Dejará de mostrarse en la pantalla colectiva en unos segundos.
          </Typography>
          {confirmWithdraw && <Alert severity="info" variant="outlined" icon={false}>“{confirmWithdraw.body}”</Alert>}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setConfirmWithdraw(null)} sx={{ color: palette.textSecondary }}>Cancelar</Button>
          <Button variant="bone" onClick={() => { reject(confirmWithdraw); setConfirmWithdraw(null); }}>Retirar del muro</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

function readView() {
  try {
    return window.localStorage.getItem(VIEW_KEY) === 'cards' ? 'cards' : 'list';
  } catch {
    return 'list';
  }
}

function Kbd({ children }) {
  return (
    <Box component="kbd" sx={{ fontFamily: fonts.mono, fontSize: '0.7rem', px: 0.6, py: 0.1, borderRadius: `${radius.xs}px`,
      border: `1px solid ${palette.borderStrong}`, color: palette.textSecondary }}>
      {children}
    </Box>
  );
}

function Actions({ item, approve, reject, withdraw, busy, stretch = false }) {
  const disabled = busy === item.id;
  const sx = stretch ? { flex: 1 } : {};
  return (
    <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
      {item.status !== 'APPROVED' && (
        <Button variant="bone" size="small" startIcon={<CheckRoundedIcon />} disabled={disabled} onClick={() => approve(item)} sx={sx}>
          Aprobar
        </Button>
      )}
      {item.status === 'PENDING' && (
        <Button variant="ghost" size="small" startIcon={<CloseRoundedIcon />} disabled={disabled} onClick={() => reject(item)} sx={sx}>
          Rechazar
        </Button>
      )}
      {item.status === 'APPROVED' && (
        <Button variant="ghost" size="small" disabled={disabled} onClick={() => withdraw(item)} sx={sx}>Retirar del muro</Button>
      )}
    </Stack>
  );
}

/** Atajos de teclado sobre el compromiso enfocado. */
const shortcuts = (item, { approve, reject, busy }) => (event) => {
  if (event.target !== event.currentTarget || busy === item.id || item.status !== 'PENDING') return;
  const key = event.key.toLowerCase();
  if (key === 'a') { event.preventDefault(); approve(item); }
  if (key === 'r') { event.preventDefault(); reject(item); }
};

function Meta({ item }) {
  return (
    <Typography variant="caption" component="div" sx={{ color: palette.textMuted }}>
      <Box component="span" sx={{ color: palette.textSecondary }}>{[item.participant, item.company].filter(Boolean).join(' · ') || 'Invitado'}</Box>
      {' · '}
      <Tooltip title={formatDateTime(item.created_at)}><span>{timeAgo(item.created_at)}</span></Tooltip>
      {item.moderated_by && ` · moderó ${item.moderated_by}`}
    </Typography>
  );
}

function PublicAs({ item }) {
  return (
    <Typography variant="caption" sx={{ color: palette.textMuted }}>
      En el muro: <Box component="span" sx={{ color: palette.mint, fontWeight: 500 }}>{item.author}</Box>
      {' '}({DISPLAY_MODE[item.display_mode]?.toLowerCase()})
    </Typography>
  );
}

function ModerationRow({ item, ...actions }) {
  return (
    <Box component="li" tabIndex={0} onKeyDown={shortcuts(item, actions)}
      aria-label={`Compromiso de ${item.participant || 'invitado'}: ${item.body}`}
      sx={{
        display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: { xs: 1.5, md: 3 }, alignItems: { md: 'center' },
        px: 2.5, py: 2, borderBottom: `1px solid ${palette.divider}`, transition: transition(),
        '&:last-of-type': { borderBottom: 0 }, '&:hover': { backgroundColor: palette.surfaceAlt },
        '&:focus-visible': { ...focusRing, outlineOffset: -2 },
        animation: 'rowIn 180ms ease-out', '@keyframes rowIn': { from: { opacity: 0 }, to: { opacity: 1 } },
      }}>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontSize: type.bodyLg, lineHeight: 1.5, mb: 0.75, overflowWrap: 'anywhere' }}>“{item.body}”</Typography>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 0.25, sm: 1.5 }}>
          <Meta item={item} />
          <PublicAs item={item} />
        </Stack>
      </Box>
      {item.status !== 'PENDING' && <StatusBadge map={FEEDBACK_STATUS} value={item.status} />}
      <Actions item={item} {...actions} />
    </Box>
  );
}

function ModerationCard({ item, ...actions }) {
  return (
    <Paper component="li" tabIndex={0} onKeyDown={shortcuts(item, actions)}
      aria-label={`Compromiso de ${item.participant || 'invitado'}: ${item.body}`}
      sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5, '&:focus-visible': focusRing }}>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <StatusBadge map={FEEDBACK_STATUS} value={item.status} />
        <Typography variant="caption" sx={{ color: palette.textMuted }}>{timeAgo(item.created_at)}</Typography>
      </Stack>
      <Typography sx={{ fontSize: type.bodyLg, lineHeight: 1.5, flex: 1, overflowWrap: 'anywhere' }}>“{item.body}”</Typography>
      <Box>
        <PublicAs item={item} />
        <Typography variant="caption" component="div" sx={{ color: palette.textMuted }}>
          {[item.participant, item.company].filter(Boolean).join(' · ')}
        </Typography>
      </Box>
      <Actions item={item} {...actions} stretch />
    </Paper>
  );
}
