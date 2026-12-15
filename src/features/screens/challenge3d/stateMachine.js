import { RETURN_MS, START_SEQUENCE_MS } from './config';

/**
 * Máquina de estados visual de Beyond Challenge.
 *
 * Es una función pura del estado real: lo que entrega `GET /screens/me/state/` (escena en curso,
 * inicio y fin dictados por el servidor), si la pantalla perdió conexión y el reloj corregido con
 * la hora del servidor. Por eso es idempotente: recargar, recibir el mismo estado dos veces o
 * reconectarse produce el mismo resultado, y nunca muestra una participación que no ocurrió.
 *
 * Estados reales hoy:
 *   BOOT → IDLE → CHALLENGE_START → SCENE_ACTIVE → CHALLENGE_COMPLETE → RETURN_TO_IDLE → IDLE
 *   RECONNECTING (sin conexión, la vista conserva lo último)
 *
 * Estados que requieren un evento nuevo del backend (solo visibles en el laboratorio de desarrollo):
 *   NFC_DETECTED, PARTICIPANT_RECOGNIZED, READY — el servidor no avisa a la pantalla cuando alguien
 *   acerca su cubo a M03; solo cuando la escena arranca (cubo + botón).
 */

export const BOOT_MS = 1400;
/** Cierre visible tras terminar la escena; después la vista regresa a la espera. */
export const COMPLETE_MS = 4200;

export const REAL_STATES = ['BOOT', 'IDLE', 'CHALLENGE_START', 'SCENE_ACTIVE', 'CHALLENGE_COMPLETE', 'RETURN_TO_IDLE', 'RECONNECTING'];
export const LAB_ONLY_STATES = ['NFC_DETECTED', 'PARTICIPANT_RECOGNIZED', 'READY', 'OFFLINE'];

/**
 * @param {object} input
 * @param {object|null} input.current   escena en curso según el servidor
 * @param {number|null} input.lastEndsAt ends_at (ms) de la última escena vista, para el cierre
 * @param {boolean} input.offline       la pantalla perdió conexión
 * @param {number} input.now            hora actual corregida con la del servidor (ms)
 * @param {number} input.mountedAt      cuándo se montó la vista (ms)
 * @returns {{ key: string, since: number, progress: number, sceneId: string|null }}
 */
export function deriveChallengeState({ current, lastEndsAt = null, offline = false, now, mountedAt = now }) {
  if (offline) return { key: 'RECONNECTING', since: now, progress: 0, sceneId: current?.started_at ?? null };

  if (current) {
    const start = Date.parse(current.started_at);
    const end = Date.parse(current.ends_at);
    const sceneId = current.started_at;
    if (now >= end) return { key: 'CHALLENGE_COMPLETE', since: end, progress: 1, sceneId };
    const progress = Math.min(1, Math.max(0, (now - start) / (end - start || 1)));
    if (now < start + START_SEQUENCE_MS) return { key: 'CHALLENGE_START', since: start, progress, sceneId };
    return { key: 'SCENE_ACTIVE', since: start + START_SEQUENCE_MS, progress, sceneId };
  }

  if (lastEndsAt && now < lastEndsAt + COMPLETE_MS) return { key: 'CHALLENGE_COMPLETE', since: lastEndsAt, progress: 1, sceneId: null };
  if (lastEndsAt && now < lastEndsAt + COMPLETE_MS + RETURN_MS) {
    return { key: 'RETURN_TO_IDLE', since: lastEndsAt + COMPLETE_MS, progress: 1, sceneId: null };
  }
  if (now < mountedAt + BOOT_MS) return { key: 'BOOT', since: mountedAt, progress: 0, sceneId: null };
  return { key: 'IDLE', since: mountedAt + BOOT_MS, progress: 0, sceneId: null };
}

/** Paso de las instrucciones que corresponde resaltar en cada estado (0–2), o -1 si ninguno. */
export function activeStep(key) {
  switch (key) {
    case 'NFC_DETECTED':
    case 'PARTICIPANT_RECOGNIZED':
    case 'READY':
      return 1; // cubo reconocido: ahora el botón
    case 'CHALLENGE_START':
    case 'SCENE_ACTIVE':
      return 2;
    default:
      return -1;
  }
}
