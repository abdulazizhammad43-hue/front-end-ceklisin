'use client';

export const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
const TOKEN_KEY = 'authToken';

export const getAuthToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
};

export const setAuthToken = (token: string) => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(TOKEN_KEY, token);
};

export const clearAuthToken = () => {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(TOKEN_KEY);
};

const authHeaders = () => {
  const token = getAuthToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

type ApiFetchOptions = RequestInit & { skipAuth?: boolean };

export async function apiFetch(path: string, options: ApiFetchOptions = {}) {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };
  if (!headers['Content-Type'] && options.body) {
    headers['Content-Type'] = 'application/json';
  }
  if (!options.skipAuth) Object.assign(headers, authHeaders());

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });
  return res;
}

export async function apiLogin(email: string, password: string) {
  const res = await apiFetch('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
    skipAuth: true,
  });
  if (!res.ok) throw new Error('Login failed');
  const data = await res.json();
  if (data?.token) setAuthToken(data.token);
  return data;
}

export async function apiLogout() {
  clearAuthToken();
  try {
    await apiFetch('/auth/logout', { method: 'POST' });
  } catch {
    // ignore logout errors
  }
}
