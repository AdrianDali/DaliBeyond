import { useMemo, useState } from 'react';
import { Box, ButtonBase, Stack, Tooltip, Typography } from '@mui/material';
import { BarChart } from '@mui/x-charts/BarChart';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import MarkEmailReadOutlinedIcon from '@mui/icons-material/MarkEmailReadOutlined';
import HowToRegOutlinedIcon from '@mui/icons-material/HowToRegOutlined';
import ViewInArOutlinedIcon from '@mui/icons-material/ViewInArOutlined';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import HandshakeOutlinedIcon from '@mui/icons-material/HandshakeOutlined';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import BarChartRoundedIcon from '@mui/icons-material/BarChartRounded';
import { Link as RouterLink } from 'react-router-dom';

import { staffApi } from '../../../api/staff';
import AnimatedNumber from '../../../components/motion/AnimatedNumber';
import GrowBar from '../../../components/motion/GrowBar';
import { ErrorState } from '../../../components/ui';
import { bandColors, focusRing, palette, radius, stationColors, status, tabular, transition, type } from '../../../theme/tokens';
import { formatDate, formatNumber, formatPercent, formatTime } from '../../../utils/format';
import { scoreColor, shortTitle } from '../../guest/pulse';
import EmptyState from '../components/EmptyState';
import MetricCard from '../components/MetricCard';
import PageHeader from '../components/PageHeader';
import SectionCard from '../components/SectionCard';
import { PageSkeleton } from '../components/Skeletons';
import StatusBadge from '../components/StatusBadge';
import { eventStage } from '../eventStage';
import { LEAD_SOURCE, LEAD_STATUS, MESSAGE_STATUS, connectionState } from '../labels';
import { useStaffData } from '../useStaffData';

const TZ = 'America/Mexico_City';
/** Seis KPI en una fila solo cuando caben con holgura (laptop grande y escritorio). */
const WIDE = '@media (min-width: 1360px)';

async function loadDashboard() {
  // El estado de los equipos es complementario: si falla, el tablero se muestra igual.
  const [dashboard, equipment] = await Promise.allSettled([staffApi.dashboard(), staffApi.equipment()]);
  if (dashboard.status === 'rejected') throw dashboard.reason;
  return { ...dashboard.value, equipment: equipment.status === 'fulfilled' ? equipment.value : null };
}

