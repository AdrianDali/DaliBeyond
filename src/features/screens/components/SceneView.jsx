import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import { AnimatePresence, motion as m, useReducedMotion } from 'motion/react';

import AnimatedNumber from '../../../components/motion/AnimatedNumber';
import { fonts, hexAlpha, palette } from '../../../theme/tokens';
import { CUBE_DEFAULTS, PRESETS, sceneMaterial, START_SEQUENCE_MS } from '../challenge3d/config';
import { hasWebGL, initialQuality } from '../challenge3d/quality';
import { activeStep, deriveChallengeState } from '../challenge3d/stateMachine';

const MEDIA_URL = import.meta.env.VITE_MEDIA_URL || '/media/';
const EASE = [0.2, 0, 0, 1];

// El lienzo 3D (Three.js) se descarga solo en esta pantalla; mientras carga se ve el ambiente.
const ChallengeCanvas = lazy(() => import('../challenge3d/ChallengeCanvas'));
// Laboratorio visual: solo existe en desarrollo. En el build de producción esta rama se elimina.
const LabPanel = import.meta.env.DEV ? lazy(() => import('../challenge3d/LabPanel')) : null;
const LAB = Boolean(LabPanel) && new URLSearchParams(window.location.search).has('lab');
// Tono alternativo del brillo por URL (?tono=verde | ?tono=menta; sin parámetro, el dorado
// institucional). Funciona también en producción, para comparar en la pantalla real.
const TONES = { verde: 'Institucional verde', menta: 'Menta (anterior)' };
const TONE = TONES[new URLSearchParams(window.location.search).get('tono')];
const BASE_CONFIG = TONE ? { ...CUBE_DEFAULTS, ...PRESETS[TONE] } : CUBE_DEFAULTS;
// Los acentos de la pantalla (textos, pasos, halos) siguen el mismo tono que el brillo del cubo.
const ACCENT = TONE ? PRESETS[TONE].accentColor : palette.gold;
const accentA = (alpha) => hexAlpha(ACCENT, alpha);
// Resplandores de fondo. Un tono claro muy transparente sobre fondo oscuro se lee turbio (el dorado
// se vuelve café): salvo con el menta anterior, van a la mitad de opacidad.
const glowA = (alpha) => hexAlpha(ACCENT, TONE === TONES.menta ? alpha : alpha * 0.5);

/**
 * Pantalla del Beyond Challenge (M03), pensada como instalación y no como página.
 *
 * El servidor decide qué escena corre y cuándo termina; aquí solo se representa su estado real
 * (ver challenge3d/stateMachine.js). El cubo B27 es un objeto 3D en tiempo real (Three.js) que vive
 * en un lienzo persistente detrás del contenido: espera → arranque → escena → cierre → espera sin
 * desmontarse. Los textos siguen siendo HTML (accesibles y nítidos a cualquier resolución).
 *
 * Sin WebGL (o si el contexto se pierde y no vuelve) se usa la ilustración SVG anterior.
 * `clockOffset` corrige la diferencia entre el reloj de la TV y el del servidor.
 */
