/**
 * Design tokens de Beyond 2027.
 *
 * Base: los mockups de B27 Pulse (07/12/2026) con la paleta institucional de Rennueva
 * (15/12/2026). Fondo carbón, superficies grafito apenas diferenciadas, dorado como color de
 * identidad (el del logo), verde institucional para lo que está bien y botones principales hueso.
 * Todo lo visual sale de aquí; los componentes no deben inventar colores, radios ni tiempos.
 */

// ─── Color ──────────────────────────────────────────────────────────────────────────────────

export const palette = {
  // Fondos y superficies, de más profundo a más elevado.
  bg: '#0B0D0D',
  bgElevated: '#0F1213', // sidebar, barras fijas, inputs
  surface: '#131718', // tarjetas
  surfaceAlt: '#181D1F', // hover de filas, tooltips, menús
  surfaceRaised: '#1D2325', // elementos sobre una tarjeta (chips, celdas destacadas)
  surfaceSelected: '#211C13', // fila o ítem seleccionado / activo (grafito con tinte dorado)

  border: 'rgba(255, 255, 255, 0.08)',
  borderStrong: 'rgba(255, 255, 255, 0.16)',
  divider: 'rgba(255, 255, 255, 0.06)',

  // Identidad institucional
  gold: '#E8C583', // identidad: marca, acentos, controles activos, foco, progreso
  goldSoft: 'rgba(232, 197, 131, 0.12)', // fondos de chips e íconos sobre dorado
  // Resplandores grandes de fondo: el dorado muy transparente sobre carbón se vuelve café, por eso
  // va más tenue que goldSoft.
  goldGlow: 'rgba(232, 197, 131, 0.07)',
  green: '#93C92A', // estados positivos: correcto, en línea, aprobado, nivel verde
  yellow: '#FFD54F',
  orange: '#FF9F5A',
  red: '#F26B6B',
  blue: '#6FB7FF',
  violet: '#A99BFF',

  bone: '#EEF0EC',
  boneHover: '#FFFFFF',
  ink: '#0E1011',

  // Texto. Contraste sobre `bg`: text 17:1, textSecondary 8.6:1, textMuted 5.1:1 (AA).
  text: '#F2F3F1',
  textSecondary: '#A6ACAF',
  textMuted: '#80878A',

  track: '#242A2D',
};

/** '#E8C583' + 0.12 → 'rgba(232, 197, 131, 0.12)'. Acepta solo hex de 6 dígitos. */
export function hexAlpha(hex, alpha) {
  const value = hex.replace('#', '');
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const tone = (fg, bgAlpha = 0.12, borderAlpha = 0.32) => ({
  fg,
  bg: hexAlpha(fg, bgAlpha),
  border: hexAlpha(fg, borderAlpha),
});

/**
 * Estados semánticos. Cada uno trae color de texto/ícono, fondo y borde para chips y avisos.
 * Siempre se muestran con etiqueta o ícono además del color (WCAG 1.4.1).
 */
export const status = {
  success: tone(palette.green), // correcto, en línea, aprobado
  warning: tone(palette.yellow), // advertencia, inestable, por revisar
  danger: tone(palette.red), // error, rechazado, fuera de línea
  info: tone(palette.blue), // información, contactado
  progress: tone(palette.violet), // en proceso, en curso
  pending: tone(palette.orange), // pendiente de acción
  neutral: tone(palette.textSecondary, 0.1, 0.24), // sin datos, desconocido, cerrado
  offline: tone(palette.textMuted, 0.1, 0.24), // inactivo / sin configurar
};

/** Colores de nivel que manda el backend (ResultBand.color y DimensionScore). */
export const bandColors = {
  GREEN: palette.green,
  YELLOW: palette.yellow,
  ORANGE: palette.orange,
  RED: palette.red,
};

/** Señales por pregunta (AnswerOption.status). */
export const signalStyles = {
  CONTROLLED: { color: palette.green, label: 'Controlado' },
  REVIEW: { color: palette.yellow, label: 'Revisar' },
  CRITICAL: { color: palette.red, label: 'Crítico' },
};

export const severityColors = {
  ALTA: palette.red,
  MEDIA: palette.orange,
};

/**
 * Identidad de cada monolito. Solo se usa donde ayuda a reconocer la estación
 * (gráficas, bitácora, encabezado de su tarjeta), nunca como color de estado.
 */
export const stationColors = {
  M01: palette.green,
  M02: palette.yellow,
  M03: palette.blue,
  M04: palette.orange,
};

// ─── Tipografía ─────────────────────────────────────────────────────────────────────────────

export const fonts = {
  // Pila institucional de Rennueva: Poppins, Roboto, Arial, Helvetica, sans-serif.
  body: '"Poppins", "Roboto", Arial, Helvetica, sans-serif',
  mono: '"SFMono-Regular", "JetBrains Mono", "Roboto Mono", Menlo, Consolas, monospace',
};

/** Escala tipográfica del panel (rem). Las pantallas públicas usan su propia escala en vw. */
export const type = {
  caption: '0.75rem', // 12
  small: '0.8125rem', // 13
  body: '0.875rem', // 14
  bodyLg: '1rem', // 16
  title: '1.125rem', // 18
  heading: '1.375rem', // 22
  metric: '1.75rem', // 28
  display: '2.25rem', // 36
};

/** Números que se comparan entre filas o se actualizan en vivo: ancho fijo para que no "bailen". */
export const tabular = { fontVariantNumeric: 'tabular-nums', fontFeatureSettings: '"tnum"' };

// ─── Forma, espacio y movimiento ────────────────────────────────────────────────────────────

/** Radios en px. Tarjetas 12, controles 8, chips 6. */
export const radius = { xs: 4, sm: 6, md: 8, lg: 12, xl: 16, pill: 999 };

/** Espaciado: múltiplos de 4 px. En `sx` se usa la escala de MUI (1 = 8 px, 0.5 = 4 px). */
export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40, 12: 48 };

export const iconSize = { sm: 16, md: 20, lg: 24 };

/**
 * Duraciones en ms. Las CSS (fast/base/slow) cubren hover, foco y cambios de color; el resto las
 * usa Motion (theme/motion.js). Todo se anula o se reduce con prefers-reduced-motion.
 */
export const motion = {
  fast: 120, // presión, cambios de color
  base: 180, // hover y foco
  slow: 250, // cambios de estado
  drawer: 300, // paneles laterales y diálogos
  layout: 320, // reacomodo de listas y rejillas
  enter: 420, // entrada inicial de una vista
  easing: 'cubic-bezier(0.2, 0, 0, 1)',
  easingOut: 'cubic-bezier(0, 0, 0, 1)',
  easingIn: 'cubic-bezier(0.3, 0, 1, 1)',
};

export const transition = (props = ['background-color', 'border-color', 'color'], ms = motion.base) =>
  props.map((p) => `${p} ${ms}ms ${motion.easing}`).join(', ');

/** Anillo de foco visible para teclado (WCAG 2.4.7). */
export const focusRing = {
  outline: `2px solid ${palette.gold}`,
  outlineOffset: 2,
};

export const layout = {
  sidebar: 248,
  sidebarCollapsed: 68,
  topbar: 56,
  contentMax: 1680,
};
