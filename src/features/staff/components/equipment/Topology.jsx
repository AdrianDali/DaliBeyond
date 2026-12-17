import { Box, Stack, Typography } from '@mui/material';

import { palette, stationColors } from '../../../../theme/tokens';
import { CONNECTION } from '../../labels';

const W = 960;
const H = 400;
const NODE = { w: 210, h: 66 };
const SERVER = { x: W / 2 - 95, y: H / 2 - 44, w: 190, h: 88 };
/** Una lectura en este lapso cuenta como actividad reciente y anima la conexión. */
const ACTIVE_MS = 90000;
const UP = ['ONLINE', 'UNSTABLE'];

const column = (count, index) => (count <= 1 ? H / 2 : 36 + NODE.h / 2 + index * ((H - 72 - NODE.h) / (count - 1)));

/**
 * Vista complementaria de la infraestructura: monolitos → servidor → pantallas.
 * - Línea continua: conexión de red real con el servidor (heartbeat o sondeo de la pantalla).
 *   Se anima solo si el equipo está en línea y hubo actividad real reciente; un equipo
 *   desconectado queda gris y quieto.
 * - Línea punteada: relación lógica. El monolito no habla con la pantalla: su lectura llega al
 *   servidor y la pantalla la recibe en su siguiente consulta.
 * No reemplaza a las tarjetas, que siguen siendo la vista accesible y detallada.
 */
export default function Topology({ stations, screens, now }) {
  const active = stations.filter((s) => s.state !== 'INACTIVE');
  const stationNodes = active.map((s, i) => ({ ...s, cy: column(active.length, i) }));
  const screenNodes = screens.filter((sc) => sc.state !== 'INACTIVE').map((sc, i, list) => ({ ...sc, cy: column(list.length, i) }));
  const up = stationNodes.filter((s) => UP.includes(s.state)).length;
  const screensUp = screenNodes.filter((s) => UP.includes(s.state)).length;
  const summary = `Topología: ${up} de ${stationNodes.length} monolitos y ${screensUp} de ${screenNodes.length} pantallas conectados al servidor.`;

  return (
    <Box>
      <Box component="svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={summary}
        sx={{ width: '100%', height: 'auto', display: 'block', maxHeight: 460,
          '@keyframes flow': { to: { strokeDashoffset: -32 } } }}>
        <defs>
          <radialGradient id="srv-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={palette.green} stopOpacity="0.16" />
            <stop offset="100%" stopColor={palette.green} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Relaciones lógicas monolito → pantalla (a través del servidor). */}
        {screenNodes.map((sc) => {
          const st = stationNodes.find((s) => s.code === sc.station);
          if (!st) return null;
          const viaY = st.cy < H / 2 ? 14 : H - 14;
          return (
            <path key={`logic-${sc.code}`} d={`M ${NODE.w + 30} ${st.cy + (st.cy < H / 2 ? -12 : 12)} C ${W / 2 - 120} ${viaY}, ${W / 2 + 120} ${viaY}, ${W - NODE.w - 30} ${sc.cy}`}
              fill="none" stroke={stationColors[st.code] || palette.textMuted} strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray="2 6"
              strokeLinecap="round" />
          );
        })}

        {/* Conexiones de red con el servidor. */}
        {stationNodes.map((s) => {
          const on = UP.includes(s.state);
          const recent = on && s.last_interaction_at && now - new Date(s.last_interaction_at).getTime() < ACTIVE_MS;
          return (
            <Link key={`l-${s.code}`} from={[NODE.w + 30, s.cy]} to={[SERVER.x, H / 2]} on={on} flowing={recent}
              color={stationColors[s.code]} unstable={s.state === 'UNSTABLE'} />
          );
        })}
        {screenNodes.map((sc) => {
          const on = UP.includes(sc.state);
          return <Link key={`ls-${sc.code}`} from={[SERVER.x + SERVER.w, H / 2]} to={[W - NODE.w - 30, sc.cy]} on={on} flowing={on}
            color={palette.green} unstable={sc.state === 'UNSTABLE'} />;
        })}

        {/* Servidor */}
        <circle cx={W / 2} cy={H / 2} r="130" fill="url(#srv-glow)" />
        <rect x={SERVER.x} y={SERVER.y} width={SERVER.w} height={SERVER.h} rx="14" fill={palette.surfaceRaised} stroke={palette.green} strokeOpacity="0.5" />
        <text x={W / 2} y={H / 2 - 8} textAnchor="middle" fill={palette.text} fontSize="16" fontWeight="600">Servidor Beyond</text>
        <text x={W / 2} y={H / 2 + 16} textAnchor="middle" fill={palette.textMuted} fontSize="12">API · base de datos</text>

        {stationNodes.map((s) => (
          <Node key={s.code} x={30} cy={s.cy} code={s.code} name={s.name} state={s.state} accent={stationColors[s.code]} />
        ))}
        {screenNodes.map((sc) => (
          <Node key={sc.code} x={W - NODE.w - 30} cy={sc.cy} code="TV" name={sc.name} state={sc.state} accent={palette.textSecondary} />
        ))}
      </Box>
      <Stack direction="row" spacing={2.5} useFlexGap sx={{ flexWrap: 'wrap', px: 0.5, pt: 1 }}>
        <Legend line={<line x1="0" y1="6" x2="28" y2="6" stroke={palette.green} strokeWidth="2" />}>
          Conexión de red con el servidor (en movimiento: actividad real reciente)
        </Legend>
        <Legend line={<line x1="0" y1="6" x2="28" y2="6" stroke={palette.textMuted} strokeWidth="2" strokeDasharray="2 5" strokeLinecap="round" />}>
          Relación lógica: la lectura del monolito llega a la pantalla a través del servidor
        </Legend>
        <Legend line={<line x1="0" y1="6" x2="28" y2="6" stroke={palette.borderStrong} strokeWidth="2" strokeDasharray="5 5" />}>
          Sin conexión
        </Legend>
      </Stack>
    </Box>
  );
}

