import { formatDateTime, formatTime } from '../../utils/format';

/**
 * Etapa del evento según sus fechas y la hora del servidor. No depende de la conexión:
 * "En curso" significa que el evento está entre su inicio y su fin, no que la API responda.
 * `key`: PREP | LIVE | DONE | INACTIVE.
 */
export function eventStage(event, serverTime) {
  if (!event.is_active) return { key: 'INACTIVE', tone: 'neutral', label: 'Evento inactivo', note: 'Actívalo en Django Admin para operar' };
  const now = new Date(serverTime).getTime();
  if (event.starts_at && now < new Date(event.starts_at).getTime()) {
    return { key: 'PREP', tone: 'info', label: 'Preparación', note: `Abre el ${formatDateTime(event.starts_at)}` };
  }
  if (event.ends_at && now > new Date(event.ends_at).getTime()) {
    return { key: 'DONE', tone: 'neutral', label: 'Finalizado', note: `Cerró el ${formatDateTime(event.ends_at)}` };
  }
  return { key: 'LIVE', tone: 'success', label: 'En curso', note: event.ends_at ? `Hasta las ${formatTime(event.ends_at)}` : null, live: true };
}
