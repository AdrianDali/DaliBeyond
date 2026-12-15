/**
 * Sistema de movimiento de Beyond 2027 (Motion for React).
 *
 * Reglas:
 * - Solo se animan `transform` y `opacity` (y `width` de barras de progreso, que es barato).
 * - Las animaciones explican un cambio: algo entra, sale, se mueve o se actualiza. Nada se anima "porque sí".
 * - Nunca bloquean: las salidas son cortas y la interfaz responde antes de que terminen.
 * - `MotionConfig reducedMotion="user"` (App.jsx) quita los desplazamientos si el sistema pide
 *   menos movimiento; quedan solo los cambios de opacidad, que no marean.
 */
import { motion as ms } from './tokens';

const s = (value) => value / 1000;

/** Curvas en formato Motion. `standard` para casi todo; `out` para entradas; `in` para salidas. */
export const ease = {
  standard: [0.2, 0, 0, 1],
  out: [0, 0, 0, 1],
  in: [0.3, 0, 1, 1],
};

/** Duraciones en segundos, derivadas de los tokens. */
export const duration = {
  fast: s(ms.fast),
  base: s(ms.base),
  state: s(ms.slow),
  drawer: s(ms.drawer),
  layout: s(ms.layout),
  enter: s(ms.enter),
};

/** Muelles para movimientos de layout: se sienten físicos pero se asientan en ~300 ms, sin rebote. */
export const spring = {
  layout: { type: 'spring', stiffness: 520, damping: 44, mass: 0.9 },
  indicator: { type: 'spring', stiffness: 640, damping: 48 },
};

/** Desplazamientos en px: pequeños, para sugerir dirección sin recorrer la pantalla. */
export const distance = { xs: 4, sm: 8, md: 16 };

/** Transición estándar para un cambio de estado. */
export const stateTransition = { duration: duration.state, ease: ease.standard };

/** Variantes compartidas. Se usan con `initial="hidden" animate="show" exit="exit"`. */
export const variants = {
  /** Entrada de una vista o bloque: aparece y sube un poco. */
  enter: {
    hidden: { opacity: 0, y: distance.sm },
    show: { opacity: 1, y: 0, transition: { duration: duration.enter, ease: ease.out } },
    exit: { opacity: 0, transition: { duration: duration.fast, ease: ease.in } },
  },
  /** Contenedor que escalona la entrada de sus hijos (máx. ~8 hijos visibles; el resto entra junto). */
  stagger: {
    hidden: {},
    show: { transition: { staggerChildren: 0.035, delayChildren: 0.02 } },
  },
  /** Ítem de lista: entra desde abajo y sale deslizándose hacia la derecha mientras colapsa. */
  listItem: {
    hidden: { opacity: 0, y: distance.sm },
    show: { opacity: 1, y: 0, transition: { duration: duration.state, ease: ease.out } },
    exit: { opacity: 0, x: distance.md * 2, transition: { duration: duration.state, ease: ease.in } },
  },
  /** Aparición discreta (badges, chips, avisos). */
  pop: {
    hidden: { opacity: 0, scale: 0.92 },
    show: { opacity: 1, scale: 1, transition: { duration: duration.base, ease: ease.out } },
    exit: { opacity: 0, scale: 0.92, transition: { duration: duration.fast, ease: ease.in } },
  },
  fade: {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { duration: duration.state, ease: ease.out } },
    exit: { opacity: 0, transition: { duration: duration.fast, ease: ease.in } },
  },
};

/**
 * Resalte temporal de algo que acaba de cambiar (un valor, una fila nueva, una lectura).
 * Es CSS puro: se vuelve a disparar cambiando la `key` del elemento.
 */
export const flash = (color, ms_ = 1600) => ({
  animation: `b27Flash ${ms_}ms ${ms.easingOut}`,
  '@keyframes b27Flash': { from: { backgroundColor: color }, to: { backgroundColor: 'transparent' } },
});