export default function SceneView({ state, clockOffset, offline = false }) {
  const { current } = state;
  const reduce = useReducedMotion();
  const now = useServerNow(clockOffset);
  const [mountedAt] = useState(() => Date.now() + clockOffset);

  // Fin de la última escena vista: permite mostrar el cierre aunque el servidor ya la haya retirado.
  const [lastEndsAt, setLastEndsAt] = useState(null);
  const endsAt = current ? Date.parse(current.ends_at) : null;
  if (endsAt && endsAt !== lastEndsAt) setLastEndsAt(endsAt);

  const [webgl, setWebgl] = useState(() => hasWebGL());
  const [quality, setQuality] = useState(() => initialQuality());
  const lab = useLab();

  const real = deriveChallengeState({ current, lastEndsAt, now, mountedAt });
  const [forcedKey, forcedProgress] = (lab.forced || '').split('@');
  const visualKey = forcedKey || (offline ? 'RECONNECTING' : real.key);
  const progress = forcedProgress ? Number(forcedProgress) : real.progress;

  // Qué contenido HTML corresponde. Una escena forzada en el laboratorio no inventa textos.
  const playing = current && (real.key === 'CHALLENGE_START' || real.key === 'SCENE_ACTIVE');
  const phase = forcedKey === 'CHALLENGE_COMPLETE' || (!forcedKey && real.key === 'CHALLENGE_COMPLETE')
    ? 'outro'
    : playing && !forcedKey ? `scene-${current.started_at}` : 'idle';

  const material = sceneMaterial(current?.scene);
  const { rootRef, anchorRef, anchorRect } = useAnchor(phase);
  const input = useMemo(() => ({ key: visualKey, progress, sceneMaterial: material, anchor: anchorRect }),
    [visualKey, progress, material, anchorRect]);
  const directorRef = useRef(null);
  const onLost = useCallback(() => setWebgl(false), []);

  return (
    <Box ref={rootRef} sx={{ position: 'relative', height: '100%', overflow: 'hidden', backgroundColor: palette.bg }}>
      {/* Capa 1: fondo de cada fase (ambiente, video de la escena, cierre). */}
      <AnimatePresence initial={false}>
        <m.div key={phase.startsWith('scene') ? phase : `bg-${phase}`} style={{ position: 'absolute', inset: 0 }}
          initial={phase.startsWith('scene') && !reduce ? { clipPath: 'circle(0% at 72% 50%)' } : { opacity: 0 }}
          animate={{ clipPath: 'circle(150% at 72% 50%)', opacity: 1, transition: { duration: phase.startsWith('scene') ? 1.1 : 0.8, ease: EASE } }}
          exit={{ opacity: 0, transition: { duration: 0.6, ease: EASE } }}>
          {phase === 'idle' && <Ambient withParticles={!webgl} />}
          {phase.startsWith('scene') && <SceneBackdrop config={current.scene.config || {}} fallback={!webgl} />}
          {phase === 'outro' && <Box sx={{ position: 'absolute', inset: 0, background: `radial-gradient(50vw 50vh at 50% 40%, ${glowA(0.12)}, transparent 70%)` }} />}
        </m.div>
      </AnimatePresence>

      {/* Capa 2: el cubo 3D, persistente entre fases. */}
      {webgl && (
        <Suspense fallback={null}>
          <ChallengeCanvas input={input} config={lab.config} materialOverride={lab.material} quality={quality}
            onQuality={setQuality} onLost={onLost} directorRef={directorRef} />
        </Suspense>
      )}

      {/* Capa 3: contenido. No intercepta el puntero para que el cubo pueda girarse con la mano. */}
      <Box sx={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        <AnimatePresence mode="wait" initial={false}>
          <m.div key={phase} style={{ position: 'absolute', inset: 0 }}
            initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.6, ease: EASE } }}
            exit={{ opacity: 0, transition: { duration: 0.4, ease: EASE } }}>
            {phase === 'idle' && <Idle played={state.played} stateKey={visualKey} fallback={!webgl} anchorRef={anchorRef} />}
            {phase.startsWith('scene') && (
              <Playing current={current} now={now} stateKey={real.key} fallback={!webgl} />
            )}
            {phase === 'outro' && <Outro player={current?.player} fallback={!webgl} />}
          </m.div>
        </AnimatePresence>
      </Box>

      {LAB && webgl && (
        <Suspense fallback={null}>
          <LabPanel config={lab.config} onConfig={lab.setConfig} forced={lab.forced} onForce={lab.setForced}
            onChoreography={(name) => directorRef.current?.forceChoreography(name)}
            material={lab.material} onMaterial={lab.setMaterial} quality={quality} onQuality={setQuality}
            onShock={() => directorRef.current?.triggerShock()} />
        </Suspense>
      )}
    </Box>
  );
}

/** Hora del servidor, actualizada 4 veces por segundo (suficiente para contador y estados). */
function useServerNow(clockOffset) {
  const [now, setNow] = useState(() => Date.now() + clockOffset);
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now() + clockOffset), 250);
    return () => window.clearInterval(id);
  }, [clockOffset]);
  return now;
}

/**
 * Mide el hueco que el HTML deja al cubo en la espera (fracciones de la pantalla), para que el
 * objeto 3D nunca se encime con los textos en ninguna orientación o resolución.
 */
