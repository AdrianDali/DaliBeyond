import { useEffect, useState } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import { AnimatePresence, motion as m, useReducedMotion } from 'motion/react';

import AnimatedNumber from '../../../components/motion/AnimatedNumber';
import { palette } from '../../../theme/tokens';

const MEDIA_URL = import.meta.env.VITE_MEDIA_URL || '/media/';
const EASE = [0.2, 0, 0, 1];

/**
 * Pantalla del Beyond Challenge (M03), pensada como instalación y no como dashboard.
 * El servidor decide qué escena corre y cuándo termina; aquí solo se pinta su estado real:
 * espera → escena (cuando alguien presiona el botón) → cierre → espera.
 * `clockOffset` corrige la diferencia entre el reloj de la TV y el del servidor.
 *
 * Todo es CSS/SVG con transform y opacity: corre todo el día en una TV sin GPU dedicada.
 * Con "reducir movimiento", el ambiente queda quieto y las transiciones son fundidos.
 */
export default function SceneView({ state, clockOffset }) {
  const { current } = state;
  const reduce = useReducedMotion();
  const phase = current ? `scene-${current.started_at}` : 'idle';

  return (
    <Box sx={{ position: 'relative', height: '100%', overflow: 'hidden', backgroundColor: palette.bg }}>
      <AnimatePresence initial={false}>
        <m.div key={phase} style={{ position: 'absolute', inset: 0 }}
          // Entrada de la escena: se abre desde el centro como una onda (clip-path). Salida: fundido.
          initial={current && !reduce ? { clipPath: 'circle(0% at 50% 55%)', opacity: 1 } : { opacity: 0 }}
          animate={{ clipPath: 'circle(150% at 50% 55%)', opacity: 1, transition: { duration: current ? 1.1 : 0.8, ease: EASE } }}
          exit={{ opacity: 0, transition: { duration: 0.6, ease: EASE } }}>
          {current
            ? <Playing current={current} clockOffset={clockOffset} />
            : <Idle played={state.played} />}
        </m.div>
      </AnimatePresence>
    </Box>
  );
}

// ─── Espera ─────────────────────────────────────────────────────────────────────────────────

const STEPS = [
  { n: '01', title: 'Acerca tu cubo', detail: 'al lector del monolito M03', icon: <NfcGlyph /> },
  { n: '02', title: 'Presiona el botón', detail: 'cuando el monolito te salude', icon: <ButtonGlyph /> },
  { n: '03', title: 'Vive la experiencia', detail: 'aquí, en esta pantalla', icon: <SparkGlyph /> },
];

function Idle({ played }) {
  return (
    <Box sx={{ position: 'absolute', inset: 0 }}>
      <Ambient />
      <Box sx={{
        position: 'relative', height: '100%', display: 'grid', alignItems: 'center',
        gridTemplateColumns: '1.15fr 0.85fr', gap: '4vw', p: '7vh 6vw',
        '@media (orientation: portrait)': { gridTemplateColumns: '1fr', gridTemplateRows: 'auto 1fr auto', textAlign: 'center' },
      }}>
        <Box sx={{ zIndex: 1 }}>
          <Typography sx={{ fontSize: 'max(14px, 1.05vw)', letterSpacing: '0.42em', textTransform: 'uppercase', color: palette.mint,
            '@media (orientation: portrait)': { fontSize: '2.2vw' } }}>
            Beyond 2027 · Rennueva
          </Typography>
          <Typography component="h1" sx={{
            fontSize: '8.4vw', fontWeight: 800, lineHeight: 0.88, letterSpacing: '-0.045em', mt: '3vh',
            background: `linear-gradient(180deg, ${palette.text} 30%, rgba(242,243,241,0.55))`, WebkitBackgroundClip: 'text',
            backgroundClip: 'text', color: 'transparent',
            '@media (orientation: portrait)': { fontSize: '15vw' },
          }}>
            Beyond<br />Challenge
          </Typography>
          <Typography sx={{ fontSize: 'max(18px, 1.7vw)', color: palette.textSecondary, mt: '3.5vh', maxWidth: '40vw', lineHeight: 1.35,
            '@media (orientation: portrait)': { fontSize: '3.4vw', maxWidth: 'none' } }}>
            Descubre la segunda vida de los materiales en 30 segundos.
          </Typography>

          <Stack component="ol" spacing="2.4vh" sx={{ listStyle: 'none', p: 0, m: 0, mt: '6vh',
            '@media (orientation: portrait)': { display: 'none' } }}>
            {STEPS.map((step, i) => <Step key={step.n} step={step} index={i} />)}
          </Stack>
          <Box sx={{ '@media (orientation: portrait)': { display: 'none' } }}>
            <PlayedToday played={played} />
          </Box>
        </Box>

        <CubeBeacon />

        <Stack sx={{ display: 'none', '@media (orientation: portrait)': { display: 'flex', alignItems: 'center', gap: '3vh' } }}>
          <Stack component="ol" spacing="2vh" sx={{ listStyle: 'none', p: 0, m: 0, textAlign: 'left' }}>
            {STEPS.map((step, i) => <Step key={step.n} step={step} index={i} />)}
          </Stack>
          <PlayedToday played={played} />
        </Stack>
      </Box>

    </Box>
  );
}

