import { createClient } from './client';

/**
 * Panel de staff: sesión de Django (mismos usuarios del Admin) con CSRF. El front y la API deben
 * compartir origen (proxy de Vite en desarrollo, Nginx en producción) para que la cookie viaje.
 */
const client = createClient({
  withCredentials: true,
  xsrfCookieName: 'csrftoken',
  xsrfHeaderName: 'X-CSRFToken',
  withXSRFToken: true,
});

/**
 * Conexión del panel con el servidor (no la de los ESP32). Cada respuesta actualiza este estado:
 * cualquier respuesta HTTP cuenta como "hay servidor"; solo la falta de respuesta o un 5xx cuenta
 * como falla. Se lee con useSyncExternalStore desde el indicador de sincronización.
 */
let connection = { online: true, lastSuccessAt: null, failures: 0 };
const listeners = new Set();

function updateConnection(next) {
  connection = { ...connection, ...next };
  listeners.forEach((listener) => listener());
}

export const staffConnection = {
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getSnapshot: () => connection,
};

client.interceptors.response.use(
  (response) => {
    updateConnection({ online: true, lastSuccessAt: Date.now(), failures: 0 });
    return response;
  },
  (error) => {
    const unreachable = ['NETWORK_ERROR', 'TIMEOUT', 'SERVER_ERROR'].includes(error?.code);
    if (unreachable) {
      const failures = connection.failures + 1;
      updateConnection({ failures, online: failures < 2 });
    } else {
      updateConnection({ online: true, lastSuccessAt: Date.now(), failures: 0 });
    }
    return Promise.reject(error);
  },
);

const data = (promise) => promise.then((r) => r.data);

export const staffApi = {
  session: () => data(client.get('/staff/session/')),
  login: (username, password) => data(client.post('/staff/session/', { username, password })),
  logout: () => client.delete('/staff/session/'),

  dashboard: () => data(client.get('/staff/dashboard/')),
  equipment: () => data(client.get('/staff/equipment/')),
  interactions: (after, filters = {}) => data(client.get('/staff/interactions/', {
    params: { ...(after ? { after } : {}), ...filters },
  })),

  participants: (params) => data(client.get('/staff/participants/', { params })),
  accessLink: (id) => data(client.post(`/staff/participants/${id}/access-link/`)),

  cubeLink: (id) => data(client.post(`/staff/participants/${id}/cube-link/`)),
  logs: (params) => data(client.get('/staff/logs/', { params })),

  feedback: (params) => data(client.get('/staff/feedback/', { params })),
  moderate: (id, status) => data(client.post(`/staff/feedback/${id}/moderate/`, { status })),

  leads: (params) => data(client.get('/staff/leads/', { params })),
  updateLead: (id, status) => data(client.patch(`/staff/leads/${id}/`, { status })),
};
