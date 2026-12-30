import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authService } from '../services/dataService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('roadeye_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('roadeye_token'));
  const [loading, setLoading] = useState(true);

  const persistAuth = useCallback((nextToken, nextUser) => {
    setToken(nextToken);
    setUser(nextUser);
    if (nextToken && nextUser) {
      localStorage.setItem('roadeye_token', nextToken);
      localStorage.setItem('roadeye_user', JSON.stringify(nextUser));
    } else {
      localStorage.removeItem('roadeye_token');
      localStorage.removeItem('roadeye_user');
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function verify() {
      if (!token) {
        if (active) setLoading(false);
        return;
      }
      try {
        const res = await authService.getMe();
        if (active) {
          setUser(res.user);
          localStorage.setItem('roadeye_user', JSON.stringify(res.user));
        }
      } catch {
        if (active) persistAuth(null, null);
      } finally {
        if (active) setLoading(false);
      }
    }
    verify();
    return () => {
      active = false;
    };
  }, [token, persistAuth]);

  const login = useCallback(
    async (email, password) => {
      const res = await authService.login(email, password);
      persistAuth(res.token, res.user);
      return res.user;
    },
    [persistAuth]
  );

  const register = useCallback(
    async (payload) => {
      const res = await authService.register(payload);
      persistAuth(res.token, res.user);
      return res.user;
    },
    [persistAuth]
  );

  const logout = useCallback(() => {
    persistAuth(null, null);
  }, [persistAuth]);

  const refreshUser = useCallback((updated) => {
    setUser(updated);
    localStorage.setItem('roadeye_user', JSON.stringify(updated));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        isAdmin: user?.role === 'admin',
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
