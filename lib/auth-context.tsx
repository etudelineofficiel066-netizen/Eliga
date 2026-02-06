import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from 'react';
import {
  Player,
  getCurrentPlayer,
  loginPlayer,
  logoutPlayer,
  registerPlayer,
  updatePlayer,
} from './storage';

interface AuthContextValue {
  user: Player | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (
    username: string,
    password: string,
    pseudo: string,
    platform: Player['platform'],
    team: string,
    region: string,
    level: Player['level']
  ) => Promise<void>;
  logout: () => Promise<void>;
  update: (updates: Partial<Pick<Player, 'pseudo' | 'platform' | 'team' | 'region' | 'level'>>) => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Player | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadUser = async () => {
    try {
      const player = await getCurrentPlayer();
      setUser(player);
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUser();
  }, []);

  const login = async (username: string, password: string) => {
    const player = await loginPlayer(username, password);
    setUser(player);
  };

  const register = async (
    username: string,
    password: string,
    pseudo: string,
    platform: Player['platform'],
    team: string,
    region: string,
    level: Player['level']
  ) => {
    const player = await registerPlayer(username, password, pseudo, platform, team, region, level);
    setUser(player);
  };

  const logout = async () => {
    await logoutPlayer();
    setUser(null);
  };

  const update = async (updates: Partial<Pick<Player, 'pseudo' | 'platform' | 'team' | 'region' | 'level'>>) => {
    if (!user) return;
    const updated = await updatePlayer(user.id, updates);
    setUser(updated);
  };

  const refresh = async () => {
    await loadUser();
  };

  const value = useMemo(
    () => ({
      user,
      isLoading,
      isAuthenticated: !!user,
      login,
      register,
      logout,
      update,
      refresh,
    }),
    [user, isLoading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