function useAnchor(phase) {
  const rootRef = useRef(null);
  const ref = useRef(null);
  const [rect, setRect] = useState(null);
  useEffect(() => {
    const root = rootRef.current;
    const el = ref.current;
    if (!root || !el || phase !== 'idle') return undefined;
    const measure = () => {
      const r = root.getBoundingClientRect();
      const a = el.getBoundingClientRect();
      if (!r.width || !r.height || !a.width || !a.height) return;
      setRect({ cx: (a.left + a.width / 2 - r.left) / r.width, cy: (a.top + a.height / 2 - r.top) / r.height,
        w: a.width / r.width, h: a.height / r.height });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    observer.observe(el);
    return () => observer.disconnect();
  }, [phase]);
  return { rootRef, anchorRef: ref, anchorRect: phase === 'idle' ? rect : null };
}

/** Estado del laboratorio de desarrollo; fuera de él, valores neutros. */
function useLab() {
  const [config, setConfig] = useState(BASE_CONFIG);
  const [forced, setForced] = useState(null);
  const [material, setMaterial] = useState(null);
  return LAB
    ? { config, setConfig, forced, setForced, material, setMaterial }
    : { config: BASE_CONFIG, forced: null, material: null };
}

// ─── Espera ─────────────────────────────────────────────────────────────────────────────────

const STEPS = [
  { n: '01', title: 'Acerca tu cubo', detail: 'al lector del monolito M03', icon: <NfcGlyph /> },
  { n: '02', title: 'Presiona el botón', detail: 'cuando el monolito te salude', icon: <ButtonGlyph /> },
  { n: '03', title: 'Vive la experiencia', detail: 'aquí, en esta pantalla', icon: <SparkGlyph /> },
];

function Idle({ played, stateKey, fallback, anchorRef }) {
  const active = activeStep(stateKey);
  const recognized = active === 1; // solo alcanzable desde el laboratorio hasta que exista el evento
  return (
    <Box sx={{
      position: 'relative', height: '100%', display: 'grid', alignItems: 'center',
      gridTemplateColumns: '1.05fr 0.95fr', gap: '4vw', p: '7vh 6vw',
      '@media (orientation: portrait)': { gridTemplateColumns: '1fr', gridTemplateRows: 'auto 1fr auto', textAlign: 'center', p: '6vh 6vw' },
    }}>
      <Box sx={{ zIndex: 1 }}>
        <Typography sx={{ fontSize: 'max(14px, min(1.05vw, 1.87vh))', letterSpacing: '0.42em', textTransform: 'uppercase', color: ACCENT,
          '@media (orientation: portrait)': { fontSize: 'min(2.2vw, 3.91vh)' } }}>
          Beyond 2027 · Rennueva
        </Typography>
        <Typography component="h1" sx={{
          fontSize: 'min(7.6vw, 13.51vh)', fontWeight: 800, lineHeight: 0.9, letterSpacing: '-0.045em', mt: '3vh',
          background: `linear-gradient(180deg, ${palette.text} 30%, rgba(242,243,241,0.55))`, WebkitBackgroundClip: 'text',
          backgroundClip: 'text', color: 'transparent', pb: '0.18em', mb: '-0.12em', // el degradado se recorta a la caja: espacio para el trazo de la «g»
          '@media (orientation: portrait)': { fontSize: 'min(14vw, 24.89vh)' },
        }}>
          Beyond<br />Challenge
        </Typography>
        {/* Solo hay subtítulo cuando el cubo ya fue reconocido (requiere el evento del backend). */}
        {recognized && (
          <Typography sx={{ fontSize: 'max(18px, min(1.6vw, 2.84vh))', color: palette.textSecondary, mt: '3vh', maxWidth: '36vw', lineHeight: 1.4,
            '@media (orientation: portrait)': { fontSize: 'min(3.4vw, 6.05vh)', maxWidth: 'none' } }}>
            Tu cubo está conectado. Presiona el botón del monolito para comenzar.
          </Typography>
        )}

        <Box sx={{ '@media (orientation: portrait)': { display: 'none' } }}>
          <Steps active={active} />
          <PlayedToday played={played} />
        </Box>
      </Box>

      {/* Espacio reservado al cubo 3D: el lienzo lo mide y coloca ahí el objeto. */}
      {fallback ? <CubeBeacon /> : <Box ref={anchorRef} aria-hidden sx={{ alignSelf: 'stretch', minHeight: '20vh' }} />}

      <Stack sx={{ display: 'none', '@media (orientation: portrait)': { display: 'flex', alignItems: 'center', gap: '3vh' } }}>
        <Steps active={active} />
        <PlayedToday played={played} />
      </Stack>
    </Box>
  );
}

/** Instrucciones. Cuando hay un paso activo, los anteriores se marcan hechos y el resto se atenúa. */
function Steps({ active }) {
  return (
    <Stack component="ol" spacing="2.2vh" sx={{ listStyle: 'none', p: 0, m: 0, mt: '5.5vh', textAlign: 'left',
      '@media (orientation: portrait)': { mt: 0 } }}>
      {STEPS.map((step, i) => (
        <Step key={step.n} step={step} index={i} state={active < 0 ? 'neutral' : i < active ? 'done' : i === active ? 'active' : 'next'} />
      ))}
    </Stack>
  );
}

/** Retos jugados hoy (dato real del servidor). Si aún no hay, no se muestra nada. */
function PlayedToday({ played }) {
  if (!played) return null;
  return (
    <Stack direction="row" spacing="0.8vw" sx={{ alignItems: 'baseline', mt: '5vh', '@media (orientation: portrait)': { mt: 0, justifyContent: 'center' } }}>
      <Typography sx={{ fontSize: 'max(22px, min(2.2vw, 3.91vh))', fontWeight: 700, color: palette.text, fontVariantNumeric: 'tabular-nums',
        '@media (orientation: portrait)': { fontSize: 'min(4.4vw, 7.82vh)' } }}>
        <AnimatedNumber value={played} countUp={false} />
      </Typography>
      <Typography sx={{ fontSize: 'max(14px, min(1.1vw, 1.96vh))', color: palette.textMuted, '@media (orientation: portrait)': { fontSize: 'min(2.4vw, 4.27vh)' } }}>
        {played === 1 ? 'reto jugado hoy' : 'retos jugados hoy'}
      </Typography>
    </Stack>
  );
}

function Step({ step, index, state }) {
  const done = state === 'done';
  const activeNow = state === 'active';
  return (
    <Stack component={m.li} direction="row" spacing="1.4vw" sx={{ alignItems: 'center' }}
      initial={{ opacity: 0, x: -16 }}
      animate={{ opacity: state === 'next' ? 0.4 : done ? 0.6 : 1, x: 0, scale: activeNow ? 1.04 : 1 }}
      transition={{ duration: 0.6, delay: state === 'neutral' ? 0.3 + index * 0.15 : 0, ease: EASE }}
      style={{ transformOrigin: 'left center' }}>
      <Box aria-hidden sx={{
        position: 'relative', width: 'max(52px, min(4.4vw, 7.82vh))', height: 'max(52px, min(4.4vw, 7.82vh))', borderRadius: 'min(1.1vw, 1.96vh)', flexShrink: 0, display: 'grid', placeItems: 'center',
        border: `1px solid ${activeNow ? ACCENT : accentA(0.35)}`,
        backgroundColor: activeNow ? accentA(0.16) : accentA(0.07), color: ACCENT,
        transition: 'background-color 400ms, border-color 400ms',
        '& svg': { width: '55%', height: '55%' },
        ...(activeNow && { '&::after': { content: '""', position: 'absolute', inset: -1, borderRadius: 'inherit', border: `1px solid ${ACCENT}`,
          animation: 'stepPulse 1.8s ease-out infinite', '@keyframes stepPulse': { from: { transform: 'scale(1)', opacity: 0.7 }, to: { transform: 'scale(1.35)', opacity: 0 } } } }),
      }}>
        {done ? <CheckGlyph /> : step.icon}
      </Box>
      <Box sx={{ textAlign: 'left' }}>
        <Typography sx={{ fontSize: 'max(20px, min(1.85vw, 3.29vh))', fontWeight: 600, lineHeight: 1.15 }}>
          <Box component="span" sx={{ color: ACCENT, fontVariantNumeric: 'tabular-nums', mr: '0.8vw', fontWeight: 500 }}>{step.n}</Box>
          {step.title}
        </Typography>
        <Typography sx={{ fontSize: 'max(14px, min(1.15vw, 2.04vh))', color: palette.textMuted, mt: '0.4vh' }}>{step.detail}</Typography>
      </Box>
    </Stack>
  );
}

// ─── Escena en curso ────────────────────────────────────────────────────────────────────────

/** Fondo de la escena: video si la escena lo tiene y carga; si no, luz ambiental. */
function SceneBackdrop({ config, fallback }) {
  const [videoFailed, setVideoFailed] = useState(false);
  const showVideo = config.video && !videoFailed;
  return (
    <Box sx={{ position: 'absolute', inset: 0 }}>
      {showVideo && (
        <Box component="video" src={`${MEDIA_URL}${config.video}`} autoPlay muted playsInline loop onError={() => setVideoFailed(true)}
          sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.5 }} />
      )}
      <Box sx={{ position: 'absolute', inset: 0,
        background: showVideo
          ? 'linear-gradient(90deg, rgba(11,13,13,.95) 0%, rgba(11,13,13,.65) 50%, rgba(11,13,13,.35) 100%)'
          : `radial-gradient(60vw 70vh at 74% 48%, ${glowA(0.12)}, transparent 70%)` }} />
      {fallback && !showVideo && <Materials />}
    </Box>
  );
}