export default function DashboardPage() {
  const { data, error, loading, reload, updatedAt } = useStaffData(loadDashboard, [], { interval: 15000 });
  // Monolito resaltado: se comparte entre la gráfica y el resumen por monolito.
  const [focus, setFocus] = useState(null);

  if (loading && !data) return <PageSkeleton />;
  if (error && !data) return <ErrorState error={error} onRetry={reload} minHeight="60vh" />;

  const { kpis, event, funnel } = data;
  const people = Object.fromEntries(funnel.map((step) => [step.key, step.value]));
  const stage = eventStage(event, data.server_time);

  return (
    <>
      <PageHeader
        title="Tablero"
        description={[event.name, formatDate(event.starts_at), event.venue].filter(Boolean).join(' · ')}
        meta={(
          <>
            <StatusBadge tone={stage.tone} label={stage.label} pulse={stage.live} title={stage.note} />
            {stage.note && <Typography variant="caption" sx={{ color: palette.textSecondary }}>{stage.note}</Typography>}
            {updatedAt && (
              <Typography variant="caption" sx={{ color: palette.textMuted, width: { xs: '100%', sm: 'auto' } }}>
                Datos de las {formatTime(new Date(updatedAt).toISOString())} · se actualizan cada 15 s
              </Typography>
            )}
          </>
        )}
      />

      <Section title="Resumen operativo">
        <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' }, [WIDE]: { gridTemplateColumns: 'repeat(6, 1fr)' } }}>
          <MetricCard label="Invitados" value={kpis.invited} icon={<BadgeOutlinedIcon />} to="/staff/invitados"
            context="Registrados al evento" info="Personas con registro en este evento, hayan confirmado o no." />
          <MetricCard label="Confirmaron" value={kpis.confirmed} icon={<MarkEmailReadOutlinedIcon />}
            to="/staff/invitados?status=CONFIRMED" ratio={kpis.invited ? kpis.confirmed / kpis.invited : 0}
            context={`${formatPercent(kpis.confirmed, kpis.invited)} de los invitados`}
            info="Incluye a quienes ya llegaron. El enlace abre a los confirmados que aún no llegan." />
          <MetricCard label="Presentes" value={kpis.checked_in} icon={<HowToRegOutlinedIcon />}
            to="/staff/invitados?status=CHECKED_IN&ordering=arrival" ratio={kpis.invited ? kpis.checked_in / kpis.invited : 0}
            context={`${formatPercent(kpis.checked_in, kpis.invited)} de asistencia`}
            info="Hicieron check-in en el monolito de bienvenida (M01)." />
          <MetricCard label="Cubos entregados" value={kpis.cubes_assigned} icon={<ViewInArOutlinedIcon />}
            to="/staff/invitados?cube=assigned" context="Credenciales NFC asignadas"
            info="Cubos NFC con un invitado asignado y vigentes." />
          <MetricCard label="Diagnósticos completados" value={kpis.assessments_completed} icon={<FactCheckOutlinedIcon />}
            to="/staff/invitados?assessment=completed"
            context={`${formatNumber(people.completed)} personas · ${formatNumber(kpis.assessments_in_progress)} en curso`}
            info="Cuenta diagnósticos, no personas: alguien que hizo Environmental y Corporate suma dos." />
          <MetricCard label="Leads" value={kpis.leads} icon={<HandshakeOutlinedIcon />} to="/staff/leads"
            tone={kpis.leads_new ? 'pending' : undefined}
            context={kpis.leads_new ? `${formatNumber(kpis.leads_new)} sin contactar` : 'Todos atendidos'}
            info="Solicitudes de información de los invitados." />
        </Box>
      </Section>

      {/* Lo que requiere atención va junto a la actividad: es lo primero que revisa el operador.
          Las columnas toman su altura natural (alignItems: start): ningún bloque se estira de relleno. */}
      <Box sx={{ display: 'grid', gap: 1.5, mb: 3, gridTemplateColumns: { xs: '1fr', lg: '8fr 4fr' } }}>
        <SectionCard title="Actividad por monolito"
          subtitle="Lecturas correctas por hora y en el día. Pasa el cursor por un monolito para resaltarlo en ambas vistas."
          action={<HeaderLink to="/staff/equipos">Ver equipos</HeaderLink>}>
          <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) 240px' } }}>
            <Box sx={{ minWidth: 0 }}>
              <Timeline rows={data.timeline} stations={data.stations} event={event} focus={focus} onFocus={setFocus} />
            </Box>
            <StationsSummary stations={data.stations} focus={focus} onFocus={setFocus} />
          </Box>
        </SectionCard>
        <EventStatus kpis={kpis} equipment={data.equipment} serverTime={data.server_time} />
      </Box>

      <Box sx={{ display: 'grid', gap: 1.5, mb: 3, alignItems: 'start', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
        <SectionCard title="Participación" subtitle="Personas únicas en cada paso, sobre el total de invitados">
          <Funnel steps={funnel} />
        </SectionCard>
        <SectionCard title="Interés comercial" subtitle="Solicitudes de información"
          action={<HeaderLink to="/staff/leads">Ver leads</HeaderLink>}>
          <LeadsSummary leads={data.leads} total={kpis.leads} messages={data.messages} />
        </SectionCard>
      </Box>

      <Section title="Resultados B27 Pulse">
        <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' } }}>
          {data.questionnaires.map((q) => <QuestionnaireCard key={q.slug} q={q} />)}
        </Box>
      </Section>
    </>
  );
}

function Section({ title, children }) {
  return (
    <Box component="section" sx={{ mb: 3 }}>
      <Typography component="h2" sx={{ fontSize: type.small, fontWeight: 600, color: palette.textSecondary, mb: 1.25 }}>
        {title}
      </Typography>
      {children}
    </Box>
  );
}

function HeaderLink({ to, children }) {
  return (
    <ButtonBase component={RouterLink} to={to} sx={{
      fontSize: type.small, color: palette.textSecondary, borderRadius: `${radius.sm}px`, px: 0.75, py: 0.25,
      transition: transition(), '&:hover': { color: palette.text }, '&.Mui-focusVisible': focusRing,
    }}>
      {children}<ChevronRightRoundedIcon sx={{ fontSize: 16 }} />
    </ButtonBase>
  );
}

// ─── Estado del evento: lo que requiere atención ────────────────────────────────────────────

function EventStatus({ kpis, equipment, serverTime }) {
  const rows = [];
  if (equipment) {
    const now = new Date(serverTime).getTime();
    const devices = equipment.stations.filter((s) => s.is_active).flatMap((s) => s.devices).filter((d) => d.is_active);
    const deviceStates = devices.map((d) => connectionState({ online: d.online, lastSeenAt: d.last_seen_at, serverNow: now }));
    const devicesUp = deviceStates.filter((s) => s === 'ONLINE' || s === 'UNSTABLE').length;
    const screens = equipment.screens.filter((s) => s.is_active);
    const screensUp = screens.filter((s) => s.online).length;
    const unstable = deviceStates.filter((s) => s === 'UNSTABLE').length;
    rows.push({
      label: 'Monolitos conectados', value: `${devicesUp} de ${devices.length}`, to: '/staff/equipos#incidencias',
      tone: devices.length === 0 ? 'neutral' : devicesUp < devices.length ? 'danger' : unstable ? 'warning' : 'success',
      note: devices.length === 0 ? 'Sin ESP32 registrados' : devicesUp < devices.length ? `${devices.length - devicesUp} sin conexión`
        : unstable ? `${unstable} con conexión inestable` : 'Todos en línea',
    });
    rows.push({
      label: 'Pantallas activas', value: `${screensUp} de ${screens.length}`, to: '/staff/equipos#pantallas',
      tone: screens.length === 0 ? 'neutral' : screensUp < screens.length ? 'danger' : 'success',
      note: screens.length === 0 ? 'Sin pantallas registradas' : screensUp < screens.length ? `${screens.length - screensUp} sin conexión` : 'Todas en línea',
    });
  }
  rows.push({
    label: 'Lecturas con incidencia', value: formatNumber(kpis.interaction_errors), to: '/staff/equipos#lecturas',
    tone: kpis.interaction_errors ? 'warning' : 'success',
    note: kpis.interaction_errors ? 'Cubos desconocidos, anulados o errores' : 'Sin incidencias',
  });
  rows.push({
    label: 'Compromisos por moderar', value: formatNumber(kpis.feedback_pending), to: '/staff/moderacion',
    tone: kpis.feedback_pending ? 'pending' : 'success',
    note: `${formatNumber(kpis.feedback_approved)} en el muro`,
  });

  const attention = rows.filter((r) => ['danger', 'warning', 'pending'].includes(r.tone)).length;
  return (
    <SectionCard title="Estado del evento" flush sx={{ height: '100%' }}
      action={<StatusBadge tone={attention ? 'pending' : 'success'} label={attention ? `${attention} por atender` : 'Todo en orden'} />}>
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, pb: 1 }}>
        {rows.map((row) => (
          <Box component="li" key={row.label}>
            <ButtonBase component={RouterLink} to={row.to} sx={{
              width: '100%', display: 'flex', alignItems: 'center', gap: 1.5, px: 2.5, py: 1.25, textAlign: 'left',
              transition: transition(), '&:hover': { backgroundColor: palette.surfaceAlt },
              '&.Mui-focusVisible': { ...focusRing, outlineOffset: -2 },
            }}>
              <Box aria-hidden sx={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: status[row.tone].fg, flexShrink: 0 }} />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>{row.label}</Typography>
                <Typography variant="caption" sx={{ color: palette.textMuted }}>{row.note}</Typography>
              </Box>
              <Typography sx={{ fontWeight: 600, ...tabular, color: row.tone === 'success' || row.tone === 'neutral' ? palette.text : status[row.tone].fg }}>
                {row.value}
              </Typography>
              <ChevronRightRoundedIcon sx={{ fontSize: 18, color: palette.textMuted }} />
            </ButtonBase>
          </Box>
        ))}
      </Box>
    </SectionCard>
  );
}

