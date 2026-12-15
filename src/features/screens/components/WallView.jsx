import { useEffect, useState } from 'react';
import { Box, Stack, Typography } from '@mui/material';

import { palette } from '../../../theme/tokens';
import { formatNumber, formatTime } from '../../../utils/format';

const DEFAULT_PROMPT = '¿Qué acción concreta llevarás a tu empresa después de Beyond 2027?';
const PAGE_SIZE = 6;
const ROTATE_MS = 12000;

/**
 * Muro colectivo (M04) para gran formato. Editorial: el compromiso más reciente en grande y el resto
 * en páginas de seis que rotan cada 12 s, para que todos se lean sin que la pantalla se sature.
 * Todo escala en vw/vh: se ve igual en 1080p y 4K. Solo muestra agregados anónimos.
 */
export default function WallView({ state, items, freshIds }) {
  const { stats } = state;
  const [spotlight, ...rest] = items;

  return (
    <Box sx={{
      display: 'grid', gridTemplateColumns: '27vw 1fr', height: '100%',
      background: `radial-gradient(70vw 70vh at 0% 0%, ${palette.mintSoft}, transparent 60%), ${palette.bg}`,
    }}>
      <Stack component="aside" sx={{ justifyContent: 'space-between', p: '5vh 2.6vw', borderRight: `1px solid ${palette.border}` }}>
        <Box>
          <Brand />
          <Typography component="h1" sx={{ fontSize: '3.4vw', fontWeight: 600, lineHeight: 1, mt: '4vh', letterSpacing: '-0.02em' }}>
            Muro de compromisos
          </Typography>
          <Typography sx={{ fontSize: '1.35vw', color: palette.textSecondary, mt: '2.5vh', lineHeight: 1.4 }}>
            {state.prompt || DEFAULT_PROMPT}
          </Typography>
        </Box>

        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.4vh 1vw' }}>
          <Stat label="Compromisos" value={stats.feedback_approved} accent={palette.mint} />
          <Stat label="Asistentes" value={stats.checked_in} />
          <Stat label="Diagnósticos" value={stats.assessments_completed} wide />
          <Stat label="Índice ambiental" value={stats.averages?.environmental} suffix="/100" />
          <Stat label="Índice corporativo" value={stats.averages?.corporate} suffix="/100" />
        </Box>

        <Stack direction="row" spacing="0.9vw" sx={{ alignItems: 'center', p: '1.8vh 1.2vw', borderRadius: '0.8vw',
          border: `1px solid ${palette.border}`, backgroundColor: 'rgba(94,220,151,0.06)' }}>
          <Box aria-hidden sx={{ width: '2.6vw', height: '2.6vw', borderRadius: '0.5vw', display: 'grid', placeItems: 'center',
            backgroundColor: palette.orange, color: palette.ink, fontWeight: 800, fontSize: '0.95vw' }}>
            M04
          </Box>
          <Typography sx={{ fontSize: '1.05vw', color: palette.textSecondary, lineHeight: 1.35 }}>
            Acerca tu cubo al monolito <b style={{ color: palette.text }}>M04</b> para sumar tu compromiso
          </Typography>
        </Stack>
      </Stack>

      <Box component="section" aria-label="Compromisos aprobados" sx={{ p: '5vh 3vw', display: 'flex', flexDirection: 'column',
        gap: '3vh', minWidth: 0, overflow: 'hidden' }}>
        {!spotlight ? (
          <Stack sx={{ flex: 1, alignItems: 'flex-start', justifyContent: 'center' }}>
            <Typography sx={{ fontSize: '1.2vw', letterSpacing: '0.3em', textTransform: 'uppercase', color: palette.mint }}>
              Muy pronto
            </Typography>
            <Typography sx={{ fontSize: '3.2vw', fontWeight: 600, mt: '2vh', maxWidth: '50vw', lineHeight: 1.15 }}>
              Los primeros compromisos aparecerán aquí
            </Typography>
          </Stack>
        ) : (
          <>
            <Spotlight key={spotlight.id} item={spotlight} fresh={freshIds.has(spotlight.id)} />
            {rest.length > 0 && <RotatingGrid items={rest} />}
          </>
        )}
      </Box>
    </Box>
  );
}

function Brand() {
  return (
    <Stack direction="row" spacing="0.8vw" sx={{ alignItems: 'center' }}>
      <Box aria-hidden sx={{ width: '2.4vw', height: '2.4vw', borderRadius: '0.45vw', display: 'grid', placeItems: 'center',
        backgroundColor: palette.mint, color: palette.ink, fontWeight: 800, fontSize: '0.9vw', letterSpacing: '-0.04em' }}>
        B27
      </Box>
      <Typography sx={{ fontSize: '0.95vw', letterSpacing: '0.38em', textTransform: 'uppercase', color: palette.mint }}>
        Beyond 2027 · Rennueva
      </Typography>
    </Stack>
  );
}

