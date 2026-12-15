import { useEffect, useRef, useState } from 'react';
import { animate, useReducedMotion } from 'motion/react';

import { ease } from '../../theme/motion';
import { formatNumber } from '../../utils/format';

/**
 * Número que transiciona al cambiar. Solo anima cuando el valor cambia de verdad: una consulta
 * periódica que trae el mismo dato no lo vuelve a contar. La primera vez cuenta desde 0 si
 * `countUp` (KPIs al abrir el tablero); con movimiento reducido salta directo al valor.
 *
 * Escribe el texto en el DOM sin re-renderizar React en cada cuadro.
 */
export default function AnimatedNumber({ value, format = formatNumber, countUp = true, duration = 0.7, ...props }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const shown = useRef(null);
  // Texto del primer render. No cambia después: a partir de ahí lo controla el efecto.
  const [initial] = useState(() => format(countUp && !reduce ? 0 : value ?? 0));

  useEffect(() => {
    const node = ref.current;
    if (!node || value === null || value === undefined) return undefined;
    const from = shown.current ?? (countUp ? 0 : value);
    if (reduce || from === value) {
      shown.current = value;
      node.textContent = format(value);
      return undefined;
    }
    const controls = animate(from, value, {
      duration: shown.current === null ? duration : Math.min(duration, 0.5),
      ease: ease.out,
      onUpdate: (latest) => {
        shown.current = latest;
        node.textContent = format(Math.round(latest));
      },
      onComplete: () => {
        shown.current = value;
      },
    });
    return () => controls.stop();
  }, [value, reduce, format, countUp, duration]);

  return <span ref={ref} {...props}>{initial}</span>;
}
