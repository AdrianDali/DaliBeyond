import { createContext, useCallback, useContext, useMemo } from 'react';
import { Navigate } from 'react-router-dom';

import { guestApi } from '../../api/guest';
import { ErrorState, LoadingState } from '../../components/ui';
import { useAsync } from '../../hooks/useAsync';
import { getGuestToken } from '../../utils/storage';
import GuestLayout from './GuestLayout';

const GuestContext = createContext(null);

export function useGuest() {
  const value = useContext(GuestContext);
  if (!value) throw new Error('useGuest debe usarse dentro de GuestProvider');
  return value;
}

/**
 * Carga el contexto del invitado (GET /guest/me/) una vez para todas las pantallas del flujo.
 * Sin token, o con un token vencido o anulado, manda a la página de enlace inválido.
 */
export function GuestProvider({ children }) {
  const hasToken = Boolean(getGuestToken());
  const { data: me, error, loading, reload } = useAsync(() => (hasToken ? guestApi.me() : null), [hasToken]);

  const refresh = useCallback(() => reload(), [reload]);
  const value = useMemo(() => ({ me, refresh }), [me, refresh]);

  if (!hasToken || error?.code === 'INVALID_TOKEN') return <Navigate to="/enlace-invalido" replace />;
  if (!me && loading) {
    return (
      <GuestLayout>
        <LoadingState label="Preparando tu experiencia…" minHeight="70vh" />
      </GuestLayout>
    );
  }
  if (!me && error) {
    return (
      <GuestLayout>
        <ErrorState error={error} onRetry={reload} minHeight="70vh" />
      </GuestLayout>
    );
  }
  return <GuestContext.Provider value={value}>{children}</GuestContext.Provider>;
}
