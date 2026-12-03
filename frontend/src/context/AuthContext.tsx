import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { TOKEN_STORAGE_KEY } from '../lib/axios';
import { authService } from '../services/authService';
import type { LoginRequest, RegisterRequest, UserProfile } from '../types/api';

interface AuthContextValue {
  user: UserProfile | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (payload: LoginRequest) => Promise<UserProfile>;
  register: (payload: RegisterRequest) => Promise<UserProfile>;
  logout: () => void;
  refreshProfile: () => Promise<UserProfile | null>;
  upgradeSession: (newToken: string) => Promise<UserProfile | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)));

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const refreshProfile = useCallback(async (): Promise<UserProfile | null> => {
    const activeToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!activeToken) {
      setUser(null);
      setIsLoading(false);
      return null;
    }
    try {
      const profile = await authService.getMe();
      setUser(profile);
      return profile;
    } catch {
      logout();
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    if (token) {
      void refreshProfile();
    } else {
      setIsLoading(false);
    }
  }, [token, refreshProfile]);

  useEffect(() => {
    const handleUnauthorized = () => {
      logout();
    };
    window.addEventListener('eventpulse:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('eventpulse:unauthorized', handleUnauthorized);
    };
  }, [logout]);

  const login = useCallback(async (payload: LoginRequest): Promise<UserProfile> => {
    const res = await authService.login(payload);
    const jwt = res.accessToken || res.token;
    if (!jwt) {
      throw new Error('Authentication server did not return a JWT token.');
    }
    localStorage.setItem(TOKEN_STORAGE_KEY, jwt);
    setToken(jwt);
    const profile = await authService.getMe();
    setUser(profile);
    return profile;
  }, []);

  const register = useCallback(async (payload: RegisterRequest): Promise<UserProfile> => {
    const res = await authService.register(payload);
    const jwt = res.accessToken || res.token;
    if (!jwt) {
      throw new Error('Registration succeeded, but no JWT token was returned.');
    }
    localStorage.setItem(TOKEN_STORAGE_KEY, jwt);
    setToken(jwt);
    const profile = await authService.getMe();
    setUser(profile);
    return profile;
  }, []);

  const upgradeSession = useCallback(async (newToken: string): Promise<UserProfile | null> => {
    localStorage.setItem(TOKEN_STORAGE_KEY, newToken);
    setToken(newToken);
    return refreshProfile();
  }, [refreshProfile]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user && token),
        isLoading,
        login,
        register,
        logout,
        refreshProfile,
        upgradeSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