function Playing({ current, now, stateKey }) {
  const { scene, player } = current;
  const config = scene.config || {};
  const start = Date.parse(current.started_at);
  const end = Date.parse(current.ends_at);
  const remaining = Math.max(0, Math.ceil((end - now) / 1000));
  const progress = Math.min(1, Math.max(0, (now - start) / (end - start || 1)));
  const intro = stateKey === 'CHALLENGE_START';

  return (
    <Box sx={{ position: 'absolute', inset: 0 }}>
      <Stack sx={{ justifyContent: 'space-between', position: 'relative', height: '100%', p: '6vh 6vw' }}>
        <Stack direction="row" sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <Box>
            <Typography sx={{ fontSize: 'max(13px, min(1vw, 1.78vh))', letterSpacing: '0.42em', textTransform: 'uppercase', color: ACCENT }}>
              Beyond Challenge
            </Typography>
            {/* Las instrucciones se reducen a un rastro: los dos primeros pasos ya ocurrieron. */}
            <StepTrail />
          </Box>
          <Countdown remaining={remaining} progress={progress} />
        </Stack>

        {/* Narrativa progresiva: escena → titular → dato. Durante el arranque el cubo ocupa el centro
            (composición cinematográfica); el texto aparece cuando el cubo se desplaza a su lado. */}
        <Box component={m.div} initial="hidden" animate="show"
          sx={{ maxWidth: '50vw', '@media (orientation: portrait)': { maxWidth: 'none', mt: '42vh' } }}
          variants={{ show: { transition: { staggerChildren: 0.5, delayChildren: intro ? START_SEQUENCE_MS / 1000 + 0.2 : 0.3 } } }}>
          <m.div variants={reveal}>
            <Typography sx={{ fontSize: 'max(16px, min(1.25vw, 2.22vh))', letterSpacing: '0.3em', textTransform: 'uppercase', color: ACCENT }}>
              {scene.name}
            </Typography>
          </m.div>
          <m.div variants={reveal}>
            <Typography sx={{ fontSize: 'min(5vw, 8.89vh)', fontWeight: 800, lineHeight: 1.02, mt: '2.4vh', letterSpacing: '-0.035em',
              '@media (orientation: portrait)': { fontSize: 'min(9vw, 16.0vh)' } }}>
              {config.headline || scene.name}
            </Typography>
          </m.div>
          {config.fact && (
            <m.div variants={reveal}>
              <Typography sx={{ fontSize: 'max(20px, min(1.9vw, 3.38vh))', color: palette.text, opacity: 0.82, mt: '4vh', maxWidth: '46vw', lineHeight: 1.35,
                '@media (orientation: portrait)': { fontSize: 'min(4vw, 7.11vh)', maxWidth: 'none' } }}>
                {config.fact}
              </Typography>
            </m.div>
          )}
        </Box>

        <Stack direction="row" sx={{ alignItems: 'flex-end', justifyContent: 'space-between' }}>
          {player ? (
            <Typography sx={{ fontSize: 'max(18px, min(1.5vw, 2.67vh))', color: palette.textSecondary }}>
              Juega <b style={{ color: palette.text }}>{player.first_name}</b>
              {player.company ? ` · ${player.company}` : ''}
            </Typography>
          ) : <span />}
          <Typography sx={{ fontSize: 'max(13px, min(1.05vw, 1.87vh))', color: palette.textMuted }}>Rennueva · segunda vida de los materiales</Typography>
        </Stack>
      </Stack>
      <Box sx={{ position: 'absolute', left: 0, bottom: 0, height: '0.8vh', width: '100%', transformOrigin: 'left',
        transform: `scaleX(${progress})`, backgroundColor: ACCENT, transition: 'transform 250ms linear' }} />
    </Box>
  );
}

