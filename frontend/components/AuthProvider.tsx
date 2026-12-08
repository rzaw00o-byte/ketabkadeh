"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { login as apiLogin, logout as apiLogout, me, register as apiRegister, updateProfile as apiUpdateProfile, type AuthUser, type RegisterPayload, type ProfilePayload } from "@/lib/api/auth";

type AuthCtx = {
  user: AuthUser | null;
  loading: boolean;
  login: (p: { phone: string; password: string }) => Promise<void>;
  register: (p: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (p: ProfilePayload) => Promise<void>;
};

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    me()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(
    async (p: { phone: string; password: string }) => {
      const u = await apiLogin(p);
      setUser(u);
    },
    [],
  );
  const register = useCallback(
    async (p: RegisterPayload) => {
      const u = await apiRegister(p);
      setUser(u);
    },
    [],
  );
  const logout = useCallback(async () => {
    await apiLogout();
    setUser(null);
  }, []);

  const updateProfile = useCallback(async (p: ProfilePayload) => {
    setUser(await apiUpdateProfile(p));
  }, []);

  return <Ctx.Provider value={{ user, loading, login, register, logout, updateProfile }}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
