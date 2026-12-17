import { Box, Stack, Typography } from '@mui/material';

import { Panel, Pill, ScoreBar, StatusDot } from '../../../components/ui';
import { palette, severityColors, signalStyles } from '../../../theme/tokens';
import { pad2 } from '../../../utils/format';
import { bandColor, scoreColor } from '../pulse';

const Divider = () => <Box sx={{ borderTop: `1px solid ${palette.border}` }} />;

/** Barra segmentada rojo / amarillo / verde con un marcador en el puntaje (Environmental). */
export function SegmentedGauge({ score, cuts = [50, 75] }) {
  const segments = [
    { from: 0, to: cuts[0], color: palette.red },
    { from: cuts[0], to: cuts[1], color: palette.yellow },
    { from: cuts[1], to: 100, color: palette.green },
  ];
  return (
    <Box sx={{ position: 'relative', height: 8, my: 3 }} aria-hidden>
      <Stack direction="row" spacing={0} sx={{ height: '100%', borderRadius: 8, overflow: 'hidden' }}>
        {segments.map((s) => (
          <Box key={s.from} sx={{ width: `${s.to - s.from}%`, backgroundColor: s.color }} />
        ))}
      </Stack>
      <Box sx={{ position: 'absolute', top: -5, left: `calc(${Math.min(Math.max(score, 1), 99)}% - 2px)`, width: 4,
        height: 18, borderRadius: 2, backgroundColor: palette.text, boxShadow: `0 0 0 3px ${palette.bgElevated}` }} />
    </Box>
  );
}

export function MaturityMap({ dimensions }) {
  return (
    <Panel title="Mapa de madurez">
      <Stack divider={<Divider />} spacing={2.25}>
        {dimensions.map((d) => {
          const color = bandColor(d.color);
          return (
            <Box key={d.name}>
              <Stack direction="row" spacing={2} sx={{ alignItems: 'baseline', justifyContent: 'space-between' }}>
                <Typography fontWeight={500}>{d.name}</Typography>
                <Typography sx={{ color, fontWeight: 500 }}>{Math.round(d.score)}</Typography>
              </Stack>
              <ScoreBar value={d.score} color={color} sx={{ mt: 1.5 }} />
            </Box>
          );
        })}
      </Stack>
    </Panel>
  );
}

export function Strengths({ strengths }) {
  return (
    <Panel title="Fortalezas detectadas">
      <Stack divider={<Divider />} spacing={2}>
        {strengths.map((s, i) => (
          <Box key={s.title}>
            <Typography fontWeight={500}>{pad2(i + 1)} · {s.title}</Typography>
            <Typography color="text.secondary" sx={{ mt: 0.5 }}>{s.text}</Typography>
          </Box>
        ))}
      </Stack>
    </Panel>
  );
}

/** "3 PRIORIDADES B27" del Corporate: punto con el color de la dimensión y etiqueta ALTA / MEDIA. */
export function DimensionPriorities({ priorities }) {
  return (
    <Panel title={`${priorities.length} prioridades B27`}>
      <Stack divider={<Divider />} spacing={2}>
        {priorities.map((p) => (
          <Stack key={p.title} direction="row" spacing={2} sx={{ alignItems: 'flex-start' }}>
            <StatusDot color={p.score !== undefined ? scoreColor(p.score) : severityColors[p.severity]} size={11}
              sx={{ mt: 0.9 }} />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography fontWeight={500} sx={{ fontSize: '1.08rem' }}>{p.title}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{p.text}</Typography>
            </Box>
            <Pill>{p.severity}</Pill>
          </Stack>
        ))}
      </Stack>
    </Panel>
  );
}

/** "LECTURA DE TUS RESPUESTAS" del Environmental: una señal por pregunta. */
export function Signals({ signals }) {
  return (
    <Panel title="Lectura de tus respuestas">
      <Stack divider={<Divider />} spacing={2}>
        {signals.map((s) => {
          const style = signalStyles[s.status] || signalStyles.REVIEW;
          return (
            <Stack key={s.label} direction="row" spacing={2} sx={{ alignItems: 'flex-start' }}>
              <StatusDot color={style.color} size={11} sx={{ mt: 0.9 }} />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Stack direction="row" spacing={1.5} sx={{ alignItems: 'baseline', justifyContent: 'space-between' }}>
                  <Typography fontWeight={500} sx={{ fontSize: '1.05rem' }}>{s.label}</Typography>
                  <Typography variant="caption" sx={{ color: palette.textSecondary, letterSpacing: '0.06em',
                    textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
                    {style.label}
                  </Typography>
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{s.text}</Typography>
              </Box>
            </Stack>
          );
        })}
      </Stack>
    </Panel>
  );
}

/** "PRIORIDAD B27" del Environmental: lista numerada con filete amarillo. */
export function NumberedPriorities({ priorities }) {
  return (
    <Panel title="Prioridad B27">
      <Box sx={{ borderLeft: `3px solid ${palette.yellow}`, pl: 2.5 }}>
        <Stack spacing={2.5}>
          {priorities.map((p, i) => (
            <Box key={p.title}>
              <Typography fontWeight={500} sx={{ fontSize: '1.08rem' }}>{i + 1}. {p.title}</Typography>
              <Typography sx={{ mt: 0.5, color: palette.text, opacity: 0.85 }}>{p.text}</Typography>
            </Box>
          ))}
        </Stack>
      </Box>
    </Panel>
  );
}

export function ExecutiveReading({ text }) {
  return (
    <Panel title="Lectura ejecutiva">
      <Typography sx={{ borderLeft: `3px solid ${palette.yellow}`, pl: 2.5, fontSize: '1.12rem', lineHeight: 1.6 }}>
        {text}
      </Typography>
    </Panel>
  );
}

export function NextLevel({ text }) {
  return (
    <Panel title="Siguiente nivel">
      <Typography fontWeight={500}>¿Qué cambiaría tu resultado?</Typography>
      <Typography color="text.secondary" sx={{ mt: 0.5 }}>{text}</Typography>
    </Panel>
  );
}