function Stat({ label, value, accent = palette.text, suffix, wide = false }) {
  const empty = value === null || value === undefined;
  return (
    <Box sx={{ gridColumn: wide ? 'span 2' : 'auto', p: '1.6vh 1vw', borderRadius: '0.8vw',
      backgroundColor: palette.surface, border: `1px solid ${palette.border}` }}>
      <Typography sx={{ fontSize: '0.75vw', letterSpacing: '0.2em', textTransform: 'uppercase', color: palette.textSecondary }}>
        {label}
      </Typography>
      <Typography sx={{ fontSize: '2.6vw', fontWeight: 600, color: accent, lineHeight: 1.1, mt: '0.4vh',
        fontVariantNumeric: 'tabular-nums' }}>
        {empty ? '—' : formatNumber(value)}
        {suffix && !empty && (
          <Box component="span" sx={{ fontSize: '1vw', color: palette.textMuted, fontWeight: 400, ml: '0.3vw' }}>{suffix}</Box>
        )}
      </Typography>
    </Box>
  );
}

/** El compromiso más reciente, en grande. Entra con una animación suave cuando es nuevo. */
function Spotlight({ item, fresh }) {
  return (
    <Box component="article" sx={{
      position: 'relative', p: '4vh 2.6vw', borderRadius: '1.2vw', flexShrink: 0,
      background: `linear-gradient(135deg, ${palette.surfaceSelected}, ${palette.surface})`,
      border: `1px solid rgba(94,220,151,0.35)`,
      animation: fresh ? 'spotIn 700ms cubic-bezier(.2,0,0,1)' : 'none',
      '@keyframes spotIn': { from: { opacity: 0, transform: 'translateY(2vh)' }, to: { opacity: 1, transform: 'none' } },
    }}>
      <Typography sx={{ fontSize: '0.9vw', letterSpacing: '0.3em', textTransform: 'uppercase', color: palette.mint, mb: '2vh' }}>
        {fresh ? 'Nuevo compromiso' : 'Compromiso más reciente'}
      </Typography>
      <Typography component="blockquote" sx={{ m: 0, fontSize: 'clamp(1.6rem, 2.5vw, 5.4rem)', lineHeight: 1.25, fontWeight: 500,
        letterSpacing: '-0.01em', display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
        “{item.body}”
      </Typography>
      <Stack direction="row" spacing="1vw" sx={{ alignItems: 'baseline', mt: '3vh' }}>
        <Typography sx={{ fontSize: '1.3vw', color: palette.mint, fontWeight: 600 }}>{item.author}</Typography>
        <Typography sx={{ fontSize: '0.95vw', color: palette.textMuted }}>{formatTime(item.approved_at)}</Typography>
      </Stack>
    </Box>
  );
}

/** Páginas de seis compromisos que rotan solas. Sin interacción: la pantalla opera sola todo el día. */
function RotatingGrid({ items }) {
  const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const [page, setPage] = useState(0);

  useEffect(() => {
    if (pages < 2) return undefined;
    const id = window.setInterval(() => setPage((p) => (p + 1) % pages), ROTATE_MS);
    return () => window.clearInterval(id);
  }, [pages]);

  const current = Math.min(page, pages - 1);
  const slice = items.slice(current * PAGE_SIZE, current * PAGE_SIZE + PAGE_SIZE);

  return (
    <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: '2vh' }}>
      <Box key={current} sx={{
        flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gridAutoRows: 'minmax(0, 1fr)',
        gap: '1.2vw', gridTemplateRows: 'repeat(2, minmax(0, 1fr))',
        animation: 'pageIn 600ms ease-out', '@keyframes pageIn': { from: { opacity: 0 }, to: { opacity: 1 } },
      }}>
        {slice.map((item) => <WallCard key={item.id} item={item} />)}
      </Box>
      {pages > 1 && (
        <Stack direction="row" spacing="0.5vw" sx={{ justifyContent: 'center' }} aria-hidden>
          {Array.from({ length: pages }).map((_, i) => (
            <Box key={i} sx={{ width: i === current ? '2vw' : '0.6vw', height: '0.6vh', minHeight: 4, borderRadius: 99,
              backgroundColor: i === current ? palette.mint : palette.track, transition: 'width 250ms, background-color 250ms' }} />
          ))}
        </Stack>
      )}
    </Box>
  );
}

function WallCard({ item }) {
  return (
    <Box component="article" sx={{
      p: '2.6vh 1.4vw', borderRadius: '1vw', backgroundColor: palette.surface, border: `1px solid ${palette.border}`,
      display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden',
    }}>
      <Typography component="blockquote" sx={{ m: 0, fontSize: 'clamp(1rem, 1.3vw, 2.8rem)', lineHeight: 1.4, flex: 1,
        display: '-webkit-box', WebkitLineClamp: 5, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
        “{item.body}”
      </Typography>
      <Stack direction="row" spacing="0.6vw" sx={{ alignItems: 'baseline', justifyContent: 'space-between', mt: '1.6vh' }}>
        <Typography noWrap sx={{ fontSize: '0.95vw', color: palette.mint, fontWeight: 500 }}>{item.author}</Typography>
        <Typography sx={{ fontSize: '0.8vw', color: palette.textMuted, flexShrink: 0 }}>{formatTime(item.approved_at)}</Typography>
      </Stack>
    </Box>
  );
}