// ─── Participación ──────────────────────────────────────────────────────────────────────────

function Funnel({ steps }) {
  const top = steps[0]?.value || 0;
  return (
    <Stack spacing={1.75}>
      {steps.map((step, index) => {
        const share = top ? step.value / top : 0;
        return (
          <Box key={step.key}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline', mb: 0.75 }}>
              <Typography variant="body2" sx={{ flex: 1 }}>{step.label}</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600, ...tabular }}><AnimatedNumber value={step.value} countUp={false} /></Typography>
              {index > 0 && (
                <Typography variant="caption" sx={{ color: palette.textMuted, width: 44, textAlign: 'right', ...tabular }}>
                  {formatPercent(step.value, top)}
                </Typography>
              )}
            </Stack>
            <GrowBar value={share} min={0.015} delay={index * 0.05} color={index === 0 ? palette.textMuted : palette.gold}
              opacity={index === 0 ? 0.6 : 1 - index * 0.12} role="img"
              aria-label={`${step.label}: ${formatNumber(step.value)} personas${index > 0 ? `, ${formatPercent(step.value, top)} de los invitados` : ''}`} />
          </Box>
        );
      })}
      <Typography variant="caption" sx={{ color: palette.textMuted, pt: 0.5 }}>
        Cada persona cuenta una vez por paso, aunque haya hecho los dos diagnósticos.
      </Typography>
    </Stack>
  );
}

