import { formatTime, timeAgo } from '../../utils/format';
import { connectionState } from './labels';

/** Estados que se listan como incidencia en el centro de operaciones. */
export const ATTENTION = ['OFFLINE', 'UNSTABLE', 'NEVER', 'UNCONFIGURED'];

/**
 * Severidad de una incidencia. Un equipo apagado durante la preparación (antes de abrir o ya
 * cerrado el evento) es una advertencia; durante el evento es crítico. Si no se conoce la etapa,
 * se asume el evento en curso: es el caso más exigente.
 */
export function severityOf(state, stage = 'LIVE') {
  const live = stage === 'LIVE' || !stage;
  if (state === 'OFFLINE' || state === 'NEVER') return live ? 'critical' : 'warning';
  if (state === 'UNSTABLE' || state === 'UNCONFIGURED') return live ? 'warning' : 'info';
  return 'info';
}

export const SEVERITY_ORDER = { critical: 0, warning: 1, info: 2 };

/**
 * Deriva, a partir de GET /staff/equipment/ y la hora del servidor, el estado de cada ESP32,
 * estación y pantalla, el resumen superior y la lista de incidencias. Sin efectos: se prueba aparte.
 */
export function buildEquipmentModel(data, now, stage = 'LIVE') {
  const stations = data.stations.map((s) => {
    const devices = s.devices.map((d) => ({
      ...d, state: connectionState({ online: d.online, lastSeenAt: d.last_seen_at, isActive: d.is_active && s.is_active, serverNow: now }),
    }));
    const active = devices.filter((d) => d.state !== 'INACTIVE');
    let state = 'UNCONFIGURED';
    if (!s.is_active) state = 'INACTIVE';
    else if (active.length) {
      // El peor estado de sus equipos activos define el de la estación.
      state = ['OFFLINE', 'NEVER', 'UNSTABLE', 'ONLINE'].find((st) => active.some((d) => d.state === st)) || 'ONLINE';
    } else if (devices.length) state = 'INACTIVE';
    return { ...s, devices, state };
  });
  const screens = data.screens.map((sc) => ({
    ...sc, state: connectionState({ online: sc.online, lastSeenAt: sc.last_seen_at, isActive: sc.is_active, serverNow: now, kind: 'screen' }),
  }));

  const activeDevices = stations.flatMap((s) => s.devices).filter((d) => d.state !== 'INACTIVE');
  const up = activeDevices.filter((d) => d.state === 'ONLINE' || d.state === 'UNSTABLE').length;
  const activeScreens = screens.filter((sc) => sc.state !== 'INACTIVE');

  const incidents = [];
  stations.forEach((s) => {
    if (s.state === 'UNCONFIGURED') {
      incidents.push({ key: `st-${s.code}`, kind: 'station', station: s.code, target: s.name, state: 'UNCONFIGURED',
        detail: 'Estación activa sin ESP32 asignado' });
    }
    s.devices.filter((d) => ATTENTION.includes(d.state)).forEach((d) => incidents.push({
      key: `dev-${d.code}`, kind: 'device', station: s.code, target: d.code, mono: true, state: d.state,
      detail: d.last_seen_at ? `Último reporte ${timeAgo(d.last_seen_at, now)} (${formatTime(d.last_seen_at)})` : 'Nunca ha reportado',
    }));
  });
  screens.filter((sc) => ATTENTION.includes(sc.state)).forEach((sc) => incidents.push({
    key: `scr-${sc.code}`, kind: 'screen', station: sc.station, target: sc.name, state: sc.state,
    detail: sc.last_seen_at ? `Último reporte ${timeAgo(sc.last_seen_at, now)}` : 'Nunca se ha abierto',
  }));

  incidents.forEach((incident) => {
    incident.severity = severityOf(incident.state, stage);
  });
  // Lo crítico primero; dentro de cada severidad se respeta el orden de las estaciones.
  incidents.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);

  return {
    stations, screens, incidents,
    summary: {
      devices: activeDevices.length, devicesUp: up, devicesDown: activeDevices.length - up,
      unstable: activeDevices.filter((d) => d.state === 'UNSTABLE').length,
      screens: activeScreens.length, screensUp: activeScreens.filter((sc) => sc.state === 'ONLINE' || sc.state === 'UNSTABLE').length,
    },
  };
}
