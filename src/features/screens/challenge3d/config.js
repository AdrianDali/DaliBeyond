/**
 * Configuración visual del cubo B27 en 3D. Todo lo que se puede ajustar en vivo vive aquí:
 * la escena lee estos valores en cada cuadro (sin re-renderizar React) e interpola hacia ellos.
 *
 * - CUBE_DEFAULTS: valores base que el laboratorio de desarrollo puede modificar y exportar.
 * - MATERIALS: acabados del cubo. Son solo apariencia; no comunican datos ambientales.
 * - VISUAL_STATES: cómo se ve cada estado de la máquina (ver stateMachine.js).
 * - QUALITY: perfiles de calidad según la capacidad del equipo.
 */

export const MINT = '#5EDC97';

export const CUBE_DEFAULTS = {
  // Transformación
  scale: 1,
  offsetX: 0, // desplazamiento adicional en unidades de mundo
  offsetY: 0,
  // Movimiento ambiental
  spin: 0.22, // rad/s sobre Y en espera
  tumble: 0.35, // proporción de giro secundario sobre X
  float: 0.12, // amplitud de flotación (unidades de mundo)
  sway: 0.05, // oscilación horizontal
  // Material base (se mezcla con el preset activo)
  color: '#121719',
  roughness: 0.42,
  metalness: 0.55,
  emissive: 1, // multiplicador de emisión de bordes y logotipos
  opacity: 1,
  // Composición
  explode: 0, // separación extra de caras (además de la del estado)
  deform: 0, // torsión geométrica 0–1
  // Luz y cámara
  light: 1, // multiplicador de todas las luces
  fov: 32,
  cameraDistance: 7.2,
  orbit: 0.16, // amplitud del movimiento orbital de cámara (rad)
  // Partículas y halo
  particles: 1, // multiplicador de densidad del perfil de calidad
  glow: 1, // intensidad del halo (sustituye al bloom)
  // Transiciones
  transition: 1, // multiplicador de duración (1 = normal; 2 = el doble de lento)
};

/**
 * Acabados disponibles. `edge` es el color de los bordes y grabados luminosos.
 * Para que una escena use un material, configura `material` en el JSON de la escena en Admin
 * (p. ej. {"material": "pet"}). Si no lo tiene, se deduce del código de la escena (challenge-pet →
 * pet). Es solo una elección visual: no se muestra ningún dato asociado al material.
 */
export const MATERIALS = {
  b27: { label: 'B27 (identidad)', color: '#121719', roughness: 0.42, metalness: 0.55, transmission: 0, opacity: 1, edge: MINT, clearcoat: 0.6 },
  pet: { label: 'PET', color: '#9fd8ff', roughness: 0.08, metalness: 0, transmission: 0.9, opacity: 1, edge: '#bfe7ff', clearcoat: 1, ior: 1.57, thickness: 0.6 },
  carton: { label: 'Cartón', color: '#a77b4f', roughness: 0.92, metalness: 0, transmission: 0, opacity: 1, edge: '#e8c79a', clearcoat: 0 },
  aluminio: { label: 'Aluminio', color: '#c9ced3', roughness: 0.24, metalness: 1, transmission: 0, opacity: 1, edge: '#ffffff', clearcoat: 0.3 },
  vidrio: { label: 'Vidrio', color: '#d6f5ea', roughness: 0.02, metalness: 0, transmission: 1, opacity: 1, edge: '#c8fff0', clearcoat: 1, ior: 1.5, thickness: 1 },
  reciclado: { label: 'Material reciclado', color: '#2a4b3a', roughness: 0.62, metalness: 0.2, transmission: 0, opacity: 1, edge: MINT, clearcoat: 0.4 },
  plastico: { label: 'Plástico recuperado', color: '#3d6f8f', roughness: 0.48, metalness: 0.05, transmission: 0.15, opacity: 1, edge: '#7fd0ff', clearcoat: 0.8 },
  electronicos: { label: 'Electrónicos', color: '#1b2a24', roughness: 0.35, metalness: 0.85, transmission: 0, opacity: 1, edge: '#ffcf5a', clearcoat: 0.5 },
};

/** Material de una escena: el que diga su config o, si no, el que se infiera de su código. */
export function sceneMaterial(scene) {
  const explicit = scene?.config?.material;
  if (explicit && MATERIALS[explicit]) return explicit;
  const code = `${scene?.code || ''}`.toLowerCase();
  if (code.includes('pet')) return 'pet';
  if (code.includes('carton') || code.includes('cartón') || code.includes('papel')) return 'carton';
  if (code.includes('alumin') || code.includes('lata')) return 'aluminio';
  if (code.includes('vidrio')) return 'vidrio';
  if (code.includes('electr')) return 'electronicos';
  if (code.includes('plast')) return 'plastico';
  return 'reciclado';
}

