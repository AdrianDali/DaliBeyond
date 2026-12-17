import { useEffect, useState } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import { AnimatePresence, LayoutGroup, motion as m } from 'motion/react';

import AnimatedNumber from '../../../components/motion/AnimatedNumber';
import { useValueChange } from '../../../hooks/useValueChange';
import { palette } from '../../../theme/tokens';
import { formatTime } from '../../../utils/format';

const DEFAULT_PROMPT = '¿Qué acción concreta llevarás a tu empresa después de Beyond 2027?';
const PAGE_SIZE = 6;
const ROTATE_MS = 12000;
const EASE = [0.2, 0, 0, 1];
/** Máximo de puntos en la trama de participación; arriba de esto cada punto representa a varias personas. */
const MAX_DOTS = 240;

/**
 * Muro colectivo (M04) como instalación editorial de gran formato. La composición se adapta a
 * cuántos compromisos hay:
 * - 0: invitación — la pregunta en grande y la participación del día, sin contenido de relleno.
 * - 1: el compromiso como protagonista.
 * - 2–4: editorial — el más reciente destacado y el resto en columna, todos legibles.
 * - 5 o más: destacado + rejilla de seis que rota cada 12 s.
 * Escala en vw/vh: se ve igual en 1080p y 4K. Solo muestra agregados anónimos y el autor tal como
 * lo eligió cada participante (lo calcula el servidor).
 */
export default function WallView({ state, items, freshIds }) {
  const { stats } = state;
  const prompt = state.prompt || DEFAULT_PROMPT;
  const count = items.length;
  const { delta, version } = useValueChange(count);
  // El primer compromiso del día (de 0 a 1 o más con la pantalla ya abierta) tiene entrada especial.
  const firstArrival = version > 0 && delta > 0 && count - delta === 0;

  const layout = count === 0 ? 'invite' : count === 1 ? 'hero' : count <= 4 ? 'editorial' : 'grid';

  return (
    <Box sx={{
      position: 'relative', height: '100%', display: 'grid', gridTemplateColumns: layout === 'invite' ? '1fr' : '27vw 1fr',
      background: `radial-gradient(70vw 70vh at 0% 0%, ${palette.goldGlow}, transparent 60%), ${palette.bg}`,
      '@media (orientation: portrait)': { gridTemplateColumns: '1fr', gridTemplateRows: layout === 'invite' ? '1fr' : 'auto 1fr' },
    }}>
      <WallAmbient />
      {layout !== 'invite' && <Aside prompt={prompt} stats={stats} />}

      <Box component="section" aria-label="Compromisos aprobados" sx={{ position: 'relative', p: '5vh 3vw', display: 'flex',
        flexDirection: 'column', gap: '3vh', minWidth: 0, minHeight: 0, overflow: 'hidden' }}>
        <AnimatePresence mode="wait">
          {layout === 'invite' && (
            <m.div key="invite" style={{ height: '100%' }} exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.6, ease: EASE } }}>
              <Invitation prompt={prompt} stats={stats} />
            </m.div>
          )}
          {layout !== 'invite' && (
            <m.div key="content" style={{ height: '100%', display: 'flex', flexDirection: 'column', gap: '3vh', minHeight: 0 }}
              initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.8, ease: EASE } }}>
              <LayoutGroup>
                <Spotlight item={items[0]} fresh={freshIds.has(items[0].id)} first={firstArrival} large={layout === 'hero'} />
                {layout === 'editorial' && <Column items={items.slice(1)} freshIds={freshIds} />}
                {layout === 'grid' && <RotatingGrid items={items.slice(1)} freshIds={freshIds} />}
              </LayoutGroup>
            </m.div>
          )}
        </AnimatePresence>
      </Box>
    </Box>
  );
}

