import { status } from '../../theme/tokens';

/**
 * Etiquetas de los estados que manda el backend. Cada una tiene un `tone` semántico
 * (theme/tokens.js → status) y su `color` derivado para gráficas.
 */
const entry = (label, tone, extra = {}) => ({ label, tone, color: status[tone].fg, ...extra });

export const REGISTRATION_STATUS = {
  INVITED: entry('Invitado', 'neutral'),
  CONFIRMED: entry('Confirmó', 'info'),
  CHECKED_IN: entry('Llegó', 'success'),
};

export const LEAD_STATUS = {
  NEW: entry('Nuevo', 'pending', { hint: 'Sin contactar' }),
  CONTACTED: entry('Contactado', 'info', { hint: 'Ya hubo un primer contacto' }),
  QUALIFIED: entry('Calificado', 'success', { hint: 'Hay oportunidad comercial' }),
  CLOSED: entry('Cerrado', 'neutral', { hint: 'Sin seguimiento pendiente' }),
};

export const LEAD_SOURCE = {
  ASSESSMENT_CTA: 'Resultado B27',
  FORM: 'Formulario',
  STATION: 'Monolito',
};

export const FEEDBACK_STATUS = {
  PENDING: entry('Por moderar', 'pending'),
  APPROVED: entry('En el muro', 'success'),
  REJECTED: entry('Rechazado', 'danger'),
};

export const DISPLAY_MODE = {
  ANONYMOUS: 'Anónimo',
  NAME: 'Con su nombre',
  COMPANY: 'Con su empresa',
};

export const INTERACTION_STATUS = {
  OK: entry('Correcta', 'success'),
  REPEATED: entry('Repetida', 'info'),
  UNKNOWN_CREDENTIAL: entry('Cubo desconocido', 'danger'),
  REVOKED_CREDENTIAL: entry('Cubo anulado', 'danger'),
  INACTIVE: entry('Estación inactiva', 'warning'),
  ERROR: entry('Error', 'danger'),
};

/** Acciones de la bitácora (audit.AuditEntry.action). */
export const LOG_ACTION = {
  CUBE_OPENED: 'Abrió el enlace del cubo',
  CUBE_REGISTERED: 'Se registró desde su cubo',
  CUBE_INVALID: 'Código de cubo inválido',
  LINK_OPENED: 'Entró con su enlace privado',
  LINK_INVALID: 'Enlace privado inválido',
  LOGIN: 'Inició sesión',
  LOGIN_FAILED: 'Inicio de sesión fallido',
  LOGOUT: 'Cerró sesión',
  ADMIN_ADD: 'Creó en el Admin',
  ADMIN_CHANGE: 'Modificó en el Admin',
  ADMIN_DELETE: 'Borró en el Admin',
  ACCESS_LINK_ISSUED: 'Generó enlace privado',
  CUBE_LINK_CREATED: 'Creó enlace de cubo',
  FEEDBACK_MODERATED: 'Moderó un comentario',
  LEAD_UPDATED: 'Actualizó un lead',
  SERVER_ERROR: 'Error del servidor',
};

/** Estados de lectura que cuentan como incidencia en el centro de operaciones. */
export const INTERACTION_ISSUES = ['UNKNOWN_CREDENTIAL', 'REVOKED_CREDENTIAL', 'INACTIVE', 'ERROR'];

export const ASSESSMENT_STATUS = {
  IN_PROGRESS: entry('En curso', 'progress'),
  COMPLETED: entry('Completado', 'success'),
};

export const EXPERIENCE_TYPE = {
  WELCOME: 'Bienvenida',
  ASSESSMENT: 'Diagnóstico',
  CHALLENGE: 'Challenge',
  FEEDBACK: 'Participación',
  CONTENT_LINK: 'Contenido',
};

export const MESSAGE_STATUS = {
  PENDING: entry('En cola', 'neutral'),
  SENDING: entry('Enviando', 'progress'),
  SENT: entry('Enviados', 'info'),
  DELIVERED: entry('Entregados', 'success'),
  READ: entry('Leídos', 'success'),
  FAILED: entry('Fallidos', 'danger'),
};

/**
 * Estado de conexión de un equipo, derivado de su último reporte y de la hora del servidor.
 * ESP32: heartbeat cada 60 s y el backend lo da por desconectado a los 150 s (staff/queries.py).
 * Si ya pasó más de un heartbeat sin reporte, todavía cuenta como en línea pero se marca inestable.
 * Pantallas: sondean cada 2.5 s, así que 20 s sin reporte ya es una señal de problema.
 */
export const CONNECTION = {
  ONLINE: entry('En línea', 'success'),
  UNSTABLE: entry('Inestable', 'warning'),
  OFFLINE: entry('Desconectado', 'danger'),
  NEVER: entry('Nunca conectado', 'neutral'),
  INACTIVE: entry('Inactivo', 'offline'),
  UNCONFIGURED: entry('Sin configurar', 'neutral'),
};

const DEVICE_STABLE_SECONDS = 75;
const SCREEN_STABLE_SECONDS = 20;

export function connectionState({ online, lastSeenAt, isActive = true, serverNow, kind = 'device' }) {
  if (!isActive) return 'INACTIVE';
  if (!lastSeenAt) return 'NEVER';
  if (!online) return 'OFFLINE';
  const age = (serverNow - new Date(lastSeenAt).getTime()) / 1000;
  const stable = kind === 'screen' ? SCREEN_STABLE_SECONDS : DEVICE_STABLE_SECONDS;
  return age > stable ? 'UNSTABLE' : 'ONLINE';
}
