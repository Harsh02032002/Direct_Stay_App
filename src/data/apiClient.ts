import { getApiBaseUrl, ApiEnvironment, DEFAULT_API_ENV } from '../config/env';
import { AdminSession } from '../types/pms';

export class ApiError extends Error {
  status: number;
  code?: string;
  payload?: any;
  constructor(message: string, status = 0, payload?: any) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.payload = payload;
    this.code = payload?.code || payload?.blockType;
  }
}

let activeSession: AdminSession | null = null;
let activeEnv: ApiEnvironment = DEFAULT_API_ENV;
let onUnauthorizedCallback: (() => void) | null = null;

export const apiClientConfig = {
  setSession(session: AdminSession | null) {
    activeSession = session;
  },
  getSession(): AdminSession | null {
    return activeSession;
  },
  setEnv(env: ApiEnvironment) {
    activeEnv = env;
  },
  getEnv(): ApiEnvironment {
    return activeEnv;
  },
  getBaseUrl(): string {
    return getApiBaseUrl(activeEnv);
  },
  setOnUnauthorized(cb: (() => void) | null) {
    onUnauthorizedCallback = cb;
  },
};

export function makeIdempotencyKey(scope: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `mob_${scope}_${Date.now()}_${rand}`;
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: any;
  headers?: Record<string, string>;
  idempotencyKey?: string;
  timeoutMs?: number;
  skipAuth?: boolean;
  hotelIdOverride?: string;
}

export async function apiRequest<T = any>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const {
    method = 'GET',
    body,
    headers = {},
    idempotencyKey,
    timeoutMs = 25000,
    skipAuth = false,
    hotelIdOverride,
  } = options;

  const baseUrl = apiClientConfig.getBaseUrl().replace(/\/+$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${baseUrl}${cleanPath}`;

  const reqHeaders: Record<string, string> = {
    Accept: 'application/json',
    ...headers,
  };

  if (body !== undefined && !(body instanceof FormData)) {
    reqHeaders['Content-Type'] = 'application/json';
  }

  const sess = activeSession;
  if (!skipAuth && sess?.token) {
    reqHeaders['Authorization'] = `Bearer ${sess.token}`;
    reqHeaders['x-session-token'] = sess.token;
    const effectiveHotelId = hotelIdOverride || sess.hotelId;
    if (effectiveHotelId) {
      reqHeaders['x-hotel-id'] = effectiveHotelId;
      reqHeaders['x-target-hotel-id'] = effectiveHotelId;
    }
    if (sess.role) {
      reqHeaders['x-user-role'] = sess.role;
    }
    if (sess.username) {
      reqHeaders['x-user-name'] = sess.username;
    }
  }

  if (idempotencyKey) {
    reqHeaders['x-idempotency-key'] = idempotencyKey;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      method,
      headers: reqHeaders,
      body:
        body === undefined
          ? undefined
          : body instanceof FormData
          ? body
          : JSON.stringify(body),
      signal: controller.signal,
    });

    const rawText = await res.text();
    let parsed: any = null;
    if (rawText) {
      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = { raw: rawText };
      }
    }

    if (res.status === 401 && !skipAuth) {
      if (onUnauthorizedCallback) {
        onUnauthorizedCallback();
      }
      throw new ApiError(
        parsed?.error || 'Session expired. Please sign in again.',
        401,
        parsed
      );
    }

    if (!res.ok) {
      throw new ApiError(
        parsed?.error || parsed?.message || `Request failed (${res.status})`,
        res.status,
        parsed
      );
    }

    if (parsed && parsed.success === false && parsed.error) {
      throw new ApiError(parsed.error, res.status, parsed);
    }

    return parsed as T;
  } catch (err: any) {
    if (err instanceof ApiError) throw err;
    if (err?.name === 'AbortError') {
      throw new ApiError('Request timed out. Check your internet connection.', 408);
    }
    throw new ApiError(
      err?.message || 'Unable to reach DirectStay server. Please try again.',
      0
    );
  } finally {
    clearTimeout(timer);
  }
}

export function resolveMediaUrl(url?: string): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  const base = apiClientConfig.getBaseUrl().replace(/\/+$/, '');
  return `${base}${url.startsWith('/') ? url : `/${url}`}`;
}
