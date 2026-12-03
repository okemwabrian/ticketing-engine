import axios, { AxiosError } from 'axios';
import type { ApiErrorResponse } from '../types/api';

export const TOKEN_STORAGE_KEY = 'eventpulse_jwt_token';

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export class ApiError extends Error {
  public readonly status: number;
  public readonly error: string;
  public readonly path?: string;
  public readonly isConflict: boolean;

  constructor(status: number, error: string, message: string, path?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.error = error;
    this.path = path;
    this.isConflict = status === 409;
  }
}

export const apiClient = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<Partial<ApiErrorResponse>>) => {
    const status = error.response?.status ?? 0;
    const payload = error.response?.data;

    if (status === 401) {
      window.dispatchEvent(new CustomEvent('eventpulse:unauthorized'));
    }

    const message =
      payload?.message ||
      (status === 409
        ? 'Seat lock contention: another concurrent request acquired this seat first.'
        : status === 403
          ? 'Access denied: insufficient permissions for this action.'
          : status === 401
            ? 'Authentication required. Please sign in again.'
            : status === 0
              ? 'Network error: unable to reach EventPulse API server.'
              : error.message || 'An unexpected error occurred.');

    const errCode = payload?.error || error.code || `HTTP_${status || 'NETWORK'}`;

    return Promise.reject(new ApiError(status, errCode, message, payload?.path));
  },
);

export function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `ep-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}
