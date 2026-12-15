import { useCallback, useEffect, useRef } from 'react';

import { useAsync } from '../../hooks/useAsync';
import { usePolling } from '../../hooks/usePolling';
import { useStaffAuth } from './StaffAuth';

/**
 * Carga datos del panel y, si se indica `interval`, los refresca en silencio (sin mostrar el
 * estado de carga). Un 401 cierra la sesión local y lleva al login.
 */
export function useStaffData(fn, deps = [], { interval } = {}) {
  const { handleAuthError } = useStaffAuth();
  const fnRef = useRef(fn);
  // Se declara antes de useAsync para que su efecto corra primero y la carga use la función nueva.
  useEffect(() => {
    fnRef.current = fn;
  });
  const guarded = useCallback(async () => {
    try {
      return await fnRef.current();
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

  usePolling(refresh, interval || 60000, { enabled: Boolean(interval), immediate: false });
  return result;
}
