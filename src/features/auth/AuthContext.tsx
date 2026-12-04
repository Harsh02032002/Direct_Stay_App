import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { AdminSession } from '../../types/pms';
import { ApiEnvironment, DEFAULT_API_ENV } from '../../config/env';
import { authStorageService } from '../../services/auth.service';
import { apiClientConfig, apiRequest, ApiError } from '../../data/apiClient';
import { queryClient } from '../../data/queryClient';

interface AuthContextValue {
  session: AdminSession | null;
  apiEnv: ApiEnvironment;
  hydrating: boolean;
  setApiEnv: (env: ApiEnvironment) => Promise<void>;
  login: (username: string, password: string, portalMode?: string) => Promise<AdminSession>;
  logout: () => Promise<void>;
  sessionExpiredMessage: string | null;
  clearExpiredMessage: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AdminSession | null>(null);
  const [apiEnv, setApiEnvState] = useState<ApiEnvironment>(DEFAULT_API_ENV);
  const [hydrating, setHydrating] = useState(true);
  const [sessionExpiredMessage, setSessionExpiredMessage] = useState<string | null>(null);

  const handleForcedLogout = useCallback(async (message?: string) => {
    apiClientConfig.setSession(null);
    setSession(null);
    queryClient.clear();
    await authStorageService.clearSession();
    if (message) setSessionExpiredMessage(message);
  }, []);

  useEffect(() => {
    apiClientConfig.setOnUnauthorized(() => {
      handleForcedLogout('Your session expired. Please sign in again.');
    });
    return () => apiClientConfig.setOnUnauthorized(null);
  }, [handleForcedLogout]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const savedEnv = await authStorageService.loadApiEnv();
        if (!active) return;
        setApiEnvState(savedEnv);
        apiClientConfig.setEnv(savedEnv);

        const savedSession = await authStorageService.loadSession();
        if (!active) return;
        if (savedSession?.token) {
          apiClientConfig.setSession(savedSession);
          // Validate session token with server
          try {
            const check = await apiRequest<{ success: boolean; authenticated: boolean }>(
              '/api/auth/session',
              { timeoutMs: 8000 }
            );
            if (active && check?.authenticated) {
              setSession(savedSession);
            } else if (active) {
              await handleForcedLogout();
            }
          } catch (err: any) {
            if (err instanceof ApiError && err.status === 401) {
              if (active) await handleForcedLogout();
            } else if (active) {
              // Offline fallback: keep session until next request
              setSession(savedSession);
            }
          }
        }
      } finally {
        if (active) setHydrating(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [handleForcedLogout]);

  const setApiEnv = useCallback(async (env: ApiEnvironment) => {
    setApiEnvState(env);
    apiClientConfig.setEnv(env);
    await authStorageService.saveApiEnv(env);
    queryClient.clear();
  }, []);

  const login = useCallback(
    async (username: string, password: string, portalMode = 'admin'): Promise<AdminSession> => {
      setSessionExpiredMessage(null);
      const res = await apiRequest<any>('/api/auth/login', {
        method: 'POST',
        skipAuth: true,
        body: {
          username: username.trim(),
          password,
          portalMode,
          recordAuditLog: true,
        },
      });
      if (!res?.success || !res?.token) {
        throw new Error(res?.error || 'Login failed. Please check credentials.');
      }
      const nextSession: AdminSession = {
        token: res.token,
        role: res.role || 'Admin',
        rawRole: res.rawRole || res.role || 'Admin',
        hotelId: res.hotelId || res.hotel?.id || 'hotel-1',
        username: res.username || username.trim(),
        allowedModules: res.staff?.allowedModules || undefined,
        hotel: res.hotel || null,
        staff: res.staff || null,
      };
      apiClientConfig.setSession(nextSession);
      await authStorageService.saveSession(nextSession);
      queryClient.clear();
      setSession(nextSession);
      return nextSession;
    },
    []
  );

  const logout = useCallback(async () => {
    const currentTok = apiClientConfig.getSession()?.token;
    if (currentTok) {
      try {
        await apiRequest('/api/auth/logout', {
          method: 'POST',
          body: { token: currentTok, recordAuditLog: true },
          timeoutMs: 6000,
        });
      } catch {
        // proceed with local clear even if offline
      }
    }
    await handleForcedLogout();
  }, [handleForcedLogout]);

  return (
    <AuthContext.Provider
      value={{
        session,
        apiEnv,
        hydrating,
        setApiEnv,
        login,
        logout,
        sessionExpiredMessage,
        clearExpiredMessage: () => setSessionExpiredMessage(null),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
