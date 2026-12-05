import { apiFetch, ApiError } from "./client";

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
  try {
    return await apiFetch<AuthUser>("/auth/me/", { cache: "no-store" });
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return null;
    throw e;
  }
}