function StepTrail() {
  return (
    <Stack direction="row" spacing="1.2vw" sx={{ mt: '1.6vh', alignItems: 'center' }}>
      {STEPS.map((step, i) => (
        <Stack key={step.n} component={m.div} direction="row" spacing="0.4vw" sx={{ alignItems: 'center' }}
          initial={{ opacity: 0, y: -6 }} animate={{ opacity: i < 2 ? 0.6 : 1, y: 0 }} transition={{ delay: 0.2 + i * 0.12, duration: 0.5 }}>
          <Box aria-hidden sx={{ width: 'max(16px, 1.1vw)', height: 'max(16px, 1.1vw)', color: ACCENT, '& svg': { width: '100%', height: '100%' } }}>
            {i < 2 ? <CheckGlyph /> : step.icon}
          </Box>
          <Typography sx={{ fontSize: 'max(12px, min(0.85vw, 1.51vh))', color: i < 2 ? palette.textMuted : palette.text }}>{step.title}</Typography>
        </Stack>
      ))}
    </Stack>
  );
}

const reveal = {
  hidden: { opacity: 0, y: 28, clipPath: 'inset(0 0 100% 0)' },
  show: { opacity: 1, y: 0, clipPath: 'inset(0 0 -20% 0)', transition: { duration: 0.9, ease: EASE } },
};