// ─── Actividad temporal ─────────────────────────────────────────────────────────────────────

const hourOf = (iso) => Number(new Intl.DateTimeFormat('es-MX', { hour: '2-digit', hourCycle: 'h23', timeZone: TZ })
  .format(new Date(iso)));

/** Horas del evento (inicio → fin) más las que tengan lecturas fuera de ese rango. */
function buildHours(rows, event) {
  const hours = new Set(rows.map((r) => Number(r.hour.slice(0, 2))));
  if (event.starts_at && event.ends_at) {
    for (let h = hourOf(event.starts_at); h <= hourOf(event.ends_at); h += 1) hours.add(h);
  }
  return [...hours].sort((a, b) => a - b).map((h) => `${String(h).padStart(2, '0')}:00`);
}

function Timeline({ rows, stations, event, focus, onFocus }) {
  const [hidden, setHidden] = useState(() => new Set());
  const codes = stations.map((s) => s.code);
  const dataset = useMemo(() => {
    const byHour = Object.fromEntries(rows.map((r) => [r.hour, r]));
    return buildHours(rows, event).map((hour) => Object.fromEntries([['hour', hour],
      ...stations.map((s) => [s.code, byHour[hour]?.[s.code] || 0])]));
  }, [rows, event, stations]);
  const totals = Object.fromEntries(codes.map((c) => [c, rows.reduce((sum, r) => sum + (r[c] || 0), 0)]));

  if (!rows.length) {
    return <EmptyState icon={<BarChartRoundedIcon />} title="Todavía no hay lecturas"
      description="La actividad aparecerá aquí en cuanto los monolitos lean el primer cubo." minHeight={280} />;
  }

  const toggle = (code) => setHidden((current) => {
    const next = new Set(current);
    if (next.has(code)) next.delete(code);
    else if (next.size < codes.length - 1) next.add(code); // siempre queda al menos una serie
    return next;
  });

  return (
    <>
      <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', mb: 1 }} role="group" aria-label="Series visibles">
        {stations.map((s) => {
          const on = !hidden.has(s.code);
          return (
            <ButtonBase key={s.code} onClick={() => toggle(s.code)} aria-pressed={on}
              aria-label={`${s.code} ${s.name}: ${totals[s.code]} lecturas. ${on ? 'Ocultar' : 'Mostrar'} en la gráfica`}
              onMouseEnter={() => on && onFocus(s.code)} onMouseLeave={() => onFocus(null)}
              onFocus={() => on && onFocus(s.code)} onBlur={() => onFocus(null)} sx={{
              gap: 1, px: 1.25, height: 32, borderRadius: `${radius.sm}px`, fontSize: type.caption,
              border: `1px solid ${focus === s.code ? stationColors[s.code] : on ? palette.borderStrong : palette.border}`,
              color: on ? palette.text : palette.textMuted, textDecoration: on ? 'none' : 'line-through',
              opacity: focus && focus !== s.code ? 0.6 : 1,
              transition: transition(['background-color', 'border-color', 'color', 'opacity']),
              '&:hover': { backgroundColor: palette.surfaceAlt }, '&.Mui-focusVisible': focusRing,
            }}>
              <Box aria-hidden sx={{ width: 8, height: 8, borderRadius: 0.5, backgroundColor: on ? stationColors[s.code] : palette.track }} />
              {s.code} · {s.name}
              <Box component="span" sx={{ color: palette.textMuted, ...tabular }}>{formatNumber(totals[s.code])}</Box>
            </ButtonBase>
          );
        })}
      </Stack>
      <BarChart
        height={280}
        dataset={dataset}
        xAxis={[{ scaleType: 'band', dataKey: 'hour', categoryGapRatio: 0.35, valueFormatter: (v) => `${v} h` }]}
        yAxis={[{ tickMinStep: 1, width: 36 }]}
        series={codes.filter((c) => !hidden.has(c)).map((code) => ({
          id: code, dataKey: code, highlightScope: { highlight: 'series', fade: 'global' }, label: `${code} · ${stations.find((s) => s.code === code)?.name || ''}`, stack: 'total',
          color: stationColors[code] || palette.textSecondary,
          valueFormatter: (v) => `${formatNumber(v ?? 0)} ${v === 1 ? 'lectura' : 'lecturas'}`,
        }))}
        hideLegend
        // Resaltado compartido: pasar por una barra resalta su monolito también en el resumen de al lado.
        highlightedItem={focus && !hidden.has(focus) ? { seriesId: focus } : null}
        onHighlightChange={(item) => onFocus(item?.seriesId ?? null)}
        grid={{ horizontal: true }}
        margin={{ left: 4, right: 8, top: 8, bottom: 4 }}
        borderRadius={2}
        sx={{
          '& .MuiChartsAxis-line, & .MuiChartsAxis-tick': { stroke: `${palette.border} !important` },
          '& .MuiChartsAxis-tickLabel': { fill: `${palette.textMuted} !important`, fontSize: '11px !important' },
          '& .MuiChartsGrid-line': { stroke: palette.divider },
          // El resaltado de la librería aclara demasiado el color; se mantiene el tono de la estación.
          '& .MuiBarElement-root': { transition: 'opacity 180ms' },
          '& .MuiBarElement-highlighted': { filter: 'brightness(0.86) saturate(0.9)' },
        }}
      />
    </>
  );
}