function WallAmbient() {
  return (
    <Box aria-hidden sx={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
      <Box sx={{ position: 'absolute', width: '55vw', height: '55vw', right: '-18vw', bottom: '-25vw', borderRadius: '50%',
        background: 'radial-gradient(closest-side, rgba(232,197,131,0.08), transparent)',
        animation: 'wallDrift 80s ease-in-out infinite alternate',
        '@keyframes wallDrift': { to: { transform: 'translate(-8vw, -6vh) scale(1.12)' } } }} />
    </Box>
  );
}

function Brand() {
  return (
    <Stack direction="row" spacing="0.8vw" sx={{ alignItems: 'center' }}>
      <Box aria-hidden sx={{ width: 'max(32px, 2.4vw)', height: 'max(32px, 2.4vw)', borderRadius: '0.45vw', display: 'grid', placeItems: 'center',
        backgroundColor: palette.gold, color: palette.ink, fontWeight: 800, fontSize: 'max(12px, 0.9vw)', letterSpacing: '-0.04em' }}>
        B27
      </Box>
      <Typography noWrap sx={{ fontSize: 'max(12px, 0.85vw)', letterSpacing: '0.28em', textTransform: 'uppercase', color: palette.gold }}>
        Beyond 2027 · Rennueva
      </Typography>
    </Stack>
  );
}

function Aside({ prompt, stats }) {
  return (
    <Stack component="aside" sx={{ position: 'relative', justifyContent: 'space-between', gap: '3vh', p: '5vh 2.6vw',
      borderRight: `1px solid ${palette.border}`,
      '@media (orientation: portrait)': { borderRight: 0, borderBottom: `1px solid ${palette.border}`, p: '4vh 5vw' } }}>
      <Box>
        <Brand />
        <Typography component="h1" sx={{ fontSize: 'max(28px, 3.4vw)', fontWeight: 700, lineHeight: 1, mt: '4vh', letterSpacing: '-0.03em',
          '@media (orientation: portrait)': { fontSize: '6vw', mt: '2vh' } }}>
          Muro de compromisos
        </Typography>
        <Typography sx={{ fontSize: 'max(16px, 1.35vw)', color: palette.textSecondary, mt: '2.5vh', lineHeight: 1.4,
          '@media (orientation: portrait)': { fontSize: '2.8vw' } }}>
          {prompt}
        </Typography>
      </Box>
      <Stats stats={stats} />
      <JoinHint />
    </Stack>
  );
}

/**
 * Métricas colectivas del evento. Todas son agregados anónimos.
 * "—" significa que aún no hay datos para calcular (p. ej. ningún diagnóstico terminado), no cero.
 */
function Stats({ stats, inline = false }) {
  return (
    <Box>
      <Typography sx={{ fontSize: 'max(11px, 0.8vw)', letterSpacing: '0.24em', textTransform: 'uppercase', color: palette.textMuted, mb: '1.2vh' }}>
        Beyond 2027 hoy · todos los asistentes
      </Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: inline ? 'repeat(5, 1fr)' : '1fr 1fr', gap: '1.4vh 1vw',
        '@media (orientation: portrait)': { gridTemplateColumns: 'repeat(5, 1fr)' } }}>
        <Stat label="Compromisos" value={stats.feedback_approved} accent={palette.gold} />
        <Stat label="Asistentes" value={stats.checked_in} />
        <Stat label="Diagnósticos" value={stats.assessments_completed} wide={!inline} />
        <Stat label="Ambiental" value={stats.averages?.environmental} suffix="/100" note="índice promedio" />
        <Stat label="Corporativo" value={stats.averages?.corporate} suffix="/100" note="índice promedio" />
      </Box>
    </Box>
  );
}

function Stat({ label, value, accent = palette.text, suffix, note, wide = false }) {
  const missing = value === null || value === undefined;
  return (
    <Box sx={{ gridColumn: wide ? 'span 2' : 'auto', p: '1.6vh 1vw', borderRadius: '0.8vw', minWidth: 0,
      backgroundColor: 'rgba(19,23,24,0.85)', border: `1px solid ${palette.border}`,
      '@media (orientation: portrait)': { gridColumn: 'auto' } }}>
      <Typography noWrap sx={{ fontSize: 'max(10px, 0.72vw)', letterSpacing: '0.18em', textTransform: 'uppercase', color: palette.textSecondary }}>
        {label}
      </Typography>
      <Typography sx={{ fontSize: 'max(26px, 2.6vw)', fontWeight: 700, color: missing ? palette.textMuted : accent, lineHeight: 1.1, mt: '0.4vh',
        fontVariantNumeric: 'tabular-nums' }}>
        {missing ? '—' : <AnimatedNumber value={value} />}
        {suffix && !missing && (
          <Box component="span" sx={{ fontSize: 'max(12px, 1vw)', color: palette.textMuted, fontWeight: 400, ml: '0.3vw' }}>{suffix}</Box>
        )}
      </Typography>
      {(missing || note) && (
        <Typography noWrap sx={{ fontSize: 'max(10px, 0.7vw)', color: palette.textMuted, mt: '0.2vh' }}>
          {missing ? 'sin resultados aún' : note}
        </Typography>
      )}
    </Box>
  );
}

