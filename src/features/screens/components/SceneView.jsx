import { useEffect, useState } from 'react';
import { Box, Stack, Typography } from '@mui/material';

import { BrandLine, Overline } from '../../../components/ui';
import { palette } from '../../../theme/tokens';

const MEDIA_URL = import.meta.env.VITE_MEDIA_URL || '/media/';

/**
 * Pantalla del Beyond Challenge (M03). El servidor decide qué escena corre y cuándo termina;
 * aquí solo se pinta. `clockOffset` corrige la diferencia entre el reloj de la TV y el del servidor.
 */
export default function SceneView({ state, clockOffset }) {
  const { current } = state;
  if (!current) return <Idle played={state.played} />;
  return <Playing key={current.started_at} current={current} clockOffset={clockOffset} />;
}

function Idle({ played }) {
  return (
    <Stack sx={{ alignItems: 'center', justifyContent: 'center', height: '100%', textAlign: 'center', position: 'relative',
      background: `radial-gradient(60vw 60vh at 50% 55%, ${palette.mintSoft}, transparent 70%), ${palette.bg}`,
      animation: 'idleIn 600ms ease-out', '@keyframes idleIn': { from: { opacity: 0 }, to: { opacity: 1 } } }}>
      <Rings />
      <Box sx={{ position: 'relative' }}>
        <BrandLine sx={{ fontSize: '1.2vw' }} />
        <Typography sx={{ fontSize: '7vw', fontWeight: 700, lineHeight: 1, mt: '3vh', letterSpacing: '-0.02em' }}>
          BEYOND CHALLENGE
        </Typography>
        <Stack component="ol" direction="row" spacing="3vw" sx={{ justifyContent: 'center', listStyle: 'none', p: 0, m: 0, mt: '6vh' }}>
          {['Acerca tu cubo al monolito M03', 'Presiona el botón', 'Mira la pantalla'].map((step, index) => (
            <Stack component="li" key={step} direction="row" spacing="0.8vw" sx={{ alignItems: 'center' }}>
              <Box aria-hidden sx={{ width: '2.6vw', height: '2.6vw', borderRadius: '50%', display: 'grid', placeItems: 'center',
                border: `2px solid ${palette.mint}`, color: palette.mint, fontWeight: 700, fontSize: '1.2vw' }}>
                {index + 1}
              </Box>
              <Typography sx={{ fontSize: '1.5vw', color: palette.textSecondary }}>{step}</Typography>
            </Stack>
          ))}
        </Stack>
        {played > 0 && (
          <Typography sx={{ fontSize: '1.2vw', color: palette.textMuted, mt: '5vh' }}>
            {played} {played === 1 ? 'reto jugado' : 'retos jugados'} hoy
          </Typography>
        )}
      </Box>
    </Stack>
  );
}

function Rings() {
  return (
    <Box aria-hidden sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>
      {[0, 1, 2].map((i) => (
        <Box key={i} sx={{
          position: 'absolute', width: '30vw', height: '30vw', borderRadius: '50%',
          border: `2px solid ${palette.mint}`, opacity: 0,
          animation: `ring 4.5s ${i * 1.5}s ease-out infinite`,
          '@keyframes ring': {
            '0%': { transform: 'scale(.4)', opacity: 0.55 },
            '100%': { transform: 'scale(2.2)', opacity: 0 },
          },
        }} />
      ))}
    </Box>
  );
}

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

  // La escena terminó en la TV pero el servidor aún no la cierra (máx. un ciclo de polling): cierre.
  if (remaining === 0) return <Outro player={player} />;

  return (
    <Box sx={{ position: 'relative', height: '100%', overflow: 'hidden' }}>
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
          <BrandLine sx={{ fontSize: '1.1vw' }} />
          <Countdown remaining={remaining} progress={progress} />
        </Stack>

        <Box sx={{ maxWidth: '62vw', animation: 'sceneIn 900ms cubic-bezier(.2,.8,.2,1)',
          '@keyframes sceneIn': { from: { opacity: 0, transform: 'translateY(24px)' }, to: { opacity: 1, transform: 'none' } } }}>
          <Overline color={palette.mint} sx={{ fontSize: '1.2vw' }}>{scene.name}</Overline>
          <Typography sx={{ fontSize: '5.4vw', fontWeight: 700, lineHeight: 1.04, mt: '2vh', letterSpacing: '-0.02em' }}>
            {config.headline || scene.name}
          </Typography>
          {config.fact && (
            <Typography sx={{ fontSize: '2vw', color: palette.text, opacity: 0.8, mt: '4vh', maxWidth: '52vw',
              lineHeight: 1.35 }}>
              {config.fact}
            </Typography>
          )}
        </Box>

        <Stack direction="row" sx={{ alignItems: 'flex-end', justifyContent: 'space-between' }}>
          {player ? (
            <Typography sx={{ fontSize: '1.5vw', color: palette.textSecondary }}>
              Juega <b style={{ color: palette.text }}>{player.first_name}</b>
              {player.company ? ` · ${player.company}` : ''}
            </Typography>
          ) : <span />}
          <Typography sx={{ fontSize: '1.1vw', color: palette.textMuted }}>Rennueva · segunda vida de los materiales</Typography>
        </Stack>
      </Stack>
      <Box sx={{ position: 'absolute', left: 0, bottom: 0, height: '0.8vh', width: `${progress * 100}%`,
        backgroundColor: palette.mint, transition: 'width 250ms linear' }} />
    </Box>
  );
}

