const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const TOKEN_KEY = "agri_connect_token";

export const tokenStore = {
  get: (): string | null =>
    typeof window === "undefined" ? null : localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

// NestJS sends `message` as a string, or as an array for validation errors.
export class ApiError extends Error {
  status: number;
  messages: string[];
  constructor(status: number, messages: string[]) {
    super(messages[0] ?? "Request failed");
    this.status = status;
    this.messages = messages;
  }
}

type Options = Omit<RequestInit, "body" | "headers"> & {
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
  headers?: Record<string, string>;
};

// The server's error body has no fixed shape, so `any` is deliberate here.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parse(text: string): any {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export async function api<T>(path: string, opts: Options = {}): Promise<T> {
  const { body, query, headers, ...rest } = opts;

  const qs = query
    ? new URLSearchParams(
        Object.entries(query)
          .filter(([, v]) => v !== undefined && v !== "")
          .map(([k, v]) => [k, String(v)]),
      ).toString()
    : "";

  const token = tokenStore.get();
  const res = await fetch(`${BASE}${path}${qs ? `?${qs}` : ""}`, {
    ...rest,
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  const data = text ? parse(text) : null;

  if (!res.ok) {
    // Token expired or account deactivated: drop it and go to login.
    // Only when we sent a token, so a wrong password on /login doesn't redirect.
    if (res.status === 401 && token) {
      tokenStore.clear();
      if (typeof window !== "undefined") window.location.href = "/login";
    }
    const m = data?.message;
    throw new ApiError(res.status, Array.isArray(m) ? m : [m ?? res.statusText]);
  }

  return data as T;
}
