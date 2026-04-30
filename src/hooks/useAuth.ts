import { useState, useCallback, useEffect } from 'react';
import type { UserRole } from '@/types';
import { api } from '@/lib/api';

interface AuthState {
  isAuthenticated: boolean;
  role: UserRole | null;
  user: { id: string; name: string; username: string; avatar: string; email?: string } | null;
}

const getInitialState = (): AuthState => {
  const stored = localStorage.getItem('auth');
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      return { isAuthenticated: true, role: parsed.role, user: parsed.user };
    } catch { /* ignore */ }
  }
  return { isAuthenticated: false, role: null, user: null };
};

export function useAuth() {
  const [auth, setAuth] = useState<AuthState>(getInitialState);

  const login = useCallback(async (username: string, password: string, role: UserRole): Promise<{ success: boolean; message?: string }> => {
    try {
      const data = await api.post('/auth/login', { username, password, role });
      localStorage.setItem('token', data.access_token);
      const me = await api.get('/auth/me');
      const user = { id: me.id, name: me.name, username: me.username, avatar: me.avatar || '/avatar-default.svg', email: me.email };
      const newState = { isAuthenticated: true, role: me.role as UserRole, user };
      setAuth(newState);
      localStorage.setItem('auth', JSON.stringify({ role: me.role, user }));
      return { success: true };
    } catch (e: any) {
      return { success: false, message: e.message || '登录失败' };
    }
  }, []);

  const logout = useCallback(() => {
    setAuth({ isAuthenticated: false, role: null, user: null });
    localStorage.removeItem('auth');
    localStorage.removeItem('token');
    localStorage.removeItem('rememberMe');
  }, []);

  const hasAccess = useCallback((requiredRole: UserRole | UserRole[]): boolean => {
    if (!auth.isAuthenticated || !auth.role) return false;
    if (auth.role === 'admin') return true;
    if (Array.isArray(requiredRole)) return requiredRole.includes(auth.role);
    return auth.role === requiredRole;
  }, [auth]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token && !auth.isAuthenticated) {
      api.get('/auth/me')
        .then((me) => {
          const user = { id: me.id, name: me.name, username: me.username, avatar: me.avatar || '/avatar-default.svg', email: me.email };
          setAuth({ isAuthenticated: true, role: me.role as UserRole, user });
          localStorage.setItem('auth', JSON.stringify({ role: me.role, user }));
        })
        .catch(() => {
          logout();
        });
    }
  }, []);

  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'auth') {
        if (!e.newValue) {
          setAuth({ isAuthenticated: false, role: null, user: null });
        }
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  return { ...auth, login, logout, hasAccess };
}
