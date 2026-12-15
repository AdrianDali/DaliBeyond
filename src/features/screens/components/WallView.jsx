import { Box, Stack, Typography } from '@mui/material';

import { BrandLine, Overline, StatusDot } from '../../../components/ui';
import { palette } from '../../../theme/tokens';
import { formatNumber, formatTime } from '../../../utils/format';

const DEFAULT_PROMPT = '¿Qué acción concreta llevarás a tu empresa después de Beyond 2027?';

/**
 * Muro colectivo (M04): compromisos aprobados y agregados anónimos del evento.
 * Pensado para 16:9; las medidas usan vw/vh para escalar en cualquier TV o proyector.
 */
export default function WallView({ state, items, freshIds }) {
  const { stats } = state;
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: '30vw 1fr', height: '100%',
      background: `radial-gradient(80vw 60vh at 0% 0%, ${palette.mintSoft}, transparent 60%), ${palette.bg}` }}>
      <Stack sx={{ justifyContent: 'space-between', p: '4vh 3vw', borderRight: `1px solid ${palette.border}` }}>
        <Box>
          <BrandLine sx={{ fontSize: '1.1vw' }} />
          <Typography sx={{ fontSize: '3.6vw', lineHeight: 1.05, mt: '3vh', textTransform: 'uppercase' }}>
            Muro de compromisos
          </Typography>
          <Typography sx={{ fontSize: '1.45vw', color: palette.textSecondary, mt: '2.5vh', lineHeight: 1.4 }}>
            {state.prompt || DEFAULT_PROMPT}
          </Typography>
        </Box>

        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.6vh 1.2vw' }}>
          <Stat label="Asistentes" value={stats.checked_in} />
          <Stat label="Diagnósticos" value={stats.assessments_completed} />
          <Stat label="Compromisos" value={stats.feedback_approved} accent={palette.mint} />
          <Stat label="Índice ambiental" value={stats.averages?.environmental} accent={palette.yellow} suffix="/100" />
          <Stat label="Índice corporativo" value={stats.averages?.corporate} accent={palette.yellow} suffix="/100" wide />
        </Box>

        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <StatusDot color={palette.mint} size={12} pulse />
          <Typography sx={{ fontSize: '1.1vw', color: palette.textSecondary }}>
            Acerca tu cubo al monolito <b style={{ color: palette.text }}>M04</b> para sumar tu compromiso
          </Typography>
        </Stack>
      </Stack>

      <Box sx={{ p: '4vh 2.5vw', overflow: 'hidden', position: 'relative' }}>
        {items.length === 0 ? (
          <Stack sx={{ alignItems: 'center', justifyContent: 'center', height: '100%', textAlign: 'center' }}>
            <Typography sx={{ fontSize: '2.4vw', color: palette.textSecondary }}>
              Los primeros compromisos aparecerán aquí
            </Typography>
          </Stack>
        ) : (
          <Box sx={{ columnCount: 3, columnGap: '1.4vw' }}>
            {items.map((item, index) => (
              <WallCard key={item.id} item={item} fresh={freshIds.has(item.id)} featured={index === 0} />
            ))}
          </Box>
        )}
        <Box sx={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18vh', pointerEvents: 'none',
          background: `linear-gradient(transparent, ${palette.bg})` }} />
      </Box>
    </Box>
  );
}

function Stat({ label, value, accent = palette.text, suffix, wide = false }) {
  return (
    <Box sx={{ gridColumn: wide ? 'span 2' : 'auto', p: '1.6vh 1.2vw', borderRadius: '1vw',
      backgroundColor: palette.surface, border: `1px solid ${palette.border}` }}>
      <Overline sx={{ fontSize: '0.75vw' }}>{label}</Overline>
      <Typography sx={{ fontSize: '3vw', fontWeight: 700, color: accent, lineHeight: 1.1 }}>
        {value === null || value === undefined ? '—' : formatNumber(value)}
        {suffix && value !== null && value !== undefined && (
          <Box component="span" sx={{ fontSize: '1.2vw', color: palette.textMuted, fontWeight: 400, ml: '0.3vw' }}>
            {suffix}
          </Box>
        )}
      </Typography>
    </Box>
  );
}

function WallCard({ item, fresh, featured }) {
  return (
    <Box sx={{
      breakInside: 'avoid', mb: '1.4vw', p: '2.2vh 1.4vw', borderRadius: '1.2vw',
      backgroundColor: featured ? palette.surfaceSelected : palette.surface,
      border: `1px solid ${featured ? palette.mint : palette.border}`,
      animation: fresh ? 'wallIn 900ms cubic-bezier(.2,.8,.2,1)' : 'none',
      '@keyframes wallIn': {
        from: { opacity: 0, transform: 'translateY(-16px) scale(.97)' },
        to: { opacity: 1, transform: 'none' },
      },
    }}>
      <Typography sx={{ fontSize: featured ? '1.7vw' : '1.3vw', lineHeight: 1.35 }}>“{item.body}”</Typography>
      <Stack direction="row" sx={{ alignItems: 'baseline', justifyContent: 'space-between', mt: '1.4vh' }} spacing={1}>
        <Typography sx={{ fontSize: '0.95vw', color: palette.mint, fontWeight: 500 }}>{item.author}</Typography>
        <Typography sx={{ fontSize: '0.8vw', color: palette.textMuted }}>{formatTime(item.approved_at)}</Typography>
      </Stack>
    </Box>
  );
}