function JoinHint() {
  return (
    <Stack direction="row" spacing="0.9vw" sx={{ alignItems: 'center', p: '1.8vh 1.2vw', borderRadius: '0.8vw',
      border: `1px solid ${palette.border}`, backgroundColor: 'rgba(232,197,131,0.06)',
      '@media (orientation: portrait)': { display: 'none' } }}>
      <Box aria-hidden sx={{ px: '0.6vw', minWidth: 'max(40px, 3vw)', height: 'max(36px, 2.6vw)', flexShrink: 0, borderRadius: '0.5vw', display: 'grid', placeItems: 'center',
        backgroundColor: palette.orange, color: palette.ink, fontWeight: 800, fontSize: 'max(12px, 0.85vw)' }}>
        M04
      </Box>
      <Typography sx={{ fontSize: 'max(14px, 1.05vw)', color: palette.textSecondary, lineHeight: 1.35 }}>
        Acerca tu cubo al monolito <b style={{ color: palette.text }}>M04</b> para sumar tu compromiso
      </Typography>
    </Stack>
  );
}

// ─── 0 compromisos: invitación ──────────────────────────────────────────────────────────────

function Invitation({ prompt, stats }) {
  return (
    <Box sx={{ height: '100%', display: 'grid', gridTemplateRows: 'auto 1fr auto', gap: '4vh', p: '1vh 3vw' }}>
      <Brand />
      <Box sx={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: '5vw', alignItems: 'center',
        '@media (orientation: portrait)': { gridTemplateColumns: '1fr' } }}>
        <Box>
          <Typography sx={{ fontSize: 'max(14px, 1.15vw)', letterSpacing: '0.38em', textTransform: 'uppercase', color: palette.gold }}>
            Muro de compromisos
          </Typography>
          <Typography component="h1" sx={{ fontSize: '4.6vw', fontWeight: 700, lineHeight: 1.04, letterSpacing: '-0.035em', mt: '3vh',
            '@media (orientation: portrait)': { fontSize: '8vw' } }}>
            {prompt}
          </Typography>
          <Typography sx={{ fontSize: 'max(18px, 1.6vw)', color: palette.textSecondary, mt: '4vh', maxWidth: '44vw', lineHeight: 1.4,
            '@media (orientation: portrait)': { fontSize: '3.2vw', maxWidth: 'none' } }}>
            Acerca tu cubo al monolito <b style={{ color: palette.text }}>M04</b> y escribe tu compromiso. Los primeros aparecerán aquí.
          </Typography>
        </Box>
        <ParticipationField attendees={stats.checked_in} commitments={stats.feedback_approved} />
      </Box>
      <Stats stats={stats} inline />
    </Box>
  );
}

/**
 * Trama de puntos: cada punto es un asistente que ya llegó (dato real). Los que ya publicaron
 * compromiso se encienden. Si aún no llega nadie, se muestra vacía y lo dice.
 */
function ParticipationField({ attendees, commitments }) {
  const people = attendees || 0;
  const per = Math.max(1, Math.ceil(people / MAX_DOTS));
  const dots = Math.ceil(people / per);
  const lit = Math.min(dots, Math.ceil((commitments || 0) / per));
  return (
    <Box aria-label={people ? `${people} asistentes y ${commitments || 0} compromisos` : 'Aún no hay asistentes registrados'} role="img">
      {people === 0 ? (
        <Typography sx={{ fontSize: 'max(16px, 1.3vw)', color: palette.textMuted }}>La participación aparecerá cuando lleguen los asistentes.</Typography>
      ) : (
        <>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(max(10px, 1.1vw), 1fr))', gap: 'max(6px, 0.55vw)' }}>
            {Array.from({ length: dots }, (_, i) => (
              <Box key={i} sx={{ aspectRatio: '1', borderRadius: '30%',
                backgroundColor: i < lit ? palette.green : 'rgba(255,255,255,0.08)',
                animation: `dotIn 600ms ${Math.min(i * 6, 1200)}ms both`,
                '@keyframes dotIn': { from: { opacity: 0, transform: 'scale(0.4)' }, to: { opacity: 1, transform: 'none' } } }} />
            ))}
          </Box>
          <Typography sx={{ fontSize: 'max(13px, 1vw)', color: palette.textMuted, mt: '2vh' }}>
            {per === 1 ? 'Cada punto es un asistente' : `Cada punto representa ${per} asistentes`}
            {' · '}<Box component="span" sx={{ color: palette.green }}>en verde, quienes ya compartieron su compromiso</Box>
          </Typography>
        </>
      )}
    </Box>
  );
}

