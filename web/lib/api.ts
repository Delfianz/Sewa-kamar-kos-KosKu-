import type { ApiErrorDetail } from './types';

export const PUBLIC_API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export const PUBLIC_API_ORIGIN =
  process.env.NEXT_PUBLIC_API_ORIGIN || 'http://localhost:4000';

export const INTERNAL_API_URL =
  process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export class ApiClientError extends Error {
  status: number;
  code: string;
  details: ApiErrorDetail[];

  constructor(status: number, code: string, message: string, details: ApiErrorDetail[] = []) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function parseErrorResponse(res: Response): Promise<ApiClientError> {
  try {
    const json = await res.json();
    if (json?.error) {
      return new ApiClientError(
        res.status,
        json.error.code || 'API_ERROR',
        json.error.message || 'Permintaan gagal',
        json.error.details || [],
      );
    }
  } catch {
    // Abaikan error parse JSON
  }
  return new ApiClientError(res.status, 'API_ERROR', `Terjadi kesalahan (${res.status})`);
}

export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit = {},
  retryOnUnauthorized = true,
): Promise<T> {
  const url = `${PUBLIC_API_URL}${path}`;
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;

  const headers = new Headers(options.headers || {});
  if (!isFormData && options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (
    res.status === 401 &&
    retryOnUnauthorized &&
    !path.startsWith('/auth/login') &&
    !path.startsWith('/auth/refresh') &&
    !path.startsWith('/auth/register')
  ) {
    const refreshRes = await fetch(`${PUBLIC_API_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    });
    if (refreshRes.ok) {
      return apiFetch<T>(path, options, false);
    }
  }

  if (!res.ok) {
    throw await parseErrorResponse(res);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return res.json() as Promise<T>;
}

export async function serverApiFetch<T = unknown>(
  path: string,
  cookieHeader?: string,
): Promise<T> {
  const url = `${INTERNAL_API_URL}${path}`;
  const headers: Record<string, string> = {};
  if (cookieHeader) {
    headers['Cookie'] = cookieHeader;
  }

  const res = await fetch(url, {
    headers,
    cache: 'no-store',
  });

  if (!res.ok) {
    throw await parseErrorResponse(res);
  }

  return res.json() as Promise<T>;
}
