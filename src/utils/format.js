const TZ = 'America/Mexico_City';

export function formatNumber(value, options = {}) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  return new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1, ...options }).format(Number(value));
}

export function formatPercent(part, total) {
  if (!total) return '0 %';
  return `${Math.round((part / total) * 100)} %`;
}

export function formatTime(iso) {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('es-MX', { hour: '2-digit', minute: '2-digit', timeZone: TZ }).format(new Date(iso));
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('es-MX', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: TZ,
  }).format(new Date(iso));
}

export function formatDate(iso) {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long', year: 'numeric', timeZone: TZ })
    .format(new Date(iso));
}

/** "hace 3 min", "hace 2 h"… para la última conexión de equipos y la bitácora. */
export function timeAgo(iso, now = Date.now()) {
  if (!iso) return 'nunca';
  const seconds = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (seconds < 45) return 'hace un momento';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `hace ${hours} h`;
  const days = Math.round(hours / 24);
  return `hace ${days} d`;
}

/** "01", "02"… como en los mockups. */
export const pad2 = (n) => String(n).padStart(2, '0');
