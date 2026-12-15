/**
 * Paleta de Beyond 2027, tomada de los mockups de B27 Pulse (07/12/2026):
 * fondo casi negro, tarjetas grafito con borde tenue, verde menta para acentos y avance,
 * amarillo para el puntaje y botones principales color hueso con texto oscuro.
 */
export const palette = {
  bg: '#0B0D0D',
  bgElevated: '#101314',
  surface: '#131718',
  surfaceAlt: '#171B1D',
  surfaceSelected: '#16231C',
  border: 'rgba(255, 255, 255, 0.10)',
  borderStrong: 'rgba(255, 255, 255, 0.18)',
  mint: '#5EDC97',
  mintSoft: 'rgba(94, 220, 151, 0.14)',
  mintDeep: '#2F8F5E',
  yellow: '#FFD54F',
  orange: '#FF9F5A',
  red: '#F26B6B',
  blue: '#6FB7FF',
  bone: '#EEF0EC',
  boneHover: '#FFFFFF',
  ink: '#111314',
  text: '#F2F3F1',
  textSecondary: '#A3A9AC',
  textMuted: '#6E7578',
  track: '#262B2E',
};

/** Colores de nivel que manda el backend (ResultBand.color y DimensionScore). */
export const bandColors = {
  GREEN: palette.mint,
  YELLOW: palette.yellow,
  ORANGE: palette.orange,
  RED: palette.red,
};

/** Señales por pregunta (AnswerOption.status). */
export const signalStyles = {
  CONTROLLED: { color: palette.mint, label: 'Controlado' },
  REVIEW: { color: palette.yellow, label: 'Revisar' },
  CRITICAL: { color: palette.red, label: 'Crítico' },
};

export const severityColors = {
  ALTA: palette.red,
  MEDIA: palette.orange,
};

/** Colores de cada monolito en las gráficas del panel de staff. */
export const stationColors = {
  M01: palette.mint,
  M02: palette.yellow,
  M03: palette.blue,
  M04: palette.orange,
};

export const fonts = {
  body: '"Roboto", "Helvetica Neue", Arial, sans-serif',
};
