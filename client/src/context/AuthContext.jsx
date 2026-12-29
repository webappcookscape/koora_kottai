import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { adminApi } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(() => {
    try {
      const saved = localStorage.getItem('koorakottai_admin_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('koorakottai_admin_token'));
  const [checking, setChecking] = useState(Boolean(token));

  useEffect(() => {
    if (!token) {
      setChecking(false);
      return;
    }
    adminApi
      .get('/auth/me')
      .then((res) => {
        if (res.data?.success) {
          setAdmin(res.data.data);
          localStorage.setItem('koorakottai_admin_user', JSON.stringify(res.data.data));
        }
      })
      .catch(() => {
        localStorage.removeItem('koorakottai_admin_token');
        localStorage.removeItem('koorakottai_admin_user');
        setToken(null);
        setAdmin(null);
      })
      .finally(() => setChecking(false));
  }, [token]);

  const login = useCallback(async (email, password) => {
    const { data } = await adminApi.post('/auth/login', { email, password });
    const { token: newToken, admin: adminData } = data.data;
    localStorage.setItem('koorakottai_admin_token', newToken);
    localStorage.setItem('koorakottai_admin_user', JSON.stringify(adminData));
    setToken(newToken);
    setAdmin(adminData);
    return adminData;
  }, []);

  const logout = useCallback(async () => {
    try {
      await adminApi.post('/auth/logout');
    } catch {
      // ignore logout error
    }
    localStorage.removeItem('koorakottai_admin_token');
    localStorage.removeItem('koorakottai_admin_user');
    setToken(null);
    setAdmin(null);
  }, []);

  return (
    <AuthContext.Provider value={{ admin, token, checking, isAuthenticated: Boolean(token && admin), login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
