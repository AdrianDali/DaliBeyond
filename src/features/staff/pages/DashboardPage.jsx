import { Box, Chip, Stack, Table, TableBody, TableCell, TableHead, TableRow, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { BarChart } from '@mui/x-charts/BarChart';
import { PieChart } from '@mui/x-charts/PieChart';
import InsightsRoundedIcon from '@mui/icons-material/InsightsRounded';
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded';
import HowToRegRoundedIcon from '@mui/icons-material/HowToRegRounded';
import NfcRoundedIcon from '@mui/icons-material/NfcRounded';
import FactCheckRoundedIcon from '@mui/icons-material/FactCheckRounded';
import HandshakeRoundedIcon from '@mui/icons-material/HandshakeRounded';
import ForumRoundedIcon from '@mui/icons-material/ForumRounded';
import ViewInArRoundedIcon from '@mui/icons-material/ViewInArRounded';
import { useNavigate } from 'react-router-dom';

import { staffApi } from '../../../api/staff';
import { ErrorState, LoadingState, ScoreBar } from '../../../components/ui';
import { bandColors, palette, stationColors } from '../../../theme/tokens';
import { formatDate, formatNumber, formatPercent } from '../../../utils/format';
import { scoreColor } from '../../guest/pulse';
import KpiCard from '../components/KpiCard';
import SectionCard from '../components/SectionCard';
import StaffHeader from '../components/StaffHeader';
import { EXPERIENCE_TYPE, LEAD_SOURCE, LEAD_STATUS, MESSAGE_STATUS } from '../labels';
import { useStaffData } from '../useStaffData';

const chartSx = {
  '& .MuiChartsAxis-line, & .MuiChartsAxis-tick': { stroke: `${palette.border} !important` },
  '& .MuiChartsAxis-tickLabel': { fill: `${palette.textSecondary} !important` },
  '& .MuiChartsGrid-line': { stroke: palette.border },
};

export default function DashboardPage() {
  const navigate = useNavigate();
  const { data, error, loading, reload } = useStaffData(() => staffApi.dashboard(), [], { interval: 15000 });

  if (loading && !data) return <LoadingState label="Cargando el tablero…" minHeight="60vh" />;
  if (error && !data) return <ErrorState error={error} onRetry={reload} minHeight="60vh" />;

  const { kpis, event } = data;
  return (
    <>
      <StaffHeader
        icon={<InsightsRoundedIcon />}
        title="Tablero del evento"
        description={`${event.name} · ${formatDate(event.starts_at)} · ${event.venue}`}
        live updatedAt={data.server_time}
        actions={!event.is_active && <Chip label="Evento inactivo" color="warning" variant="outlined" size="small" />}
      />

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', mb: 3 }}>
        <KpiCard label="Invitados" value={kpis.invited} hint={`${formatNumber(kpis.confirmed)} confirmaron`}
          icon={<GroupsRoundedIcon />} accent={palette.blue} onClick={() => navigate('/staff/invitados')} />
        <KpiCard label="Llegaron" value={kpis.checked_in} hint={`${formatPercent(kpis.checked_in, kpis.invited)} de los invitados`}
          icon={<HowToRegRoundedIcon />} />
        <KpiCard label="Cubos entregados" value={kpis.cubes_assigned} icon={<ViewInArRoundedIcon />}
          accent={palette.yellow} />
        <KpiCard label="Lecturas en monolitos" value={kpis.interactions}
          hint={kpis.interaction_errors ? `${formatNumber(kpis.interaction_errors)} con error` : 'Sin errores'}
          icon={<NfcRoundedIcon />} accent={palette.blue} onClick={() => navigate('/staff/equipos')} />
        <KpiCard label="Diagnósticos completados" value={kpis.assessments_completed}
          hint={`${formatNumber(kpis.assessments_in_progress)} en curso`} icon={<FactCheckRoundedIcon />} />
        <KpiCard label="Leads" value={kpis.leads} hint={`${formatNumber(kpis.leads_new)} sin contactar`}
          icon={<HandshakeRoundedIcon />} accent={palette.yellow} onClick={() => navigate('/staff/leads')} />
        <KpiCard label="Comentarios por moderar" value={kpis.feedback_pending}
          hint={`${formatNumber(kpis.feedback_approved)} en el muro`} icon={<ForumRoundedIcon />}
          accent={kpis.feedback_pending ? palette.orange : palette.mint} onClick={() => navigate('/staff/moderacion')} />
      </Box>

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', lg: '5fr 7fr' }, mb: 2 }}>
        <SectionCard title="Embudo del evento" subtitle="De la invitación al interés comercial">
          <Funnel steps={data.funnel} />
        </SectionCard>
        <SectionCard title="Actividad por hora" subtitle="Lecturas correctas en cada monolito">
          <Timeline rows={data.timeline} stations={data.stations} />
        </SectionCard>
      </Box>

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, mb: 2 }}>
        {data.questionnaires.map((q) => <QuestionnaireCard key={q.slug} q={q} />)}
      </Box>

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', lg: '7fr 5fr' } }}>
        <SectionCard title="Monolitos" subtitle="Lecturas por estación">
          <StationsTable stations={data.stations} />
        </SectionCard>
        <SectionCard title="Interés comercial" subtitle="Leads por estado y temas más pedidos">
          <LeadsSummary leads={data.leads} total={kpis.leads} />
          <MessagesSummary messages={data.messages} />
        </SectionCard>
      </Box>
    </>
  );
}