/** Cierre: confirma la participación y anticipa el regreso a la espera. Con 3D, el cubo va arriba. */
function Outro({ player, fallback }) {
  return (
    <Stack sx={{ alignItems: 'center', justifyContent: 'center', height: '100%', textAlign: 'center', px: '6vw', pt: fallback ? 0 : '34vh' }}>
      {fallback && (
        <Box aria-hidden sx={{ position: 'relative', width: 'max(84px, 7vw)', height: 'max(84px, 7vw)', mb: '4vh' }}>
          <Box component="svg" viewBox="0 0 100 100" sx={{ width: '100%', height: '100%' }}>
            <m.circle cx="50" cy="50" r="44" fill="none" stroke={ACCENT} strokeWidth="4"
              initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.7, ease: EASE }} />
            <m.path d="M 31 52 L 45 65 L 70 38" fill="none" stroke={ACCENT} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"
              initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45, delay: 0.55, ease: EASE }} />
          </Box>
        </Box>
      )}
      <Typography sx={{ fontSize: 'max(14px, min(1.2vw, 2.13vh))', letterSpacing: '0.42em', textTransform: 'uppercase', color: ACCENT }}>
        Reto completado
      </Typography>
      <Typography sx={{ fontSize: 'min(5.4vw, 9.6vh)', fontWeight: 800, lineHeight: 1.02, mt: '2vh', letterSpacing: '-0.035em',
        '@media (orientation: portrait)': { fontSize: 'min(10vw, 17.78vh)' } }}>
        ¡Gracias por jugar{player?.first_name ? `, ${player.first_name}` : ''}!
      </Typography>
      <Typography sx={{ fontSize: 'max(18px, min(1.7vw, 3.02vh))', color: palette.textSecondary, mt: '2.6vh' }}>
        Cada material que regresa al ciclo cuenta.
      </Typography>
      <Typography sx={{ fontSize: 'max(14px, min(1.1vw, 1.96vh))', color: palette.textMuted, mt: '5vh' }}>
        En un momento, el siguiente reto
      </Typography>
    </Stack>
  );
}

function CheckGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12.5l4.2 4.2L19 7" />
    </svg>
  );
}

// ─── Ambiente y respaldo sin WebGL ──────────────────────────────────────────────────────────

/**
 * Fondo ambiental: dos manchas de luz que se desplazan muy despacio (60 s por ciclo) y una
 * trama de puntos. Solo transform/opacity; se congela con "reducir movimiento".
 */