// ─── Con compromisos ────────────────────────────────────────────────────────────────────────

/** El compromiso más reciente. Cuando llega uno nuevo, el anterior sale y el nuevo entra. */
function Spotlight({ item, fresh, first, large }) {
  return (
    <Box sx={{ position: 'relative', flexShrink: 0, ...(large && { flex: 1, display: 'flex', alignItems: 'center' }) }}>
      <AnimatePresence mode="popLayout" initial={false}>
        <Box component={m.article} key={item.id} layout
          initial={first ? { opacity: 0, scale: 0.9, y: 40 } : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: first ? 1.2 : 0.8, ease: EASE } }}
          exit={{ opacity: 0, y: -16, transition: { duration: 0.5, ease: EASE } }}
          sx={{
            position: 'relative', width: '100%', p: large ? '6vh 4vw' : '4vh 2.6vw', borderRadius: '1.2vw',
            background: `linear-gradient(135deg, ${palette.surfaceSelected}, ${palette.surface})`,
            border: `1px solid rgba(232,197,131,${fresh ? 0.55 : 0.3})`, transition: 'border-color 2s',
            boxShadow: fresh ? '0 0 0 1px rgba(232,197,131,0.25), 0 2vh 6vh rgba(232,197,131,0.08)' : 'none',
          }}>
          {first && <FirstBurst />}
          <Typography sx={{ fontSize: 'max(12px, 0.95vw)', letterSpacing: '0.3em', textTransform: 'uppercase', color: palette.gold, mb: '2vh' }}>
            {first ? 'Primer compromiso del día' : fresh ? 'Nuevo compromiso' : 'Compromiso más reciente'}
          </Typography>
          <Typography component="blockquote" sx={{
            m: 0, fontSize: large ? 'clamp(2rem, 4vw, 9rem)' : 'clamp(1.6rem, 2.5vw, 5.4rem)', lineHeight: large ? 1.12 : 1.25,
            fontWeight: large ? 600 : 500, letterSpacing: '-0.015em', overflowWrap: 'anywhere',
            display: '-webkit-box', WebkitLineClamp: large ? 6 : 4, WebkitBoxOrient: 'vertical', overflow: 'hidden',
          }}>
            “{item.body}”
          </Typography>
          <Stack direction="row" spacing="1vw" sx={{ alignItems: 'baseline', mt: '3vh' }}>
            <Typography sx={{ fontSize: large ? 'max(18px, 1.7vw)' : 'max(16px, 1.3vw)', color: palette.gold, fontWeight: 600 }}>{item.author}</Typography>
            <Typography sx={{ fontSize: 'max(12px, 0.95vw)', color: palette.textMuted }}>{formatTime(item.approved_at)}</Typography>
          </Stack>
        </Box>
      </AnimatePresence>
    </Box>
  );
}

/** Ondas que celebran el primer compromiso. Se reproducen una sola vez. */
function FirstBurst() {
  return (
    <Box aria-hidden sx={{ position: 'absolute', inset: 0, borderRadius: 'inherit', overflow: 'hidden', pointerEvents: 'none' }}>
      {[0, 1, 2].map((i) => (
        <Box key={i} sx={{
          position: 'absolute', left: '10%', top: '50%', width: '20vw', height: '20vw', ml: '-10vw', mt: '-10vw', borderRadius: '50%',
          border: `2px solid ${palette.gold}`, opacity: 0,
          animation: `burst 2.4s ${0.3 + i * 0.35}s cubic-bezier(0,0,0.2,1) both`,
          '@keyframes burst': { '0%': { transform: 'scale(0.2)', opacity: 0.6 }, '100%': { transform: 'scale(3)', opacity: 0 } },
        }} />
      ))}
    </Box>
  );
}

