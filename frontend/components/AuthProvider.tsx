"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { login as apiLogin, logout as apiLogout, me, register as apiRegister, type AuthUser, type RegisterPayload } from "@/lib/api/auth";
import { addServerCart } from "@/lib/api/commerce";
import { readCart, writeCart } from "@/lib/cart";

type AuthCtx = {
  user: AuthUser | null;
  loading: boolean;
  login: (p: { phone: string; password: string }) => Promise<void>;
  register: (p: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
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

  const mergeGuestCart = useCallback(async () => {
    const guest = readCart();
    const ids = Object.keys(guest);
    for (const id of ids) {
      await addServerCart(Number(id), guest[id].qty).catch(() => undefined);
    }
    if (ids.length) writeCart({});
  }, []);

  const login = useCallback(
    async (p: { phone: string; password: string }) => {
      const u = await apiLogin(p);
      setUser(u);
      await mergeGuestCart();
    },
    [mergeGuestCart],
  );
  const register = useCallback(
    async (p: RegisterPayload) => {
      const u = await apiRegister(p);
      setUser(u);
      await mergeGuestCart();
    },
    [mergeGuestCart],
  );
  const logout = useCallback(async () => {
    await apiLogout();
    setUser(null);
  }, []);

  return <Ctx.Provider value={{ user, loading, login, register, logout }}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}