/** Retos jugados hoy (dato real del servidor). Si aún no hay, no se muestra nada. */
function PlayedToday({ played }) {
  if (!played) return null;
  return (
    <Stack direction="row" spacing="0.8vw" sx={{ alignItems: 'baseline', mt: '5vh', '@media (orientation: portrait)': { mt: 0, justifyContent: 'center' } }}>
      <Typography sx={{ fontSize: 'max(22px, 2.2vw)', fontWeight: 700, color: palette.text, fontVariantNumeric: 'tabular-nums',
        '@media (orientation: portrait)': { fontSize: '4.4vw' } }}>
        <AnimatedNumber value={played} countUp={false} />
      </Typography>
      <Typography sx={{ fontSize: 'max(14px, 1.1vw)', color: palette.textMuted, '@media (orientation: portrait)': { fontSize: '2.4vw' } }}>
        {played === 1 ? 'reto jugado hoy' : 'retos jugados hoy'}
      </Typography>
    </Stack>
  );
}

function Step({ step, index }) {
  return (
    <Stack component={m.li} direction="row" spacing="1.4vw" sx={{ alignItems: 'center' }}
      initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, delay: 0.3 + index * 0.15, ease: EASE }}>
      <Box aria-hidden sx={{
        width: 'max(52px, 4.4vw)', height: 'max(52px, 4.4vw)', borderRadius: '1.1vw', flexShrink: 0, display: 'grid', placeItems: 'center',
        border: `1px solid rgba(94,220,151,0.35)`, backgroundColor: 'rgba(94,220,151,0.07)', color: palette.mint,
        '& svg': { width: '55%', height: '55%' },
      }}>
        {step.icon}
      </Box>
      <Box sx={{ textAlign: 'left' }}>
        <Typography sx={{ fontSize: 'max(20px, 1.9vw)', fontWeight: 600, lineHeight: 1.15 }}>
          <Box component="span" sx={{ color: palette.mint, fontVariantNumeric: 'tabular-nums', mr: '0.8vw', fontWeight: 500 }}>{step.n}</Box>
          {step.title}
        </Typography>
        <Typography sx={{ fontSize: 'max(14px, 1.15vw)', color: palette.textMuted, mt: '0.4vh' }}>{step.detail}</Typography>
      </Box>
    </Stack>
  );
}

/**
 * Fondo ambiental: dos manchas de luz que se desplazan muy despacio (60 s por ciclo) y una
 * trama de puntos. Solo transform/opacity; se congela con "reducir movimiento".
 */
