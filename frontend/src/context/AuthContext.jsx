import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useServices } from './ServicesContext';
import { session } from '../lib/session';

const AuthContext = createContext(null);

/**
 * Holds the logged-in user. On first load, a stored token is exchanged for
 * the current user via /api/auth/me; an invalid token is discarded.
 */
export function AuthProvider({ children, initialUser = null }) {
  const { authApi } = useServices();
  const [user, setUser] = useState(initialUser);
  const [ready, setReady] = useState(Boolean(initialUser) || !session.getToken());

  useEffect(() => {
    if (ready) return;
    let active = true;
    authApi
      .me()
      .then((me) => active && setUser(me))
      .catch(() => session.clear())
      .finally(() => active && setReady(true));
    return () => {
      active = false;
    };
  }, [authApi, ready]);

  const startSession = useCallback(({ token, user: nextUser }) => {
    session.setToken(token);
    setUser(nextUser);
    return nextUser;
  }, []);

  const login = useCallback((credentials) => authApi.login(credentials).then(startSession), [authApi, startSession]);
  const register = useCallback((details) => authApi.register(details).then(startSession), [authApi, startSession]);
  const logout = useCallback(() => {
    session.clear();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, ready, isAdmin: user?.role === 'admin', login, register, logout }),
    [user, ready, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
};