function Ambient({ withParticles = true }) {
  return (
    <Box aria-hidden sx={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      <Box sx={{ position: 'absolute', width: '70vw', height: '70vw', left: '-15vw', top: '-30vw', borderRadius: '50%',
        background: `radial-gradient(closest-side, ${glowA(0.14)}, transparent)`,
        animation: 'driftA 60s ease-in-out infinite alternate',
        '@keyframes driftA': { to: { transform: 'translate(12vw, 10vh) scale(1.1)' } } }} />
      <Box sx={{ position: 'absolute', width: '60vw', height: '60vw', right: '-20vw', bottom: '-30vw', borderRadius: '50%',
        background: 'radial-gradient(closest-side, rgba(111,183,255,0.10), transparent)',
        animation: 'driftB 75s ease-in-out infinite alternate',
        '@keyframes driftB': { to: { transform: 'translate(-10vw, -8vh) scale(1.15)' } } }} />
      <Box sx={{ position: 'absolute', inset: 0, opacity: 0.35,
        backgroundImage: 'radial-gradient(rgba(255,255,255,0.07) 1px, transparent 1px)', backgroundSize: '2.4vw 2.4vw',
        maskImage: 'radial-gradient(ellipse at 70% 50%, black 10%, transparent 70%)' }} />
      {withParticles && <Particles />}
    </Box>
  );
}

/** Pocas partículas (14) que suben lento: materiales en circulación. */
function Particles() {
  const items = Array.from({ length: 14 }, (_, i) => ({
    left: `${(i * 37) % 100}%`, size: 0.25 + ((i * 7) % 5) * 0.08, delay: -(i * 3.7), duration: 26 + ((i * 11) % 14),
    color: [ACCENT, palette.blue, palette.yellow][i % 3],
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
          position: 'absolute', inset: '22%', borderRadius: '50%', border: `1.5px solid ${ACCENT}`, opacity: 0,
          animation: `wave 3.6s ${i * 0.9}s cubic-bezier(0,0,0.2,1) infinite`,
          '@keyframes wave': { '0%': { transform: 'scale(0.55)', opacity: 0.55 }, '100%': { transform: 'scale(1.55)', opacity: 0 } },
        }} />
      ))}
      <Box sx={{ position: 'absolute', inset: '30%', borderRadius: '50%', background: `radial-gradient(closest-side, ${glowA(0.22)}, transparent)` }} />
      <Box component="svg" viewBox="0 0 200 200" sx={{ width: '46%', position: 'relative',
        animation: 'float 6s ease-in-out infinite alternate', '@keyframes float': { to: { transform: 'translateY(-3%)' } },
        filter: 'drop-shadow(0 2vw 3vw rgba(0,0,0,.5))' }}>
        {/* Cubo isométrico: tres caras con el tono de la marca. */}
        <polygon points="100,18 172,58 100,98 28,58" fill="#3A3020" stroke={ACCENT} strokeWidth="2" strokeLinejoin="round" />
        <polygon points="28,58 100,98 100,182 28,142" fill="#241E14" stroke={ACCENT} strokeWidth="2" strokeLinejoin="round" />
        <polygon points="172,58 100,98 100,182 172,142" fill="#17130D" stroke={ACCENT} strokeWidth="2" strokeLinejoin="round" />
        <text x="100" y="64" textAnchor="middle" fill={ACCENT} fontSize="20" fontWeight="800" fontFamily={fonts.body}
          transform="matrix(1 0.0 0 1 0 0)">B27</text>
        <g stroke={ACCENT} strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.9">
          <path d="M 120 120 q 10 10 0 20" />
          <path d="M 130 112 q 18 18 0 36" />
        </g>
      </Box>
    </Box>
  );
}

function Countdown({ remaining, progress }) {
  const r = 45;
  const circumference = 2 * Math.PI * r;
  return (
    <Box sx={{ position: 'relative', width: 'max(96px, 8vw)', height: 'max(96px, 8vw)' }} role="timer" aria-label={`${remaining} segundos`}>
      <Box component="svg" viewBox="0 0 100 100" sx={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
        <circle cx="50" cy="50" r={r} fill="none" stroke={palette.track} strokeWidth="4" />
        <circle cx="50" cy="50" r={r} fill="none" stroke={remaining <= 5 ? palette.yellow : ACCENT} strokeWidth="4" strokeLinecap="round"
          strokeDasharray={circumference} strokeDashoffset={circumference * progress} style={{ transition: 'stroke-dashoffset 250ms linear, stroke 300ms' }} />
      </Box>
      <Typography sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: 'max(30px, min(2.8vw, 4.98vh))',
        fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
        {remaining}
      </Typography>
    </Box>
  );
}

/** Fondo cuando la escena no tiene video: formas que flotan como materiales reciclados. */
function Materials() {
  const shapes = [
    { left: '66%', top: '16%', size: 16, color: ACCENT, delay: 0 },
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
