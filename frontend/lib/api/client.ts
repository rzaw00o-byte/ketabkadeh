import type { ApiErrorBody } from "./types";

const BASE =
  typeof window === "undefined"
    ? (process.env.API_INTERNAL_URL ?? "http://localhost/api/v1")
    : "/api/v1";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fields?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type Options = Omit<RequestInit, "body"> & {
  body?: unknown;
  revalidate?: number | false;
  tags?: string[];
};

async function responseError(res: Response): Promise<ApiError> {
  let err: ApiErrorBody["error"] | undefined;
  try {
    err = ((await res.json()) as ApiErrorBody).error;
  } catch {
    // Non-JSON proxy errors are handled by the fallback message.
  }
  return new ApiError(
    res.status,
    err?.code ?? "unknown_error",
    err?.message ?? "ارتباط با سرور ناموفق بود.",
    err?.fields,
  );
}

let csrfPending: Promise<string> | null = null;

async function fetchCsrfToken(): Promise<string> {
  const res = await fetch(`${BASE}/auth/csrf/`, {
    credentials: "include",
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (!res.ok) throw await responseError(res);
  const data = (await res.json()) as { csrfToken: string };
  return data.csrfToken;
}

// Share simultaneous CSRF requests so the first cookie is not overwritten by a race.
function csrfToken(): Promise<string> {
  if (!csrfPending) {
    csrfPending = fetchCsrfToken().finally(() => { csrfPending = null; });
  }
  return csrfPending;
}

// Concurrent 401 responses share a single refresh request.
let refreshing: Promise<boolean> | null = null;

export function refreshSession(): Promise<boolean> {
  if (!refreshing) {
    refreshing = (async () => {
      const token = await csrfToken();
      const res = await fetch(`${BASE}/auth/refresh/`, {
        method: "POST",
        credentials: "include",
        cache: "no-store",
        headers: { Accept: "application/json", "X-CSRFToken": token },
      });
      if (res.status === 401) {
        await res.text();
        return false;
      }
      if (!res.ok) throw await responseError(res);
      await res.text();
      return true;
    })().finally(() => { refreshing = null; });
  }
  return refreshing;
}

const AUTH_ACTIONS = new Set([
  "/auth/login/", "/auth/register/", "/auth/logout/", "/auth/refresh/", "/auth/csrf/", "/auth/session/",
]);

export async function apiFetch<T>(
  path: string,
  { body, revalidate, tags, headers, ...init }: Options = {},
): Promise<T> {
  const browser = typeof window !== "undefined";
  const method = (init.method ?? "GET").toUpperCase();
  const unsafe = !["GET", "HEAD", "OPTIONS", "TRACE"].includes(method);
  const authAction = AUTH_ACTIONS.has(path);

  // Do not race a session refresh against logout or a new login.
  if (browser && authAction && refreshing) await refreshing.catch(() => false);

  async function send() {
    const requestHeaders = new Headers(headers);
    requestHeaders.set("Accept", "application/json");
    if (body !== undefined) requestHeaders.set("Content-Type", "application/json");
    if (browser && unsafe) requestHeaders.set("X-CSRFToken", await csrfToken());

    return fetch(`${BASE}${path}`, {
      ...init,
      headers: requestHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      credentials: "include",
      next: { revalidate, tags },
    });
  }

  let res = await send();
  // Only retry 401, never network failures or ambiguous write errors.
  if (browser && !authAction && res.status === 401 && !init.signal?.aborted) {
    // Consume the rejected response before refreshing, even if refresh fails.
    const rejected = await responseError(res);
    if (await refreshSession()) res = await send();
    else throw rejected;
  }
  if (!res.ok) throw await responseError(res);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}