function Link({ from, to, on, flowing, color, unstable }) {
  const [x1, y1] = from;
  const [x2, y2] = to;
  const mid = (x1 + x2) / 2;
  const d = `M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`;
  if (!on) return <path d={d} fill="none" stroke={palette.borderStrong} strokeWidth="1.5" strokeDasharray="5 5" />;
  return (
    <>
      <path d={d} fill="none" stroke={color} strokeOpacity={unstable ? 0.35 : 0.5} strokeWidth="2" />
      {flowing && (
        <path d={d} fill="none" stroke={color} strokeWidth="2.5" strokeDasharray="6 26" strokeLinecap="round"
          style={{ animation: `flow ${unstable ? 2.4 : 1.4}s linear infinite` }} />
      )}
    </>
  );
}

function Node({ x, cy, code, name, state, accent }) {
  const meta = CONNECTION[state] || CONNECTION.UNCONFIGURED;
  const on = UP.includes(state);
  const y = cy - NODE.h / 2;
  const label = name.length > 22 ? `${name.slice(0, 21)}…` : name;
  return (
    <g opacity={on ? 1 : 0.6}>
      <rect x={x} y={y} width={NODE.w} height={NODE.h} rx="12" fill={palette.surface}
        stroke={on ? palette.borderStrong : palette.border} strokeDasharray={on ? undefined : '4 4'} />
      <rect x={x} y={y + 12} width="3" height={NODE.h - 24} rx="1.5" fill={accent} />
      <text x={x + 18} y={y + 27} fill={accent} fontSize="15" fontWeight="700">{code}</text>
      <text x={x + 18 + code.length * 10 + 10} y={y + 27} fill={palette.text} fontSize="13">{label}</text>
      <circle cx={x + 22} cy={y + 47} r="4" fill={meta.color} />
      <text x={x + 32} y={y + 51} fill={palette.textSecondary} fontSize="12">{meta.label}</text>
    </g>
  );
}

function Legend({ line, children }) {
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
      <svg width="28" height="12" aria-hidden>{line}</svg>
      <Typography variant="caption" sx={{ color: palette.textMuted }}>{children}</Typography>
    </Stack>
  );
}
