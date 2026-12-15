import { useEffect, useRef } from 'react';

/**
 * Llama a `fn` cada `interval` ms. Espera a que termine una llamada antes de programar la
 * siguiente (no se encimen si la red está lenta) y, si `pauseWhenHidden`, se detiene mientras
 * la pestaña no está visible. Tras un error espera el doble, hasta 30 s.
 */
export function usePolling(fn, interval, { enabled = true, pauseWhenHidden = true, immediate = true } = {}) {
  const fnRef = useRef(fn);
  useEffect(() => {
    fnRef.current = fn;
  });

  useEffect(() => {
    if (!enabled) return undefined;
    let timer = null;
    let stopped = false;
    let delay = interval;

    const tick = async () => {
      if (stopped) return;
      if (pauseWhenHidden && document.visibilityState === 'hidden') {
        schedule(interval);
        return;
      }
      try {
        await fnRef.current();
        delay = interval;
      } catch {
        delay = Math.min(delay * 2, 30000);
      }
      schedule(delay);
    };
    const schedule = (ms) => {
      if (!stopped) timer = window.setTimeout(tick, ms);
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        window.clearTimeout(timer);
        tick();
      }
    };

    if (immediate) tick();
    else schedule(interval);
    if (pauseWhenHidden) document.addEventListener('visibilitychange', onVisible);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [interval, enabled, pauseWhenHidden, immediate]);
}