function Countdown({ remaining, progress }) {
  const size = 9; // vw
  const radius = 45;
  const circumference = 2 * Math.PI * radius;
  return (
    <Box sx={{ position: 'relative', width: `${size}vw`, height: `${size}vw` }}>
      <Box component="svg" viewBox="0 0 100 100" sx={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
        <circle cx="50" cy="50" r={radius} fill="none" stroke={palette.track} strokeWidth="5" />
        <circle cx="50" cy="50" r={radius} fill="none" stroke={palette.yellow} strokeWidth="5" strokeLinecap="round"
          strokeDasharray={circumference} strokeDashoffset={circumference * progress} />
      </Box>
      <Typography sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: '3vw',
        fontWeight: 700 }}>
        {remaining}
      </Typography>
    </Box>
  );
}

/** Fondo animado cuando la escena no tiene video: formas que flotan como materiales reciclados. */
function Materials() {
  const shapes = [
    { left: '68%', top: '18%', size: 16, color: palette.mint, delay: 0 },
    { left: '82%', top: '52%', size: 10, color: palette.yellow, delay: 1.2 },
    { left: '60%', top: '62%', size: 7, color: palette.blue, delay: 2.1 },
    { left: '88%', top: '22%', size: 5, color: palette.orange, delay: 0.6 },
  ];
  return (
    <Box aria-hidden sx={{ position: 'absolute', inset: 0 }}>
      {shapes.map((s) => (
        <Box key={s.left + s.top} sx={{
          position: 'absolute', left: s.left, top: s.top, width: `${s.size}vw`, height: `${s.size}vw`,
          borderRadius: '30%', border: `2px solid ${s.color}`, opacity: 0.45,
          animation: `float 7s ${s.delay}s ease-in-out infinite alternate`,
          '@keyframes float': {
            from: { transform: 'translateY(0) rotate(0deg)' },
            to: { transform: 'translateY(-4vh) rotate(25deg)' },
          },
        }} />
      ))}
    </Box>
  );
}

/** Cierre breve entre el fin de la escena y el regreso al estado de espera. */
function Outro({ player }) {
  return (
    <Stack sx={{ alignItems: 'center', justifyContent: 'center', height: '100%', textAlign: 'center',
      background: `radial-gradient(50vw 50vh at 50% 50%, ${palette.mintSoft}, transparent 70%), ${palette.bg}`,
      animation: 'outroIn 400ms ease-out', '@keyframes outroIn': { from: { opacity: 0, transform: 'scale(.98)' }, to: { opacity: 1, transform: 'none' } } }}>
      <Typography sx={{ fontSize: '1.3vw', letterSpacing: '0.4em', textTransform: 'uppercase', color: palette.mint }}>
        Reto completado
      </Typography>
      <Typography sx={{ fontSize: '6vw', fontWeight: 700, lineHeight: 1.05, mt: '2vh', letterSpacing: '-0.02em' }}>
        ¡Gracias por jugar{player?.first_name ? `, ${player.first_name}` : ''}!
      </Typography>
      <Typography sx={{ fontSize: '1.8vw', color: palette.textSecondary, mt: '3vh' }}>
        Cada material que regresa al ciclo cuenta.
      </Typography>
    </Stack>
  );
}
