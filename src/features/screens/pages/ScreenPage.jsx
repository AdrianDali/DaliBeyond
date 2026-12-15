import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Box, IconButton, Stack, Typography } from '@mui/material';
import FullscreenRoundedIcon from '@mui/icons-material/FullscreenRounded';
import { useParams, useSearchParams } from 'react-router-dom';

import { createScreenApi } from '../../../api/screens';
import { BrandLine, LoadingState, StatusDot } from '../../../components/ui';
import { usePolling } from '../../../hooks/usePolling';
import { palette } from '../../../theme/tokens';
import { clearScreenKey, getScreenKey, setScreenKey } from '../../../utils/storage';
import SceneView from '../components/SceneView';
import WallView from '../components/WallView';

const POLL_MS = 2500;
const WALL_LIMIT = 40;

/**
 * Vista para TV o proyector: /screen/:code?key=… La primera vez la key llega en la URL; se guarda
 * en localStorage y se quita de la barra de direcciones (docs/api.md §4).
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

  if (!key) return <ScreenSetup code={code} />;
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
  const [clockOffset, setClockOffset] = useState(0);
  const lastId = useRef(0);
  const failures = useRef(0);

  const poll = useCallback(async () => {
    try {
      const params = state?.kind === 'COLLECTIVE_WALL' && lastId.current ? { after: lastId.current } : {};
      const next = await api.state(params);
      failures.current = 0;
      setOffline(false);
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
      if (failures.current >= 3) setOffline(true);
      throw error;
    }
  }, [api, state, onInvalidKey]);

  usePolling(poll, POLL_MS, { pauseWhenHidden: false });

  if (!state) return <ScreenShell><LoadingState label={`Conectando pantalla ${code}…`} minHeight="100vh" /></ScreenShell>;

  return (
    <ScreenShell offline={offline}>
      {state.kind === 'COLLECTIVE_WALL' ? (
        <WallView state={state} items={items} freshIds={freshIds} />
      ) : (
        <SceneView state={state} clockOffset={clockOffset} />
      )}
    </ScreenShell>
  );
}

function ScreenShell({ children, offline = false }) {
  const [showControls, setShowControls] = useState(false);
  const hideTimer = useRef(null);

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
    <Box onMouseMove={onMove} sx={{ position: 'fixed', inset: 0, overflow: 'hidden', backgroundColor: palette.bg,
      cursor: showControls ? 'default' : 'none', userSelect: 'none' }}>
      {children}
      {offline && (
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', position: 'absolute', top: 16, right: 16,
          px: 2, py: 1, borderRadius: 99, backgroundColor: 'rgba(0,0,0,.6)', border: `1px solid ${palette.border}` }}>
          <StatusDot color={palette.red} size={8} pulse />
          <Typography variant="caption">Sin conexión · reintentando</Typography>
        </Stack>
      )}
      <IconButton aria-label="Pantalla completa" onClick={toggleFullscreen}
        sx={{ position: 'absolute', bottom: 16, right: 16, opacity: showControls ? 1 : 0, transition: 'opacity 300ms',
          backgroundColor: 'rgba(255,255,255,.08)' }}>
        <FullscreenRoundedIcon />
      </IconButton>
    </Box>
  );
}

function ScreenSetup({ code }) {
  return (
    <ScreenShell>
      <Stack spacing={3} sx={{ justifyContent: 'center', height: '100%', px: '8vw' }}>
        <BrandLine />
        <Typography sx={{ fontSize: 'clamp(2rem, 4vw, 4rem)', lineHeight: 1.1 }}>Pantalla {code} sin configurar</Typography>
        <Typography color="text.secondary" sx={{ fontSize: 'clamp(1rem, 1.6vw, 1.6rem)', maxWidth: '60vw' }}>
          Abre esta pantalla con la URL que incluye su API key (<code>/screen/{code}?key=…</code>). La key se genera en
          Django Admin → Pantallas, y queda guardada en este navegador.
        </Typography>
      </Stack>
    </ScreenShell>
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
