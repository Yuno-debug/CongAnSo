import React, { createContext, useContext, useEffect, useState } from 'react';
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

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<OfficerProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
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
    setToken(res.token);
    setUser(res.user);
    await saveSecureItem(TOKEN_KEY, res.token);
    await saveSecureItem(USER_KEY, JSON.stringify(res.user));
  };

  const logout = async () => {
    setToken(null);
    setUser(null);
    await deleteSecureItem(TOKEN_KEY);
    await deleteSecureItem(USER_KEY);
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
