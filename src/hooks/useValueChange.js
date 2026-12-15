import { useState } from 'react';

/**
 * Detecta cuándo cambia un valor entre renders (p. ej. tras un polling) y cuánto cambió.
 * `version` sube con cada cambio: úsalo como `key` para volver a disparar una animación CSS
 * (resalte, "+3") sin timers. La primera vez no cuenta como cambio.
 */
export function useValueChange(value) {
  const [track, setTrack] = useState({ value, delta: 0, version: 0 });
  if (value !== track.value) {
    const numeric = typeof value === 'number' && typeof track.value === 'number';
    const next = { value, delta: numeric ? value - track.value : 0, version: track.version + 1 };
    // Ajuste de estado durante el render: React lo aplica antes de pintar, sin un render extra visible.
    setTrack(next);
    return next;
  }
  return track;
}
