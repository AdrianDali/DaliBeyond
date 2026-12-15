import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { useAsync } from '../../hooks/useAsync';
import { usePolling } from '../../hooks/usePolling';
import { useStaffAuth } from './StaffAuth';

/**
 * Carga datos del panel y, si se indica `interval`, los refresca en silencio (sin estado de carga
 * ni saltos de contenido). Un 401 cierra la sesión local y lleva al login.
 * `updatedAt` es la hora (del navegador) de la última respuesta correcta.
 */
export function useStaffData(fn, deps = [], { interval, paused = false } = {}) {
  const { handleAuthError } = useStaffAuth();
  const fnRef = useRef(fn);
  const [updatedAt, setUpdatedAt] = useState(null);
  // Se declara antes de useAsync para que su efecto corra primero y la carga use la función nueva.
  useEffect(() => {
    fnRef.current = fn;
  });
  const guarded = useCallback(async () => {
    try {
      const value = await fnRef.current();
      setUpdatedAt(Date.now());
      return value;
    } catch (error) {
      handleAuthError(error);
      throw error;
    }
  }, [handleAuthError]);

  const result = useAsync(guarded, deps);
  const { setData } = result;

  const refresh = useCallback(async () => {
    setData(await guarded());
  }, [guarded, setData]);

  usePolling(refresh, interval || 60000, { enabled: Boolean(interval) && !paused, immediate: false });
  return { ...result, updatedAt, refresh };
}

/**
 * Filtros de una página guardados en la URL: sobreviven a recargas, se pueden compartir y
 * el botón "atrás" los respeta. Los valores vacíos se quitan de la URL.
 */
export function useUrlFilters(defaults) {
  const [params, setParams] = useSearchParams();
  const values = Object.fromEntries(Object.entries(defaults).map(([key, fallback]) => {
    const raw = params.get(key);
    if (raw === null) return [key, fallback];
    return [key, typeof fallback === 'number' ? Number(raw) || fallback : raw];
  }));

  const update = useCallback((changes) => {
    setParams((current) => {
      const next = new URLSearchParams(current);
      Object.entries(changes).forEach(([key, value]) => {
        if (value === '' || value === null || value === undefined || value === defaults[key]) next.delete(key);
        else next.set(key, String(value));
      });
      return next;
    }, { replace: true });
    // `defaults` es un literal estable por página.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setParams]);

  return [values, update];
}
