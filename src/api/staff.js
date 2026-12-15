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

const data = (promise) => promise.then((r) => r.data);

export const staffApi = {
  session: () => data(client.get('/staff/session/')),
  login: (username, password) => data(client.post('/staff/session/', { username, password })),
  logout: () => client.delete('/staff/session/'),

  dashboard: () => data(client.get('/staff/dashboard/')),
  equipment: () => data(client.get('/staff/equipment/')),
  interactions: (after) => data(client.get('/staff/interactions/', { params: after ? { after } : {} })),

  participants: (params) => data(client.get('/staff/participants/', { params })),
  accessLink: (id) => data(client.post(`/staff/participants/${id}/access-link/`)),

  feedback: (params) => data(client.get('/staff/feedback/', { params })),
  moderate: (id, status) => data(client.post(`/staff/feedback/${id}/moderate/`, { status })),

  leads: (params) => data(client.get('/staff/leads/', { params })),
  updateLead: (id, status) => data(client.patch(`/staff/leads/${id}/`, { status })),
};
