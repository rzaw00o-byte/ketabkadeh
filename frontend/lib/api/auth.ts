import { apiFetch, ApiError, refreshSession } from "./client";

export type AuthUser = {
  id: number;
  phone: string;
  first_name: string;
  last_name: string;
};

export type RegisterPayload = {
  phone: string;
  password: string;
  first_name?: string;
  last_name?: string;
};

export async function register(payload: RegisterPayload): Promise<AuthUser> {
  return apiFetch<AuthUser>("/auth/register/", { method: "POST", body: payload });
}

export async function login(payload: { phone: string; password: string }): Promise<AuthUser> {
  return apiFetch<AuthUser>("/auth/login/", { method: "POST", body: payload });
}

export async function logout(): Promise<void> {
  await apiFetch("/auth/logout/", { method: "POST" });
}

export async function me(): Promise<AuthUser | null> {
  type SessionState = { user: AuthUser | null; can_refresh: boolean };
  const getSession = () =>
    apiFetch<SessionState>("/auth/session/", { cache: "no-store" });
  const session = await getSession();
  if (session.user || !session.can_refresh) return session.user;
  if (!(await refreshSession())) return null;
  return (await getSession()).user;
}

export type ProfilePayload = Pick<AuthUser, "first_name" | "last_name">;

export function updateProfile(payload: ProfilePayload): Promise<AuthUser> {
  return apiFetch<AuthUser>("/auth/me/", { method: "PATCH", body: payload });
}

export function normalizePhone(value: string): string {
  return value.trim().replace(/[۰-۹٠-٩]/g, (digit) => {
    const code = digit.charCodeAt(0);
    return String(code >= 0x06f0 ? code - 0x06f0 : code - 0x0660);
  });
}

export function authError(error: unknown, fallback: string): string {
  if (!(error instanceof ApiError)) return fallback;
  const fields = Object.values(error.fields ?? {}).flat();
  return fields.length ? fields.join(" — ") : error.message;
}
