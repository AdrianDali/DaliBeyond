const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

/** Atajo de la paleta de comandos tal como se escribe en cada sistema. */
export const shortcutLabel = isMac ? '⌘K' : 'Ctrl K';
