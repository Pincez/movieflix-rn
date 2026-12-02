import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { Store as SecureStore } from '../utils/secureStore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../services/api';

export interface AuthUser {
  id: string | number;
  email: string;
  display_name: string;
  is_admin?: number;
}

type AuthCtx = {
  currentUser: AuthUser | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<void>;
  signup: (email: string, password: string, displayName?: string) => Promise<void>;
  logout: () => Promise<void>;
  getAuthHeaders: () => Record<string, string>;
};

const AuthContext = createContext<AuthCtx | null>(null);

const TOKEN_KEY = 'movieflix_token';
const USER_KEY = 'movieflix_user';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Restore session on mount
  useEffect(() => {
    (async () => {
      try {
        const [t, u] = await Promise.all([
          SecureStore.getItemAsync(TOKEN_KEY),
          AsyncStorage.getItem(USER_KEY),
        ]);
        if (t && u) {
          setToken(t);
          setCurrentUser(JSON.parse(u));

          // Validate with /api/auth/me
          try {
            const res = await fetch(`${API_URL}/api/auth/me`, {
              headers: { Authorization: `Bearer ${t}` },
            });
            if (res.ok) {
              const data = await res.json();
              if (data.success && data.user) {
                setCurrentUser(data.user);
                await AsyncStorage.setItem(USER_KEY, JSON.stringify(data.user));
              }
            } else if (res.status === 401) {
              // Token expired — clear
              await SecureStore.deleteItemAsync(TOKEN_KEY);
              await AsyncStorage.removeItem(USER_KEY);
              setToken(null);
              setCurrentUser(null);
            }
          } catch {
            // Network error — keep local session
          }
        }
      } catch (e) {
        console.warn('auth restore failed', e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const persist = async (t: string, u: AuthUser) => {
    await SecureStore.setItemAsync(TOKEN_KEY, t);
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(u));
    setToken(t);
    setCurrentUser(u);
  };

  const login = async (email: string, password: string, rememberMe = true) => {
    const res = await fetch(`${API_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, rememberMe }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.error || 'Login failed');
    await persist(data.token, data.user);
  };

  const signup = async (email: string, password: string, displayName?: string) => {
    const res = await fetch(`${API_URL}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, displayName }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.error || 'Signup failed');
    // Signup doesn't return a token — log in right after
    await login(email, password, true);
  };

  const logout = async () => {
    try {
      if (token) {
        await fetch(`${API_URL}/api/auth/logout`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      }
    } catch {
      // ignore
    }
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    await AsyncStorage.removeItem(USER_KEY);
    setToken(null);
    setCurrentUser(null);
  };

  const getAuthHeaders = (): Record<string, string> =>
    token ? { Authorization: `Bearer ${token}` } : {};

  return (
    <AuthContext.Provider value={{ currentUser, token, loading, login, signup, logout, getAuthHeaders }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