function Ambient() {
  return (
    <Box aria-hidden sx={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      <Box sx={{ position: 'absolute', width: '70vw', height: '70vw', left: '-15vw', top: '-30vw', borderRadius: '50%',
        background: 'radial-gradient(closest-side, rgba(94,220,151,0.14), transparent)',
        animation: 'driftA 60s ease-in-out infinite alternate',
        '@keyframes driftA': { to: { transform: 'translate(12vw, 10vh) scale(1.1)' } } }} />
      <Box sx={{ position: 'absolute', width: '60vw', height: '60vw', right: '-20vw', bottom: '-30vw', borderRadius: '50%',
        background: 'radial-gradient(closest-side, rgba(111,183,255,0.10), transparent)',
        animation: 'driftB 75s ease-in-out infinite alternate',
        '@keyframes driftB': { to: { transform: 'translate(-10vw, -8vh) scale(1.15)' } } }} />
      <Box sx={{ position: 'absolute', inset: 0, opacity: 0.35,
        backgroundImage: 'radial-gradient(rgba(255,255,255,0.07) 1px, transparent 1px)', backgroundSize: '2.4vw 2.4vw',
        maskImage: 'radial-gradient(ellipse at 70% 50%, black 10%, transparent 70%)' }} />
      <Particles />
    </Box>
  );
}

/** Pocas partículas (14) que suben lento: materiales en circulación. */
function Particles() {
  const items = Array.from({ length: 14 }, (_, i) => ({
    left: `${(i * 37) % 100}%`, size: 0.25 + ((i * 7) % 5) * 0.08, delay: -(i * 3.7), duration: 26 + ((i * 11) % 14),
    color: [palette.mint, palette.blue, palette.yellow][i % 3],
  }));
  return items.map((p) => (
    <Box key={p.left + p.delay} sx={{
      position: 'absolute', bottom: '-2vh', left: p.left, width: `${p.size}vw`, height: `${p.size}vw`, borderRadius: '30%',
      backgroundColor: p.color, opacity: 0.35,
      animation: `rise ${p.duration}s linear ${p.delay}s infinite`,
      '@keyframes rise': { from: { transform: 'translateY(0) rotate(0deg)' }, to: { transform: 'translateY(-110vh) rotate(220deg)' } },
    }} />
  ));
}

/**
 * El cubo NFC con ondas que salen de él: dice "acércame" sin texto. Las ondas son un ciclo
 * lento (3.6 s) y suave; no parpadean.
 */
function CubeBeacon() {
  return (
    <Box aria-hidden sx={{ position: 'relative', aspectRatio: '1', width: '100%', maxWidth: '34vw', justifySelf: 'center', display: 'grid', placeItems: 'center',
      '@media (orientation: portrait)': { maxWidth: '62vw' } }}>
      {[0, 1, 2, 3].map((i) => (
        <Box key={i} sx={{
          position: 'absolute', inset: '22%', borderRadius: '50%', border: `1.5px solid ${palette.mint}`, opacity: 0,
          animation: `wave 3.6s ${i * 0.9}s cubic-bezier(0,0,0.2,1) infinite`,
          '@keyframes wave': { '0%': { transform: 'scale(0.55)', opacity: 0.55 }, '100%': { transform: 'scale(1.55)', opacity: 0 } },
        }} />
      ))}
      <Box sx={{ position: 'absolute', inset: '30%', borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(94,220,151,0.22), transparent)' }} />
      <Box component="svg" viewBox="0 0 200 200" sx={{ width: '46%', position: 'relative',
        animation: 'float 6s ease-in-out infinite alternate', '@keyframes float': { to: { transform: 'translateY(-3%)' } },
        filter: 'drop-shadow(0 2vw 3vw rgba(0,0,0,.5))' }}>
        {/* Cubo isométrico: tres caras con el tono de la marca. */}
        <polygon points="100,18 172,58 100,98 28,58" fill="#1E3A2C" stroke={palette.mint} strokeWidth="2" strokeLinejoin="round" />
        <polygon points="28,58 100,98 100,182 28,142" fill="#142219" stroke={palette.mint} strokeWidth="2" strokeLinejoin="round" />
        <polygon points="172,58 100,98 100,182 172,142" fill="#0F1A14" stroke={palette.mint} strokeWidth="2" strokeLinejoin="round" />
        <text x="100" y="64" textAnchor="middle" fill={palette.mint} fontSize="20" fontWeight="800" fontFamily="Roboto, sans-serif"
          transform="matrix(1 0.0 0 1 0 0)">B27</text>
        <g stroke={palette.mint} strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.9">
          <path d="M 120 120 q 10 10 0 20" />
          <path d="M 130 112 q 18 18 0 36" />
        </g>
      </Box>
    </Box>
  );
}

// ─── Escena en curso ────────────────────────────────────────────────────────────────────────

function Playing({ current, clockOffset }) {
  const { scene, player } = current;
  const config = scene.config || {};
  const start = new Date(current.started_at).getTime();
  const end = new Date(current.ends_at).getTime();
  const [now, setNow] = useState(() => Date.now() + clockOffset);
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now() + clockOffset), 250);
    return () => window.clearInterval(id);
  }, [clockOffset]);

  const remaining = Math.max(0, Math.ceil((end - now) / 1000));
  const progress = Math.min(1, Math.max(0, (now - start) / (end - start || 1)));
  const showVideo = config.video && !videoFailed;
  const finished = remaining === 0;

  return (
    <Box sx={{ position: 'absolute', inset: 0 }}>
      <AnimatePresence mode="wait">
        {finished ? (
          // La escena terminó en la TV pero el servidor aún no la cierra (máx. un ciclo de polling).
          <m.div key="outro" style={{ position: 'absolute', inset: 0 }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5, ease: EASE }}>
            <Outro player={player} />
          </m.div>
        ) : (
          <m.div key="scene" style={{ position: 'absolute', inset: 0 }} exit={{ opacity: 0, scale: 1.02, transition: { duration: 0.4 } }}>
            {showVideo && (
              <Box component="video" src={`${MEDIA_URL}${config.video}`} autoPlay muted playsInline loop
                onError={() => setVideoFailed(true)}
                sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.55 }} />
            )}
            <Box sx={{ position: 'absolute', inset: 0,
              background: showVideo
                ? 'linear-gradient(90deg, rgba(11,13,13,.95) 0%, rgba(11,13,13,.6) 55%, rgba(11,13,13,.2) 100%)'
                : `radial-gradient(70vw 70vh at 80% 40%, ${palette.mintSoft}, transparent 70%), ${palette.bg}` }} />
            {!showVideo && <Materials />}

            <Stack sx={{ justifyContent: 'space-between', position: 'relative', height: '100%', p: '6vh 6vw' }}>
              <Stack direction="row" sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}>
                <Typography sx={{ fontSize: 'max(13px, 1vw)', letterSpacing: '0.42em', textTransform: 'uppercase', color: palette.mint }}>
                  Beyond Challenge
                </Typography>
                <Countdown remaining={remaining} progress={progress} />
              </Stack>

              {/* Narrativa progresiva: escena → titular → dato, con medio segundo entre cada uno. */}
              <Box component={m.div} initial="hidden" animate="show" sx={{ maxWidth: '64vw', '@media (orientation: portrait)': { maxWidth: 'none' } }}
                variants={{ show: { transition: { staggerChildren: 0.5, delayChildren: 0.5 } } }}>
                <m.div variants={reveal}>
                  <Typography sx={{ fontSize: 'max(16px, 1.3vw)', letterSpacing: '0.3em', textTransform: 'uppercase', color: palette.mint }}>
                    {scene.name}
                  </Typography>
                </m.div>
                <m.div variants={reveal}>
                  <Typography sx={{ fontSize: '5.6vw', fontWeight: 800, lineHeight: 1, mt: '2.4vh', letterSpacing: '-0.035em',
                    '@media (orientation: portrait)': { fontSize: '10vw' } }}>
                    {config.headline || scene.name}
                  </Typography>
                </m.div>
                {config.fact && (
                  <m.div variants={reveal}>
                    <Typography sx={{ fontSize: 'max(20px, 2vw)', color: palette.text, opacity: 0.82, mt: '4vh', maxWidth: '52vw', lineHeight: 1.35,
                      '@media (orientation: portrait)': { fontSize: '4vw', maxWidth: 'none' } }}>
                      {config.fact}
                    </Typography>
                  </m.div>
                )}
              </Box>

              <Stack direction="row" sx={{ alignItems: 'flex-end', justifyContent: 'space-between' }}>
                {player ? (
                  <Typography sx={{ fontSize: 'max(18px, 1.5vw)', color: palette.textSecondary }}>
                    Juega <b style={{ color: palette.text }}>{player.first_name}</b>
                    {player.company ? ` · ${player.company}` : ''}
                  </Typography>
                ) : <span />}
                <Typography sx={{ fontSize: 'max(13px, 1.05vw)', color: palette.textMuted }}>Rennueva · segunda vida de los materiales</Typography>
              </Stack>
            </Stack>
            <Box sx={{ position: 'absolute', left: 0, bottom: 0, height: '0.8vh', width: '100%', transformOrigin: 'left',
              transform: `scaleX(${progress})`, backgroundColor: palette.mint, transition: 'transform 250ms linear' }} />
          </m.div>
        )}
      </AnimatePresence>
    </Box>
  );
}

