import { createClient } from './client';

/**
 * Estado de una pantalla (docs/api.md §4). Cada pantalla tiene su propia key y consulta cada
 * pocos segundos con If-None-Match: si nada cambió, el backend responde 304 sin cuerpo.
 */
export function createScreenApi(key) {
  const client = createClient({ timeout: 8000, validateStatus: (s) => (s >= 200 && s < 300) || s === 304 });
  let etag = null;

  return {
    /** Devuelve el estado nuevo, o null si no cambió desde la consulta anterior. */
    async state(params = {}) {
      const response = await client.get('/screens/me/state/', {
        params,
        headers: { Authorization: `Screen ${key}`, ...(etag ? { 'If-None-Match': etag } : {}) },
      });
      if (response.status === 304) return null;
      etag = response.headers.etag || null;
      return response.data;
    },
    resetCache() {
      etag = null;
    },
  };
}
