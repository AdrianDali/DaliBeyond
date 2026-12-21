import { createClient } from './client';
import { getGuestToken } from '../utils/storage';

/**
 * API del invitado (docs/api.md §3). El token del enlace se manda siempre en el header
 * `Authorization: Guest <token>`, nunca como query string.
 */
const client = createClient();

client.interceptors.request.use((config) => {
  const token = getGuestToken();
  if (token) config.headers.Authorization = `Guest ${token}`;
  return config;
});

const data = (promise) => promise.then((r) => r.data);

export const guestApi = {
  cube: (code) => data(client.get(`/cubes/${code}/`)),
  registerCube: (code, body) => data(client.post(`/cubes/${code}/`, body)),
  me: () => data(client.get('/guest/me/')),
  questionnaire: (slug) => data(client.get(`/guest/questionnaires/${slug}/`)),
  answer: (slug, question, option) => data(client.put(`/guest/questionnaires/${slug}/answers/${question}/`, { option })),
  complete: (slug) => data(client.post(`/guest/questionnaires/${slug}/complete/`)),
  result: (slug) => data(client.get(`/guest/questionnaires/${slug}/result/`)),
  sendResult: (slug) => data(client.post(`/guest/questionnaires/${slug}/result/send/`)),
  createLead: (body) => client.post('/guest/leads/', body).then((r) => ({ ...r.data, created: r.status === 201 })),
  feedback: () => data(client.get('/guest/feedback/')),
  sendFeedback: (body) => data(client.post('/guest/feedback/', body)),
};