/**
 * Apariencia de cada estado visual. Valores 0–1 salvo que se indique:
 * - explode: separación de caras · wire: estructura de líneas · dissolve: cubo → partículas
 * - energy: emisión y ondas · focus: orientar una cara a la cámara · dolly: acercamiento de cámara
 * - spinBoost: multiplicador de rotación · light: multiplicador de luz · layoutX: posición horizontal
 *   del cubo como fracción de media pantalla (positivo = derecha) en horizontal.
 */
const BASE = { explode: 0, wire: 0, dissolve: 0, energy: 0.15, focus: 0, dolly: 0, spinBoost: 1, light: 1, scale: 1, layoutX: 0.48, particleSpread: 1 };

export const VISUAL_STATES = {
  BOOT: { ...BASE, scale: 0.6, light: 0.2, energy: 0, particleSpread: 1.6 },
  IDLE: { ...BASE },
  // Requieren eventos que el backend aún no emite; solo se ven desde el laboratorio de desarrollo.
  NFC_DETECTED: { ...BASE, energy: 0.85, focus: 1, dolly: 0.12, spinBoost: 0.4, light: 1.35, particleSpread: 0.7 },
  READY: { ...BASE, energy: 0.55, focus: 1, dolly: 0.1, spinBoost: 0.25, light: 1.2, wire: 0.25 },
  // Reales: derivados del estado de la escena que entrega el servidor.
  CHALLENGE_START: { ...BASE, energy: 1, explode: 0.55, wire: 0.45, dolly: 0.08, spinBoost: 3.2, light: 1.5, layoutX: 0.44, scale: 0.82, particleSpread: 1.4 },
  SCENE_ACTIVE: { ...BASE, energy: 0.35, layoutX: 0.52, scale: 1.05 },
  CHALLENGE_COMPLETE: { ...BASE, energy: 0.6, focus: 1, dolly: 0.06, spinBoost: 0.5, light: 1.1, layoutX: 0, scale: 0.5, particleSpread: 0.6 },
  RETURN_TO_IDLE: { ...BASE, spinBoost: 0.8 },
  RECONNECTING: { ...BASE, energy: 0, light: 0.45, spinBoost: 0.35, wire: 0.6, particleSpread: 0.8 },
  OFFLINE: { ...BASE, energy: 0, light: 0.3, spinBoost: 0.2, wire: 0.85, particleSpread: 0.6 },
};

/**
 * Durante una escena el cubo cuenta la historia de un material que regresa al ciclo:
 * sólido → se separa → se desintegra en partículas → se reconstruye con el material de la escena.
 * `at` es la fracción de la duración real de la escena; no alarga el Challenge.
 */
export const SCENE_TIMELINE = [
  { at: 0, look: { explode: 0.55, wire: 0.45, energy: 1 } }, // separación
  { at: 0.14, look: { explode: 0.2, wire: 0.1, energy: 0.45, material: true } }, // material de la escena
  { at: 0.42, look: { dissolve: 1, explode: 0.3, energy: 0.6, material: true } }, // desintegración
  { at: 0.62, look: { dissolve: 0, explode: 0, energy: 0.5, material: 'reciclado' } }, // reconstrucción
  { at: 0.88, look: { dissolve: 0, explode: 0, energy: 0.7, material: 'b27', wire: 0.15 } }, // reintegración
];

/** Duración del arranque cinematográfico desde started_at (dentro del tiempo de la escena). */
export const START_SEQUENCE_MS = 2600;

/** Tiempo que dura el estado de cierre después de que el servidor retira la escena. */
export const RETURN_MS = 1800;

/** Perfiles de calidad. pixels = tope de píxeles renderizados (evita 4K nativo). */
export const QUALITY = {
  ultra: { label: 'Ultra', pixels: 2560 * 1440, maxDpr: 2, particles: 2600, rings: 3, env: true, halo: true, transmission: true },
  high: { label: 'Alta', pixels: 1920 * 1080, maxDpr: 1.5, particles: 1600, rings: 3, env: true, halo: true, transmission: true },
  medium: { label: 'Media', pixels: 1280 * 720, maxDpr: 1, particles: 1100, rings: 2, env: true, halo: true, transmission: false },
  low: { label: 'Baja', pixels: 960 * 540, maxDpr: 1, particles: 700, rings: 1, env: false, halo: false, transmission: false },
};
export const QUALITY_ORDER = ['low', 'medium', 'high', 'ultra'];