/** 2–4 compromisos: el resto en columna, con texto grande. */
function Column({ items, freshIds }) {
  return (
    <Stack spacing="2vh" sx={{ flex: 1, minHeight: 0 }}>
      <AnimatePresence initial={false}>
        {items.map((item) => (
          <m.div key={item.id} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.7, ease: EASE }} style={{ minHeight: 0 }}>
            <WallCard item={item} fresh={freshIds.has(item.id)} row />
          </m.div>
        ))}
      </AnimatePresence>
    </Stack>
  );
}

/** 5 o más: páginas de seis que rotan solas. Sin interacción: la pantalla opera sola todo el día. */
function RotatingGrid({ items, freshIds }) {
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
      <AnimatePresence mode="wait" initial={false}>
        <Box component={m.div} key={current}
          initial="hidden" animate="show" exit={{ opacity: 0, transition: { duration: 0.4 } }}
          variants={{ show: { transition: { staggerChildren: 0.08 } } }}
          sx={{
            flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.2vw',
            gridTemplateRows: 'repeat(2, minmax(0, 1fr))',
            '@media (orientation: portrait)': { gridTemplateColumns: 'repeat(2, 1fr)', gridTemplateRows: 'repeat(3, minmax(0, 1fr))' },
          }}>
          {slice.map((item) => (
            <m.div key={item.id} style={{ minHeight: 0, display: 'flex' }}
              variants={{ hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } } }}>
              <WallCard item={item} fresh={freshIds.has(item.id)} />
            </m.div>
          ))}
        </Box>
      </AnimatePresence>
      {pages > 1 && (
        <Stack direction="row" spacing="0.5vw" sx={{ justifyContent: 'center' }} aria-hidden>
          {Array.from({ length: pages }).map((_, i) => (
            <Box key={i} sx={{ width: i === current ? '2vw' : '0.6vw', height: '0.6vh', minHeight: 4, borderRadius: 99,
              backgroundColor: i === current ? palette.gold : palette.track, transition: 'width 400ms, background-color 400ms' }} />
          ))}
        </Stack>
      )}
    </Box>
  );
}

function WallCard({ item, fresh, row = false }) {
  return (
    <Box component="article" sx={{
      width: '100%', p: row ? '2.4vh 2vw' : '2.6vh 1.4vw', borderRadius: '1vw', backgroundColor: 'rgba(19,23,24,0.9)',
      border: `1px solid ${fresh ? 'rgba(232,197,131,0.45)' : palette.border}`, transition: 'border-color 2s',
      display: 'flex', flexDirection: row ? 'row' : 'column', gap: row ? '2vw' : 0, alignItems: row ? 'baseline' : 'stretch',
      minHeight: 0, overflow: 'hidden',
    }}>
      <Typography component="blockquote" sx={{ m: 0, fontSize: row ? 'clamp(1.2rem, 1.7vw, 3.6rem)' : 'clamp(1rem, 1.3vw, 2.8rem)',
        lineHeight: 1.35, flex: 1, overflowWrap: 'anywhere',
        display: '-webkit-box', WebkitLineClamp: row ? 2 : 5, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
        “{item.body}”
      </Typography>
      <Stack direction={row ? 'column' : 'row'} spacing="0.6vw"
        sx={{ alignItems: row ? 'flex-end' : 'baseline', justifyContent: 'space-between', mt: row ? 0 : '1.6vh', flexShrink: 0, maxWidth: row ? '30%' : 'none' }}>
        <Typography noWrap sx={{ fontSize: 'max(13px, 0.95vw)', color: palette.gold, fontWeight: 500, maxWidth: '100%' }}>{item.author}</Typography>
        <Typography sx={{ fontSize: 'max(11px, 0.8vw)', color: palette.textMuted, flexShrink: 0 }}>
          {fresh ? 'Nuevo · ' : ''}{formatTime(item.approved_at)}
        </Typography>
      </Stack>
    </Box>
  );
}
