import { describe, expect, it } from 'vitest';
import { connectionState } from './labels';
import { buildEquipmentModel, severityOf } from './equipmentModel';

const NOW = Date.parse('2027-01-20T12:00:00Z');
const ago = (s) => new Date(NOW - s * 1000).toISOString();

describe('connectionState', () => {
  it('distingue inactivo, nunca visto y fuera de línea', () => {
    expect(connectionState({ online: true, lastSeenAt: ago(1), isActive: false, serverNow: NOW })).toBe('INACTIVE');
    expect(connectionState({ online: false, lastSeenAt: null, serverNow: NOW })).toBe('NEVER');
    expect(connectionState({ online: false, lastSeenAt: ago(500), serverNow: NOW })).toBe('OFFLINE');
  });

  it('marca inestable un equipo en línea con latido atrasado', () => {
    expect(connectionState({ online: true, lastSeenAt: ago(10), serverNow: NOW })).toBe('ONLINE');
    expect(connectionState({ online: true, lastSeenAt: ago(80), serverNow: NOW })).toBe('UNSTABLE');
  });

  it('usa un umbral más corto para pantallas', () => {
    expect(connectionState({ online: true, lastSeenAt: ago(30), serverNow: NOW })).toBe('ONLINE');
    expect(connectionState({ online: true, lastSeenAt: ago(30), serverNow: NOW, kind: 'screen' })).toBe('UNSTABLE');
  });
});

describe('buildEquipmentModel', () => {
  const data = {
    stations: [
      { code: 'M01', name: 'Registro', is_active: true, devices: [
        { code: 'esp-1', online: true, last_seen_at: ago(5), is_active: true },
        { code: 'esp-2', online: false, last_seen_at: ago(900), is_active: true },
      ] },
      { code: 'M02', name: 'Diagnóstico', is_active: true, devices: [] },
      { code: 'M03', name: 'Reto', is_active: false, devices: [
        { code: 'esp-3', online: false, last_seen_at: null, is_active: true },
      ] },
    ],
    screens: [
      { code: 'wall-main', name: 'Muro', station: 'M04', online: true, last_seen_at: ago(3), is_active: true },
      { code: 'scene', name: 'Escena', station: 'M03', online: false, last_seen_at: null, is_active: true },
    ],
  };
  const model = buildEquipmentModel(data, NOW);

  it('toma el peor estado de los equipos activos para la estación', () => {
    expect(model.stations.map((s) => s.state)).toEqual(['OFFLINE', 'UNCONFIGURED', 'INACTIVE']);
    expect(model.stations[2].devices[0].state).toBe('INACTIVE');
  });

  it('resume solo equipos y pantallas activos', () => {
    expect(model.summary).toEqual({ devices: 2, devicesUp: 1, devicesDown: 1, unstable: 0, screens: 2, screensUp: 1 });
  });

  it('lista incidencias sin incluir estaciones inactivas, lo crítico primero', () => {
    expect(model.incidents.map((i) => [i.target, i.state, i.severity])).toEqual([
      ['esp-2', 'OFFLINE', 'critical'],
      ['Escena', 'NEVER', 'critical'],
      ['Diagnóstico', 'UNCONFIGURED', 'warning'],
    ]);
  });

  it('baja la severidad durante la preparación del evento', () => {
    const prep = buildEquipmentModel(data, NOW, 'PREP');
    expect(prep.incidents.map((i) => i.severity)).toEqual(['warning', 'warning', 'info']);
  });
});

describe('severityOf', () => {
  it('trata la etapa desconocida como evento en curso', () => {
    expect(severityOf('OFFLINE', undefined)).toBe('critical');
    expect(severityOf('UNSTABLE', 'LIVE')).toBe('warning');
    expect(severityOf('OFFLINE', 'DONE')).toBe('warning');
  });
});
