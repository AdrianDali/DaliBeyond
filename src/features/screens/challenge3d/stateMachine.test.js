import { describe, expect, it } from 'vitest';

import { RETURN_MS, START_SEQUENCE_MS, sceneMaterial } from './config';
import { activeStep, BOOT_MS, COMPLETE_MS, deriveChallengeState } from './stateMachine';

const T = Date.parse('2027-01-20T12:00:00Z');
const scene = (startOffset, duration = 30000) => ({
  scene: { code: 'challenge-pet', name: 'PET', duration_seconds: duration / 1000, config: {} },
  started_at: new Date(T + startOffset).toISOString(),
  ends_at: new Date(T + startOffset + duration).toISOString(),
});

describe('deriveChallengeState', () => {
  it('arranca en BOOT y pasa a IDLE', () => {
    expect(deriveChallengeState({ current: null, now: T, mountedAt: T }).key).toBe('BOOT');
    expect(deriveChallengeState({ current: null, now: T + BOOT_MS, mountedAt: T }).key).toBe('IDLE');
  });

  it('la secuencia de inicio ocurre dentro del tiempo de la escena', () => {
    const current = scene(-500);
    const s = deriveChallengeState({ current, now: T, mountedAt: T - 60000 });
    expect(s.key).toBe('CHALLENGE_START');
    expect(deriveChallengeState({ current, now: T + START_SEQUENCE_MS, mountedAt: 0 }).key).toBe('SCENE_ACTIVE');
  });

  it('calcula el progreso con las horas del servidor', () => {
    const s = deriveChallengeState({ current: scene(-15000), now: T, mountedAt: 0 });
    expect(s.key).toBe('SCENE_ACTIVE');
    expect(s.progress).toBeCloseTo(0.5);
  });

  it('una pantalla recargada a media escena no repite el arranque', () => {
    const s = deriveChallengeState({ current: scene(-10000), now: T, mountedAt: T });
    expect(s.key).toBe('SCENE_ACTIVE');
  });

  it('el mismo estado recibido dos veces da el mismo resultado (idempotente)', () => {
    const input = { current: scene(-4000), now: T, mountedAt: 0 };
    expect(deriveChallengeState(input)).toEqual(deriveChallengeState({ ...input }));
  });

  it('cierra y regresa a la espera tras el fin de la escena', () => {
    const end = T;
    expect(deriveChallengeState({ current: scene(-30000), now: T + 100, mountedAt: 0 }).key).toBe('CHALLENGE_COMPLETE');
    expect(deriveChallengeState({ current: null, lastEndsAt: end, now: T + 1000, mountedAt: 0 }).key).toBe('CHALLENGE_COMPLETE');
    expect(deriveChallengeState({ current: null, lastEndsAt: end, now: T + COMPLETE_MS + 10, mountedAt: 0 }).key).toBe('RETURN_TO_IDLE');
    expect(deriveChallengeState({ current: null, lastEndsAt: end, now: T + COMPLETE_MS + RETURN_MS + 10, mountedAt: 0 }).key).toBe('IDLE');
  });

  it('sin conexión muestra reconexión, nunca una participación', () => {
    expect(deriveChallengeState({ current: scene(-1000), offline: true, now: T }).key).toBe('RECONNECTING');
    expect(deriveChallengeState({ current: null, offline: true, now: T }).key).toBe('RECONNECTING');
  });

  it('una escena nueva interrumpe el cierre de la anterior', () => {
    const s = deriveChallengeState({ current: scene(-200), lastEndsAt: T - 1000, now: T, mountedAt: 0 });
    expect(s.key).toBe('CHALLENGE_START');
  });
});

describe('activeStep', () => {
  it('resalta el botón tras el reconocimiento y la experiencia durante la escena', () => {
    expect(activeStep('IDLE')).toBe(-1);
    expect(activeStep('READY')).toBe(1);
    expect(activeStep('SCENE_ACTIVE')).toBe(2);
  });
});

describe('sceneMaterial', () => {
  it('usa el material configurado o lo deduce del código', () => {
    expect(sceneMaterial({ code: 'x', config: { material: 'vidrio' } })).toBe('vidrio');
    expect(sceneMaterial({ code: 'challenge-carton', config: {} })).toBe('carton');
    expect(sceneMaterial({ code: 'challenge-otro', config: {} })).toBe('reciclado');
    expect(sceneMaterial({ code: 'x', config: { material: 'inexistente' } })).toBe('reciclado');
  });
});
