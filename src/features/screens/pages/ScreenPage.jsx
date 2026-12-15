import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Box, IconButton, Stack, Typography } from '@mui/material';
import FullscreenRoundedIcon from '@mui/icons-material/FullscreenRounded';
import FullscreenExitRoundedIcon from '@mui/icons-material/FullscreenExitRounded';
import { useParams, useSearchParams } from 'react-router-dom';

import { createScreenApi } from '../../../api/screens';
import { usePolling } from '../../../hooks/usePolling';
import { palette } from '../../../theme/tokens';
import { clearScreenKey, getScreenKey, setScreenKey } from '../../../utils/storage';
import PublicState from '../components/PublicState';
import SceneView from '../components/SceneView';
import WallView from '../components/WallView';

const POLL_MS = 2500;
const WALL_LIMIT = 60;
/** Fallas seguidas antes de avisar que se perdió la conexión (≈ 7 s). */
const OFFLINE_AFTER = 3;
/** Tras 2 min sin servidor, la pantalla pasa a "Volvemos en un momento" en lugar de mostrar datos viejos. */
const OUTAGE_MS = 120000;

/**
 * Vista para TV o proyector: /screen/:code?key=… La primera vez la key llega en la URL; se guarda
 * en localStorage y se quita de la barra de direcciones (docs/api.md §4). La pantalla nunca muestra
 * información técnica: las instrucciones de configuración están en el panel de staff.
 */
export default function ScreenPage() {
  const { code } = useParams();
  const [params, setParams] = useSearchParams();
  const urlKey = params.get('key');
  const [key, setKey] = useState(() => urlKey || getScreenKey(code));

  useEffect(() => {
    if (urlKey) {
      // El estado ya arrancó con la key de la URL; aquí solo se guarda y se quita de la barra.
      setScreenKey(code, urlKey);
      params.delete('key');
      setParams(params, { replace: true });
    }
  }, [urlKey, code, params, setParams]);

  useWakeLock();

  if (!key) {
    return (
      <ScreenShell>
        <PublicState title="Pantalla en preparación" message="En unos momentos comenzará la experiencia Beyond 2027." code={code} />
      </ScreenShell>
    );
  }
  return <ScreenRunner key={key} code={code} screenKey={key} onInvalidKey={() => {
    clearScreenKey(code);
    setKey(null);
  }} />;
}

function ScreenRunner({ code, screenKey, onInvalidKey }) {
  const api = useMemo(() => createScreenApi(screenKey), [screenKey]);
  const [state, setState] = useState(null);
  const [items, setItems] = useState([]);
  const [freshIds, setFreshIds] = useState(() => new Set());
  const [offline, setOffline] = useState(false);
  const [outage, setOutage] = useState(false);
  const [clockOffset, setClockOffset] = useState(0);
  const lastId = useRef(0);
  const failures = useRef(0);
  const outageTimer = useRef(null);

  useEffect(() => () => window.clearTimeout(outageTimer.current), []);

  const poll = useCallback(async () => {
    try {
      const params = state?.kind === 'COLLECTIVE_WALL' && lastId.current ? { after: lastId.current } : {};
      const next = await api.state(params);
      failures.current = 0;
      window.clearTimeout(outageTimer.current);
      outageTimer.current = null;
      setOffline(false);
      setOutage(false);
      if (!next) return;
      setClockOffset(new Date(next.server_time).getTime() - Date.now());
      if (next.kind === 'COLLECTIVE_WALL') {
        const isFirstLoad = !state;
        const visible = new Set(next.visible_ids || []);
        if (next.items.length) lastId.current = next.items[next.items.length - 1].id;
        setItems((current) => {
          const known = new Set(current.map((i) => i.id));
          const added = next.items.filter((i) => !known.has(i.id)).reverse();
          // Quita los que un moderador retiró después de aprobarlos.
          return [...added, ...current].filter((i) => visible.has(i.id)).slice(0, WALL_LIMIT);
        });
        if (!isFirstLoad && next.items.length) setFreshIds(new Set(next.items.map((i) => i.id)));
      }
      setState(next);
    } catch (error) {
      if (error.code === 'INVALID_SCREEN_KEY') {
        onInvalidKey();
        return;
      }
      failures.current += 1;
      if (failures.current >= OFFLINE_AFTER) {
        setOffline(true);
        if (!outageTimer.current) outageTimer.current = window.setTimeout(() => setOutage(true), OUTAGE_MS);
      }
      throw error;
    }
  }, [api, state, onInvalidKey]);

  usePolling(poll, POLL_MS, { pauseWhenHidden: false });

  let content;
  if (!state) {
    content = offline
      ? <PublicState title="Reconectando" message="Estamos recuperando la conexión con el evento." tone={palette.yellow} busy code={code} />
      : <PublicState title="Conectando" message="Preparando la experiencia Beyond 2027." busy code={code} />;
  } else if (outage) {
    content = <PublicState title="Volvemos en un momento" message="Esta pantalla se está reconectando. Gracias por tu paciencia." busy code={code} />;
  } else {
    content = state.kind === 'COLLECTIVE_WALL'
      ? <WallView state={state} items={items} freshIds={freshIds} />
      : <SceneView state={state} clockOffset={clockOffset} offline={offline} />;
  }

  return <ScreenShell offline={offline && Boolean(state) && !outage}>{content}</ScreenShell>;
}

