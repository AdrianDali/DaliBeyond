import { palette } from '../../theme/tokens';

export const REGISTRATION_STATUS = {
  INVITED: { label: 'Invitado', color: palette.textSecondary },
  CONFIRMED: { label: 'Confirmó', color: palette.blue },
  CHECKED_IN: { label: 'Llegó', color: palette.mint },
};

export const LEAD_STATUS = {
  NEW: { label: 'Nuevo', color: palette.yellow },
  CONTACTED: { label: 'Contactado', color: palette.blue },
  QUALIFIED: { label: 'Calificado', color: palette.mint },
  CLOSED: { label: 'Cerrado', color: palette.textMuted },
};

export const LEAD_SOURCE = {
  ASSESSMENT_CTA: 'Resultado B27',
  FORM: 'Formulario',
  STATION: 'Monolito',
};

export const FEEDBACK_STATUS = {
  PENDING: { label: 'Por moderar', color: palette.yellow },
  APPROVED: { label: 'Aprobado', color: palette.mint },
  REJECTED: { label: 'Rechazado', color: palette.red },
};

export const DISPLAY_MODE = {
  ANONYMOUS: 'Anónimo',
  NAME: 'Con nombre',
  COMPANY: 'Con empresa',
};

export const INTERACTION_STATUS = {
  OK: { label: 'Correcta', color: palette.mint },
  REPEATED: { label: 'Repetida', color: palette.blue },
  UNKNOWN_CREDENTIAL: { label: 'Cubo desconocido', color: palette.red },
  REVOKED_CREDENTIAL: { label: 'Cubo anulado', color: palette.red },
  INACTIVE: { label: 'Inactiva', color: palette.orange },
  ERROR: { label: 'Error', color: palette.red },
};

export const EXPERIENCE_TYPE = {
  WELCOME: 'Bienvenida',
  ASSESSMENT: 'Diagnóstico',
  CHALLENGE: 'Challenge',
  FEEDBACK: 'Participación',
  CONTENT_LINK: 'Contenido',
};

export const MESSAGE_STATUS = {
  PENDING: { label: 'Pendientes', color: palette.textSecondary },
  SENDING: { label: 'Enviando', color: palette.blue },
  SENT: { label: 'Enviados', color: palette.blue },
  DELIVERED: { label: 'Entregados', color: palette.mint },
  READ: { label: 'Leídos', color: palette.mint },
  FAILED: { label: 'Fallidos', color: palette.red },
};