function Funnel({ steps }) {
  const top = steps[0]?.value || 1;
  return (
    <Stack spacing={2}>
      {steps.map((step, index) => {
        const showShare = index > 0;
        return (
          <Box key={step.key}>
            <Stack direction="row" sx={{ alignItems: 'baseline', justifyContent: 'space-between' }}>
              <Typography variant="body2">{step.label}</Typography>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline' }}>
                <Typography fontWeight={700}>{formatNumber(step.value)}</Typography>
                {showShare && (
                  <Tooltip title="Porcentaje de los invitados">
                    <Typography variant="caption" color="text.secondary">{formatPercent(step.value, top)}</Typography>
                  </Tooltip>
                )}
              </Stack>
            </Stack>
            <ScoreBar value={(step.value / top) * 100} height={10} sx={{ mt: 0.75 }}
              color={[palette.blue, palette.mint, palette.mint, palette.yellow, palette.orange][index] || palette.mint} />
          </Box>
        );
      })}
    </Stack>
  );
}

function Timeline({ rows, stations }) {
  if (!rows.length) return <Empty text="Todavía no hay lecturas." />;
  const codes = stations.map((s) => s.code);
  return (
    <BarChart
      height={300}
      dataset={rows.map((row) => Object.fromEntries([['hour', row.hour], ...codes.map((c) => [c, row[c] || 0])]))}
      xAxis={[{ scaleType: 'band', dataKey: 'hour' }]}
      series={codes.map((code) => ({
        dataKey: code, label: `${code} · ${stations.find((s) => s.code === code)?.name || ''}`, stack: 'total',
        color: stationColors[code] || palette.textSecondary, valueFormatter: (v) => `${v ?? 0} lecturas`,
      }))}
      grid={{ horizontal: true }}
      margin={{ left: 0, right: 8 }}
      sx={chartSx}
      slotProps={{ legend: { sx: { color: palette.textSecondary } } }}
    />
  );
}

function QuestionnaireCard({ q }) {
  const total = q.bands.reduce((sum, b) => sum + b.count, 0);
  return (
    <SectionCard title={q.title} subtitle={`${formatNumber(q.completed)} completados · ${formatNumber(q.in_progress)} en curso`}
      action={(
        <Box sx={{ textAlign: 'right' }}>
          <Typography variant="caption" color="text.secondary">Promedio</Typography>
          <Typography sx={{ fontSize: '2rem', fontWeight: 700, lineHeight: 1, color: scoreColor(q.average) }}>
            {q.average === null ? '—' : Math.round(q.average)}
          </Typography>
        </Box>
      )}>
      {total ? (
        <>
          <Stack direction="row" sx={{ height: 14, borderRadius: 7, overflow: 'hidden', mb: 1.5 }}>
            {q.bands.map((b) => (
              <Tooltip key={b.label} title={`${b.label}: ${b.count}`}>
                <Box sx={{ width: `${(b.count / total) * 100}%`, backgroundColor: bandColors[b.color],
                  borderRight: `2px solid ${palette.surface}` }} />
              </Tooltip>
            ))}
          </Stack>
          <Stack direction="row" spacing={2} useFlexGap sx={{ flexWrap: 'wrap', mb: q.dimensions.length ? 2.5 : 0 }}>
            {q.bands.map((b) => (
              <Stack key={b.label} direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                <Box sx={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: bandColors[b.color] }} />
                <Typography variant="caption" color="text.secondary">
                  {b.label} · {b.count} ({formatPercent(b.count, total)})
                </Typography>
              </Stack>
            ))}
          </Stack>
        </>
      ) : <Empty text="Aún no hay diagnósticos completados." />}
      {q.dimensions.length > 0 && total > 0 && (
        <BarChart
          height={260}
          layout="horizontal"
          dataset={q.dimensions.map((d) => ({ name: d.name, average: d.average }))}
          yAxis={[{ scaleType: 'band', dataKey: 'name', width: 140 }]}
          xAxis={[{ min: 0, max: 100 }]}
          series={[{ dataKey: 'average', label: 'Promedio por dimensión', color: palette.mint,
            valueFormatter: (v) => (v === null ? '—' : `${Math.round(v)} / 100`) }]}
          hideLegend
          grid={{ vertical: true }}
          margin={{ left: 0, right: 16 }}
          sx={chartSx}
        />
      )}
    </SectionCard>
  );
}