function StationsSummary({ stations, focus, onFocus }) {
  const max = Math.max(1, ...stations.map((s) => s.ok + s.repeated));
  if (!stations.length) return <EmptyState dense title="Sin monolitos configurados" />;
  return (
    <Stack spacing={0.5} sx={{ mx: -1 }}>
      {stations.map((s, index) => {
        const reads = s.ok + s.repeated;
        const dimmed = focus && focus !== s.code;
        return (
          <Box key={s.code} onMouseEnter={() => onFocus(s.code)} onMouseLeave={() => onFocus(null)}
            sx={{ px: 1, py: 0.75, borderRadius: `${radius.md}px`, opacity: dimmed ? 0.45 : 1,
              backgroundColor: focus === s.code ? palette.surfaceAlt : 'transparent',
              transition: transition(['background-color', 'opacity']) }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline' }}>
              <Typography variant="body2" sx={{ fontWeight: 600, color: stationColors[s.code], ...tabular }}>{s.code}</Typography>
              <Typography variant="body2" sx={{ flex: 1, color: palette.textSecondary }} noWrap>
                {s.name}{!s.is_active && ' · inactiva'}
              </Typography>
              <Tooltip title={`${s.ok} correctas · ${s.repeated} repetidas`}>
                <Typography variant="body2" sx={{ fontWeight: 600, ...tabular }}><AnimatedNumber value={reads} countUp={false} /></Typography>
              </Tooltip>
            </Stack>
            <GrowBar value={reads / max} height={4} delay={index * 0.05} color={stationColors[s.code] || palette.textSecondary}
              sx={{ my: 0.75 }} aria-hidden />
            <Stack direction="row" spacing={1.5}>
              <Typography variant="caption" sx={{ color: palette.textMuted }}>{formatNumber(s.people)} {s.people === 1 ? 'persona' : 'personas'}</Typography>
              {s.errors > 0 && (
                <Typography variant="caption" sx={{ color: status.warning.fg }}>
                  {formatNumber(s.errors)} {s.errors === 1 ? 'incidencia' : 'incidencias'}
                </Typography>
              )}
            </Stack>
          </Box>
        );
      })}
    </Stack>
  );
}

// ─── Interés comercial ──────────────────────────────────────────────────────────────────────

function LeadsSummary({ leads, total, messages }) {
  if (!total) {
    return <EmptyState dense icon={<HandshakeOutlinedIcon />} title="Todavía no hay solicitudes"
      description="Aparecen cuando un invitado pide información desde su diagnóstico o el formulario." minHeight={160} />;
  }
  const segments = Object.entries(LEAD_STATUS).map(([key, meta]) => ({ key, ...meta, value: leads.by_status[key] || 0 }));
  const sources = Object.entries(leads.by_source);
  const messageEntries = Object.entries(messages || {});

  return (
    <Stack spacing={2}>
      <Box>
        <Stack direction="row" sx={{ height: 8, borderRadius: 1, overflow: 'hidden', gap: '2px', mb: 1.5 }}
          role="img" aria-label={segments.map((s) => `${s.label}: ${s.value}`).join(', ')}>
          {segments.filter((s) => s.value).map((s) => (
            <Box key={s.key} sx={{ flex: s.value, backgroundColor: s.color }} />
          ))}
        </Stack>
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
          {segments.map((s) => (
            <Stack key={s.key} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Box aria-hidden sx={{ width: 8, height: 8, borderRadius: 0.5, backgroundColor: s.color }} />
              <Typography variant="body2" sx={{ flex: 1, color: palette.textSecondary }}>{s.label}</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600, ...tabular }}>{s.value}</Typography>
            </Stack>
          ))}
        </Box>
        {sources.length > 0 && (
          <Typography variant="caption" component="p" sx={{ color: palette.textMuted, mt: 1.25 }}>
            Origen: {sources.map(([k, v]) => `${LEAD_SOURCE[k] || k} ${v}`).join(' · ')}
          </Typography>
        )}
      </Box>

      {leads.top_interests.length > 0 && (
        <Box>
          <Typography variant="caption" sx={{ color: palette.textMuted }}>Temas más pedidos</Typography>
          <Stack component="ol" spacing={0.75} sx={{ m: 0, mt: 0.75, p: 0, listStyle: 'none' }}>
            {leads.top_interests.map((item) => (
              <Stack component="li" key={item.interest} direction="row" spacing={2}>
                <Typography variant="body2" noWrap sx={{ flex: 1 }}>{item.interest}</Typography>
                <Typography variant="body2" sx={{ color: palette.textSecondary, ...tabular }}>{item.n}</Typography>
              </Stack>
            ))}
          </Stack>
        </Box>
      )}

      {messageEntries.length > 0 && (
        <Box sx={{ pt: 1.5, borderTop: `1px solid ${palette.divider}` }}>
          <Typography variant="caption" sx={{ color: palette.textMuted }}>Mensajes de WhatsApp</Typography>
          <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap', mt: 0.75 }}>
            {messageEntries.map(([key, count]) => (
              <StatusBadge key={key} map={MESSAGE_STATUS} value={key}
                label={`${MESSAGE_STATUS[key]?.label || key} ${formatNumber(count)}`} />
            ))}
          </Stack>
        </Box>
      )}
    </Stack>
  );
}