const reveal = {
  hidden: { opacity: 0, y: 28 },
  show: { opacity: 1, y: 0, transition: { duration: 0.9, ease: EASE } },
};

function Countdown({ remaining, progress }) {
  const r = 45;
  const circumference = 2 * Math.PI * r;
  return (
    <Box sx={{ position: 'relative', width: 'max(96px, 8vw)', height: 'max(96px, 8vw)' }} role="timer" aria-label={`${remaining} segundos`}>
      <Box component="svg" viewBox="0 0 100 100" sx={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
        <circle cx="50" cy="50" r={r} fill="none" stroke={palette.track} strokeWidth="4" />
        <circle cx="50" cy="50" r={r} fill="none" stroke={remaining <= 5 ? palette.yellow : palette.mint} strokeWidth="4" strokeLinecap="round"
          strokeDasharray={circumference} strokeDashoffset={circumference * progress} style={{ transition: 'stroke-dashoffset 250ms linear, stroke 300ms' }} />
      </Box>
      <Typography sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: 'max(30px, 2.8vw)',
        fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
        {remaining}
      </Typography>
    </Box>
  );
}

/** Fondo cuando la escena no tiene video: formas que flotan como materiales reciclados. */
function Materials() {
  const shapes = [
    { left: '66%', top: '16%', size: 16, color: palette.mint, delay: 0 },
    { left: '82%', top: '52%', size: 10, color: palette.yellow, delay: 1.2 },
    { left: '60%', top: '62%', size: 7, color: palette.blue, delay: 2.1 },
    { left: '88%', top: '20%', size: 5, color: palette.orange, delay: 0.6 },
  ];
  return (
    <Box aria-hidden sx={{ position: 'absolute', inset: 0 }}>
      {shapes.map((s) => (
        <Box key={s.left + s.top} sx={{
          position: 'absolute', left: s.left, top: s.top, width: `${s.size}vw`, height: `${s.size}vw`,
          borderRadius: '30%', border: `2px solid ${s.color}`, opacity: 0.45,
          animation: `float 7s ${s.delay}s ease-in-out infinite alternate`,
          '@keyframes float': { from: { transform: 'translateY(0) rotate(0deg)' }, to: { transform: 'translateY(-4vh) rotate(25deg)' } },
        }} />
      ))}
    </Box>
  );
}

/** Cierre: confirma la participación y anticipa el regreso a la espera (lo decide el servidor). */
function Outro({ player }) {
  return (
    <Stack sx={{ alignItems: 'center', justifyContent: 'center', height: '100%', textAlign: 'center', px: '6vw',
      background: `radial-gradient(50vw 50vh at 50% 50%, ${palette.mintSoft}, transparent 70%), ${palette.bg}` }}>
      <Box aria-hidden sx={{ position: 'relative', width: 'max(84px, 7vw)', height: 'max(84px, 7vw)', mb: '4vh' }}>
        <Box component="svg" viewBox="0 0 100 100" sx={{ width: '100%', height: '100%' }}>
          <m.circle cx="50" cy="50" r="44" fill="none" stroke={palette.mint} strokeWidth="4"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.7, ease: EASE }} />
          <m.path d="M 31 52 L 45 65 L 70 38" fill="none" stroke={palette.mint} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45, delay: 0.55, ease: EASE }} />
        </Box>
      </Box>
      <Typography sx={{ fontSize: 'max(14px, 1.2vw)', letterSpacing: '0.42em', textTransform: 'uppercase', color: palette.mint }}>
        Reto completado
      </Typography>
      <Typography sx={{ fontSize: '6vw', fontWeight: 800, lineHeight: 1.02, mt: '2vh', letterSpacing: '-0.035em',
        '@media (orientation: portrait)': { fontSize: '10vw' } }}>
        ¡Gracias por jugar{player?.first_name ? `, ${player.first_name}` : ''}!
      </Typography>
      <Typography sx={{ fontSize: 'max(18px, 1.8vw)', color: palette.textSecondary, mt: '3vh' }}>
        Cada material que regresa al ciclo cuenta.
      </Typography>
      <Typography sx={{ fontSize: 'max(14px, 1.1vw)', color: palette.textMuted, mt: '6vh' }}>
        En un momento, el siguiente reto
      </Typography>
    </Stack>
  );
}

// ─── Iconos de las instrucciones (SVG propios, legibles a distancia) ─────────────────────────

function NfcGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3 20 7.5 12 12 4 7.5Z" /><path d="M4 7.5V16.5L12 21V12" /><path d="M20 7.5V11" />
      <path d="M16.5 15.5q1.5 1.5 0 3" /><path d="M19 13.5q3 3.5 0 7" />
    </svg>
  );
}

function ButtonGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4" fill="currentColor" fillOpacity="0.35" />
    </svg>
  );
}

function SparkGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
      <path d="M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9Z" />
      <path d="M19 16l.7 1.8 1.8.7-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7Z" />
    </svg>
  );
}
