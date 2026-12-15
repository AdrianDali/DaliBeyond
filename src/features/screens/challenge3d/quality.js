import { QUALITY, QUALITY_ORDER } from './config';

/** ¿Hay WebGL utilizable? Si no, la pantalla usa la ilustración SVG existente. */
export function hasWebGL() {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/**
 * Perfil inicial según el equipo. Es una estimación: durante la ejecución el monitor de cuadros
 * baja la resolución o el perfil si el equipo no sostiene la fluidez.
 * Se puede forzar con ?calidad=ultra|high|medium|low en la URL de la pantalla.
 */
export function initialQuality(search = window.location.search) {
  const forced = new URLSearchParams(search).get('calidad');
  if (forced && QUALITY[forced]) return forced;
  const cores = navigator.hardwareConcurrency || 4;
  const memory = navigator.deviceMemory || 4;
  const small = Math.min(window.screen?.width || 1920, window.innerWidth) < 900;
  if (small || cores <= 2 || memory <= 2) return 'low';
  if (cores <= 4 || memory <= 4) return 'medium';
  if (cores >= 8 && memory >= 8) return 'ultra';
  return 'high';
}

export function lowerQuality(key) {
  const i = QUALITY_ORDER.indexOf(key);
  return i > 0 ? QUALITY_ORDER[i - 1] : key;
}

/** DPR que respeta el tope de píxeles del perfil: una TV 4K no se renderiza a 4K nativo. */
export function pixelRatioFor(profile, width, height, deviceRatio = window.devicePixelRatio || 1) {
  const budget = Math.sqrt(profile.pixels / Math.max(1, width * height));
  return Math.max(0.5, Math.min(deviceRatio, profile.maxDpr, budget));
}