function StationsTable({ stations }) {
  return (
    <Box sx={{ overflowX: 'auto' }}>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Estación</TableCell>
            <TableCell align="right">Personas</TableCell>
            <TableCell align="right">Correctas</TableCell>
            <TableCell align="right">Repetidas</TableCell>
            <TableCell align="right">Errores</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {stations.map((s) => (
            <TableRow key={s.code}>
              <TableCell>
                <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                  <Box sx={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: stationColors[s.code] }} />
                  <Box>
                    <Typography variant="body2" fontWeight={500}>{s.code} · {s.name}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {EXPERIENCE_TYPE[s.type] || s.type}{!s.is_active && ' · inactiva'}
                    </Typography>
                  </Box>
                </Stack>
              </TableCell>
              <TableCell align="right">{formatNumber(s.people)}</TableCell>
              <TableCell align="right">{formatNumber(s.ok)}</TableCell>
              <TableCell align="right">{formatNumber(s.repeated)}</TableCell>
              <TableCell align="right" sx={{ color: s.errors ? palette.red : 'inherit' }}>{formatNumber(s.errors)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Box>
  );
}

function LeadsSummary({ leads, total }) {
  const data = Object.entries(LEAD_STATUS).map(([key, meta], id) => ({
    id, label: meta.label, value: leads.by_status[key] || 0, color: meta.color,
  })).filter((d) => d.value);
  return (
    <Box>
      {total ? (
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: 'center' }}>
          <PieChart height={180} width={180} hideLegend
            series={[{ data, innerRadius: 52, outerRadius: 82, paddingAngle: 2, cornerRadius: 4 }]} />
          <Stack spacing={1} sx={{ flex: 1, width: '100%' }}>
            {data.map((d) => (
              <Stack key={d.label} direction="row" sx={{ justifyContent: 'space-between' }}>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Box sx={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: d.color }} />
                  <Typography variant="body2">{d.label}</Typography>
                </Stack>
                <Typography variant="body2" fontWeight={500}>{d.value}</Typography>
              </Stack>
            ))}
            <Typography variant="caption" color="text.secondary" sx={{ pt: 1 }}>
              {Object.entries(leads.by_source).map(([k, v]) => `${LEAD_SOURCE[k] || k}: ${v}`).join(' · ')}
            </Typography>
          </Stack>
        </Stack>
      ) : <Empty text="Todavía no hay solicitudes." />}
      {leads.top_interests.length > 0 && (
        <Box sx={{ mt: 2 }}>
          <Typography variant="caption" color="text.secondary">Temas más pedidos</Typography>
          <Stack spacing={1} sx={{ mt: 1 }}>
            {leads.top_interests.map((item) => (
              <Stack key={item.interest} direction="row" spacing={2} sx={{ justifyContent: 'space-between' }}>
                <Typography variant="body2" noWrap>{item.interest}</Typography>
                <Typography variant="body2" color="text.secondary">{item.n}</Typography>
              </Stack>
            ))}
          </Stack>
        </Box>
      )}
    </Box>
  );
}

function MessagesSummary({ messages }) {
  const entries = Object.entries(messages);
  if (!entries.length) return null;
  return (
    <Box sx={{ mt: 2.5, pt: 2, borderTop: `1px solid ${palette.border}` }}>
      <Typography variant="caption" color="text.secondary">Mensajes de WhatsApp</Typography>
      <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', mt: 1 }}>
        {entries.map(([status, count]) => {
          const meta = MESSAGE_STATUS[status] || { label: status, color: palette.textSecondary };
          return (
            <Chip key={status} size="small" label={`${meta.label}: ${count}`}
              sx={{ color: meta.color, backgroundColor: alpha(meta.color, 0.1) }} />
          );
        })}
      </Stack>
    </Box>
  );
}

function Empty({ text }) {
  return (
    <Typography variant="body2" color="text.secondary" sx={{ py: 4, textAlign: 'center' }}>{text}</Typography>
  );
}