function ScreenShell({ children, offline = false }) {
  const [showControls, setShowControls] = useState(false);
  const [fullscreen, setFullscreen] = useState(() => Boolean(document.fullscreenElement));
  const hideTimer = useRef(null);

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      window.clearTimeout(hideTimer.current);
    };
  }, []);

  const onMove = () => {
    setShowControls(true);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setShowControls(false), 2500);
  };
  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else document.documentElement.requestFullscreen?.();
  };

  return (
    <Box component="main" onMouseMove={onMove} sx={{ position: 'fixed', inset: 0, overflow: 'hidden', backgroundColor: palette.bg,
      cursor: showControls ? 'default' : 'none', userSelect: 'none' }}>
      {children}
      {/* Aviso discreto: la pantalla sigue mostrando lo último mientras reintenta. */}
      <Stack role="status" aria-live="polite" direction="row" spacing="0.6vw" sx={{
        alignItems: 'center', position: 'absolute', top: '2.5vh', right: '2vw', px: '1vw', py: '0.8vh', borderRadius: 99,
        backgroundColor: 'rgba(11,13,13,.8)', border: `1px solid ${palette.border}`, backdropFilter: 'blur(6px)',
        opacity: offline ? 1 : 0, transform: offline ? 'none' : 'translateY(-8px)', transition: 'opacity 250ms, transform 250ms',
        pointerEvents: 'none',
      }}>
        <Box sx={{ width: '0.6vw', height: '0.6vw', minWidth: 8, minHeight: 8, borderRadius: '50%', backgroundColor: palette.yellow }} />
        <Typography sx={{ fontSize: 'clamp(0.75rem, 0.9vw, 1.6rem)', color: palette.textSecondary }}>Reconectando · los datos pueden no estar actualizados</Typography>
      </Stack>
      <IconButton aria-label={fullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'} onClick={toggleFullscreen}
        sx={{ position: 'absolute', bottom: 16, right: 16, opacity: showControls ? 1 : 0, transition: 'opacity 250ms',
          backgroundColor: 'rgba(255,255,255,.08)', '&:focus-visible': { opacity: 1 } }}>
        {fullscreen ? <FullscreenExitRoundedIcon /> : <FullscreenRoundedIcon />}
      </IconButton>
    </Box>
  );
}

/** Evita que la TV apague la pantalla mientras la vista está abierta. */
function useWakeLock() {
  useEffect(() => {
    let lock = null;
    const request = async () => {
      try {
        lock = await navigator.wakeLock?.request('screen');
      } catch {
        lock = null;
      }
    };
    const onVisible = () => document.visibilityState === 'visible' && request();
    request();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      lock?.release?.();
    };
  }, []);
}
