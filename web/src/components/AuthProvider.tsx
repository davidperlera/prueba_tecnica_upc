"use client";

import { createContext, use, useCallback, useMemo, useSyncExternalStore } from "react";
import { ApiError, loginRequest } from "@/lib/api";
import {
  clearSession,
  decodeToken,
  getServerSessionSnapshot,
  getSessionSnapshot,
  onSessionChange,
  saveSession,
  type Role,
  type SessionUser,
} from "@/lib/session";

interface AuthContextValue {
  /** false mientras no se ha leído localStorage (render del servidor e hidratación). */
  ready: boolean;
  user: SessionUser | null;
  role: Role | null;
  isAdmin: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * La sesión vive en localStorage, que solo existe en el navegador. Se lee con
 * useSyncExternalStore: en el servidor y durante la hidratación el snapshot es `undefined`
 * ("todavía no se sabe"), y en el navegador es la sesión real. Así no hay desajustes de
 * hidratación ni renders interrumpidos, y el estado se actualiza solo cuando la sesión cambia
 * (login, logout, 401 del cliente API u otra pestaña).
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const session = useSyncExternalStore(
    onSessionChange,
    getSessionSnapshot,
    getServerSessionSnapshot,
  );

  const login = useCallback(async (username: string, password: string) => {
    const { accessToken } = await loginRequest(username, password);
    const decoded = decodeToken(accessToken);
    if (!decoded) throw new ApiError(0, ["El token recibido no es válido"]);
    saveSession({ token: accessToken, user: decoded });
  }, []);

  const logout = useCallback(() => clearSession(), []);

  const value = useMemo<AuthContextValue>(() => {
    const user = session?.user ?? null;
    return {
      ready: session !== undefined,
      user,
      role: user?.role ?? null,
      isAdmin: user?.role === "admin",
      login,
      logout,
    };
  }, [session, login, logout]);

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthContextValue {
  const ctx = use(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de <AuthProvider>");
  return ctx;
}
