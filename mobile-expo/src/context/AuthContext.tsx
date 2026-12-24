import React, { createContext, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { api, OfficerProfile } from '@/lib/api';
import { deleteSecureItem, getSecureItem, saveSecureItem } from '@/lib/storage';

interface AuthContextValue {
  token: string | null;
  user: OfficerProfile | null;
  loading: boolean;
  login: (username: string, password: string, otp: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  token: null,
  user: null,
  loading: true,
  login: async () => {},
  logout: async () => {},
});

const TOKEN_KEY = 'caxs_officer_token';
const USER_KEY = 'caxs_officer_user';

function readWebInitial<T>(key: string, parseJson = false): T | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.sessionStorage) {
    return null;
  }
  try {
    const val = window.sessionStorage.getItem(key);
    if (!val) return null;
    return (parseJson ? JSON.parse(val) : val) as T;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => readWebInitial<string>(TOKEN_KEY));
  const [user, setUser] = useState<OfficerProfile | null>(() => readWebInitial<OfficerProfile>(USER_KEY, true));
  const [loading, setLoading] = useState(Platform.OS !== 'web');

  useEffect(() => {
    if (Platform.OS === 'web') {
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const savedToken = await getSecureItem(TOKEN_KEY);
        const savedUser = await getSecureItem(USER_KEY);
        if (savedToken && savedUser) {
          setToken(savedToken);
          setUser(JSON.parse(savedUser));
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const login = async (username: string, password: string, otp: string) => {
    const res = await api.login(username, password, otp);
    await saveSecureItem(TOKEN_KEY, res.token);
    await saveSecureItem(USER_KEY, JSON.stringify(res.user));
    setToken(res.token);
    setUser(res.user);
  };

  const logout = async () => {
    await deleteSecureItem(TOKEN_KEY);
    await deleteSecureItem(USER_KEY);
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ token, user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
