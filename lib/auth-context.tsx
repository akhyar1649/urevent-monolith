"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { apiRequest } from "./api-client";
import type { Role, User } from "./types";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  refresh: () => Promise<User | null>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const result = await apiRequest<{ user: User }>("/auth/me", { retryOnUnauthorized: false, redirectOnUnauthorized: false });
      setUser(result.user);
      return result.user;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    const handle = window.setTimeout(() => { void refresh().finally(() => setLoading(false)); }, 0);
    const handleUnauthorized = () => setUser(null);
    window.addEventListener("urevent:unauthorized", handleUnauthorized);
    return () => { window.clearTimeout(handle); window.removeEventListener("urevent:unauthorized", handleUnauthorized); };
  }, [refresh]);

  const logout = useCallback(async () => {
    try {
      await apiRequest("/auth/logout", { method: "POST", retryOnUnauthorized: false, redirectOnUnauthorized: false });
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo(() => ({ user, loading, refresh, logout }), [loading, logout, refresh, user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}

export function roleHome(role: Role) {
  if (role === "ADMIN") return "/admin";
  if (role === "ORGANIZER") return "/organizer";
  if (role === "STAFF") return "/organizer/check-in";
  return "/events";
}

export function safeNextPath(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return null;
  return value;
}
