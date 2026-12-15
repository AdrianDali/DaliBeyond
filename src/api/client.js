import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_URL || '/api/v1';

/**
 * Error de la API con el formato del contrato (docs/api.md §7):
 * {"error": {"code": "MISSING_ANSWERS", "message": "…", "details": {...}}}
 * El front decide siempre con `code`; `message` está en español y se puede mostrar.
 */
export class ApiError extends Error {
  constructor({ status = 0, code = 'NETWORK_ERROR', message, details = null, retryAfter = null }) {
    super(message || 'No pudimos conectarnos. Revisa tu conexión e intenta de nuevo.');
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.retryAfter = retryAfter;
  }
}

export function toApiError(error) {
  if (error instanceof ApiError) return error;
  const response = error?.response;
  if (!response) {
    return new ApiError({ code: error?.code === 'ECONNABORTED' ? 'TIMEOUT' : 'NETWORK_ERROR' });
  }
  const body = response.data?.error;
  return new ApiError({
    status: response.status,
    code: body?.code || (response.status >= 500 ? 'SERVER_ERROR' : 'ERROR'),
    message: body?.message || (response.status >= 500 ? 'Algo falló de nuestro lado. Intenta de nuevo.' : undefined),
    details: body?.details || null,
    retryAfter: Number(response.headers?.['retry-after']) || null,
  });
}

/** Crea una instancia de axios que siempre rechaza con ApiError. */
export function createClient(config = {}) {
  const instance = axios.create({ baseURL: API_URL, timeout: 15000, ...config });
  instance.interceptors.response.use((r) => r, (error) => Promise.reject(toApiError(error)));
  return instance;
}

/** Primer mensaje de validación de un campo (`details` de VALIDATION_ERROR). */
export function fieldError(error, field) {
  const value = error?.details?.[field];
  return Array.isArray(value) ? value[0] : value || '';
}
