import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';

import { staffApi } from '../../api/staff';
import { LoadingState } from '../../components/ui';

const StaffAuthContext = createContext(null);

export function useStaffAuth() {
  const value = useContext(StaffAuthContext);
  if (!value) throw new Error('useStaffAuth debe usarse dentro de StaffAuthProvider');
  return value;
}

/** Sesión del panel: usa los mismos usuarios de Django Admin (con `is_staff`). */
export function StaffAuthProvider({ children }) {
  const [state, setState] = useState({ checked: false, user: null });

  // GET /staff/session/ dice si hay sesión y, además, entrega la cookie CSRF.
  const check = useCallback(() => staffApi.session()
    .then((session) => setState({ checked: true, user: session.authenticated ? session.user : null }))
    .catch(() => setState({ checked: true, user: null })), []);

  useEffect(() => {
    let active = true;
    staffApi.session()
      .then((session) => active && setState({ checked: true, user: session.authenticated ? session.user : null }))
      .catch(() => active && setState({ checked: true, user: null }));
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (username, password) => {
    const session = await staffApi.login(username, password);
    setState({ checked: true, user: session.user });
    return session.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await staffApi.logout();
    } finally {
      setState({ checked: true, user: null });
      await check(); // nueva cookie CSRF para el siguiente login
    }
  }, [check]);

  /** Si una llamada responde 401, la sesión expiró: se limpia y RequireStaff manda al login. */
  const handleAuthError = useCallback((error) => {
    if (error?.code === 'NOT_AUTHENTICATED') setState({ checked: true, user: null });
  }, []);

  const value = useMemo(() => ({ ...state, login, logout, handleAuthError }), [state, login, logout, handleAuthError]);
  return <StaffAuthContext.Provider value={value}>{children}</StaffAuthContext.Provider>;
}

export function RequireStaff({ children }) {
  const { checked, user } = useStaffAuth();
  const location = useLocation();
  if (!checked) return <LoadingState minHeight="100vh" />;
  if (!user) return <Navigate to={`/staff/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  return children;
}