// ─── Resultados ESG ─────────────────────────────────────────────────────────────────────────

function QuestionnaireCard({ q }) {
  const total = q.bands.reduce((sum, b) => sum + b.count, 0);
  const average = q.average === null ? null : Math.round(q.average);
  return (
    <SectionCard title={shortTitle(q.title)}
      subtitle={`${formatNumber(q.completed)} completados · ${formatNumber(q.in_progress)} en curso`}
      action={(
        <Box sx={{ textAlign: 'right' }}>
          <Typography sx={{ fontSize: type.metric, fontWeight: 600, lineHeight: 1, color: scoreColor(average), ...tabular }}>
            {average === null ? '—' : <AnimatedNumber value={average} />}
            {average !== null && <Box component="span" sx={{ fontSize: type.small, color: palette.textMuted, fontWeight: 400 }}> /100</Box>}
          </Typography>
          <Typography variant="caption" sx={{ color: palette.textMuted }}>Promedio</Typography>
        </Box>
      )}>
      {!total ? (
        <EmptyState dense icon={<FactCheckOutlinedIcon />} title="Aún no hay diagnósticos completados"
          description={q.in_progress ? `${formatNumber(q.in_progress)} en curso en este momento.` : undefined} minHeight={140} />
      ) : (
        <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', sm: q.dimensions.length ? '1fr 1fr' : '1fr' } }}>
          <Box>
            <Typography variant="caption" sx={{ color: palette.textMuted }}>Distribución por nivel</Typography>
            <Stack spacing={1.25} sx={{ mt: 1 }}>
              {q.bands.map((b) => (
                <Box key={b.label}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline' }}>
                    <Typography variant="body2" sx={{ flex: 1 }}>{b.label}</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600, ...tabular }}>{b.count}</Typography>
                    <Typography variant="caption" sx={{ color: palette.textMuted, width: 40, textAlign: 'right', ...tabular }}>
                      {formatPercent(b.count, total)}
                    </Typography>
                  </Stack>
                  <GrowBar value={b.count / total} color={bandColors[b.color] || palette.textSecondary} sx={{ mt: 0.5 }} aria-hidden />
                </Box>
              ))}
            </Stack>
          </Box>
          {q.dimensions.length > 0 && (
            <Box>
              <Typography variant="caption" sx={{ color: palette.textMuted }}>Promedio por dimensión</Typography>
              <Stack spacing={1} sx={{ mt: 1 }}>
                {q.dimensions.map((d) => (
                  <Stack key={d.name} direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
                    <Typography variant="caption" sx={{ width: 128, flexShrink: 0, color: palette.textSecondary }} noWrap title={d.name}>
                      {d.name}
                    </Typography>
                    <GrowBar value={(d.average ?? 0) / 100} color={scoreColor(d.average)} sx={{ flex: 1 }} aria-hidden />
                    <Typography variant="caption" sx={{ width: 24, textAlign: 'right', fontWeight: 600, ...tabular }}>
                      {d.average === null ? '—' : Math.round(d.average)}
                    </Typography>
                  </Stack>
                ))}
              </Stack>
            </Box>
          )}
        </Box>
      )}
    </SectionCard>
  );
}
