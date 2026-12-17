/**
 * Configuración visual del cubo B27 en 3D. Todo lo que se puede ajustar en vivo vive aquí:
 * la escena lee estos valores en cada cuadro (sin re-renderizar React) e interpola hacia ellos.
 *
 * - CUBE_DEFAULTS: valores base que el laboratorio de desarrollo puede modificar y exportar.
 * - MATERIALS: acabados del cubo. Son solo apariencia; no comunican datos ambientales.
 * - VISUAL_STATES: cómo se ve cada estado de la máquina (ver stateMachine.js).
 * - QUALITY: perfiles de calidad según la capacidad del equipo.
 */

/** Colores institucionales de Rennueva (15/12/2026): dorado de identidad y verde institucional. */
export const GOLD = '#E8C583';
export const LIME = '#93C92A';
/** Verde menta de la identidad anterior (solo como preset de referencia). */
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
  // Materiales por superficie (los paneles reciben además el acabado de la escena)
  color: '#161d1f', // paneles: grafito
  roughness: 0.5,
  metalness: 0.6,
  clearcoat: 0.25,
  // El dorado atenuado se vuelve café: vidrio y rieles neutros (un tinte verde lo vería oliva),
  // fondo del plasma casi negro y luz del fondo moderada para no teñir la escena de sepia.
  frameColor: '#46433d', // rieles y esquinas: metal anodizado
  frameMetalness: 0.9,
  glassColor: '#0f0e0c', // ventanas: vidrio ahumado
  glassOpacity: 0.55,
  accentColor: GOLD, // tiras y grabados (dorado Rennueva)
  envReflections: 0.7, // intensidad de reflejos del entorno
  emissive: 1, // multiplicador de emisión de bordes y grabados
  opacity: 1,
  // Composición (se suman a lo que pida el estado)
  explode: 0, // separación de componentes
  reveal: 0, // apertura de paneles
  wire: 0, // estructura de líneas
  dissolve: 0, // cubo → partículas
  deform: 0, // torsión geométrica 0–1
  // Núcleo energético
  coreColorA: '#060402', // tono profundo del plasma
  coreColorB: GOLD, // tono brillante y fresnel
  coreIntensity: 1.25,
  coreScale: 1,
  gyroSpeed: 1,
  // Sistema orbital
  orbitScale: 1,
  orbitOpacity: 1,
  orbitSpeed: 1,
  // Luz y cámara
  light: 1, // multiplicador de todas las luces
  keyLight: 1,
  fillLight: 1,
  rimLight: 1,
  fov: 32,
  cameraDistance: 7.2,
  orbit: 0.16, // amplitud del movimiento orbital de cámara (rad)
  shots: 1, // amplitud de los cambios de toma en la espera (0 = cámara fija)
  margin: 0.9, // fracción del área disponible que puede ocupar el conjunto (margen de seguridad)
  // Partículas, halo y entorno
  particles: 1, // multiplicador de densidad del perfil de calidad
  glow: 1, // intensidad del halo (sustituye al bloom)
  envGlow: 0.55, // luz localizada del fondo
  envDots: 1, // campo geométrico del fondo
  vignette: 0.35,
  // Tiempo
  transition: 1, // multiplicador de duración (1 = normal; 2 = el doble de lento)
  ambientSpeed: 1, // velocidad de la coreografía de espera
};

/**
 * Presets del laboratorio (se aplican sobre CUBE_DEFAULTS). Signature es la identidad por defecto.
 */
export const PRESETS = {
  Signature: {},
  Graphite: { color: '#1b2124', frameColor: '#596462', glassColor: '#101415', glassOpacity: 0.75, coreIntensity: 0.6, envGlow: 0.6, accentColor: '#9fb8ad', orbitOpacity: 0.6 },
  Emerald: { color: '#0f2a1f', frameColor: '#2c5a45', glassColor: '#0b3a26', glassOpacity: 0.45, coreColorB: '#7dffb6', coreIntensity: 1.3, envGlow: 1.3 },
  Glass: { color: '#a9c9be', roughness: 0.08, metalness: 0.1, clearcoat: 0.8, opacity: 0.45, glassOpacity: 0.2, frameColor: '#cfd8d5', coreIntensity: 1.2 },
  Holographic: { color: '#0d1b22', accentColor: '#6fe7ff', coreColorB: '#7ae9ff', coreColorA: '#071526', glassColor: '#0a2230', glassOpacity: 0.35, wire: 0.35, emissive: 1.5, envDots: 1.6 },
  Energy: { coreIntensity: 1.8, reveal: 0.6, gyroSpeed: 1.8, emissive: 1.4, glow: 1.6, envGlow: 1.6, orbitOpacity: 1.4 },
  Wireframe: { wire: 0.9, opacity: 0.25, glassOpacity: 0.15, coreIntensity: 0.8 },
  Exploded: { explode: 0.6, reveal: 0.4, coreIntensity: 1.2, shots: 0.4 },
  Particle: { dissolve: 0.9, particles: 1.6, coreIntensity: 1.3, orbitOpacity: 0.5 },
  // Alternativas de color del brillo (?tono=verde | ?tono=menta en la pantalla).
  'Institucional verde': { accentColor: LIME, coreColorB: LIME, coreColorA: '#050a02', coreIntensity: 1, envGlow: 0.8 },
  'Menta (anterior)': {
    accentColor: MINT, coreColorB: MINT, coreColorA: '#04140c', coreIntensity: 1,
    glassColor: '#0c1915', frameColor: '#3b4644', envGlow: 1,
  },
};

/**
 * Acabados disponibles. `edge` es el color de los bordes y grabados luminosos; si es null, el
 * acabado usa el acento de identidad configurado (accentColor / coreColorB).
 * Para que una escena use un material, configura `material` en el JSON de la escena en Admin
 * (p. ej. {"material": "pet"}). Si no lo tiene, se deduce del código de la escena (challenge-pet →
 * pet). Es solo una elección visual: no se muestra ningún dato asociado al material.
 */
export const MATERIALS = {
  b27: { label: 'B27 (identidad)', color: '#161d1f', roughness: 0.5, metalness: 0.6, transmission: 0, opacity: 1, edge: GOLD, clearcoat: 0.25 },
  pet: { label: 'PET', color: '#9fd8ff', roughness: 0.12, metalness: 0, transmission: 0.9, opacity: 1, edge: '#bfe7ff', clearcoat: 0.5, ior: 1.57, thickness: 0.6 },
  carton: { label: 'Cartón', color: '#a77b4f', roughness: 0.92, metalness: 0, transmission: 0, opacity: 1, edge: '#e8c79a', clearcoat: 0 },
  aluminio: { label: 'Aluminio', color: '#b9c0c6', roughness: 0.34, metalness: 1, transmission: 0, opacity: 1, edge: '#e6f2ee', clearcoat: 0.1 },
  vidrio: { label: 'Vidrio', color: '#d6f5ea', roughness: 0.06, metalness: 0, transmission: 1, opacity: 1, edge: '#c8fff0', clearcoat: 0.5, ior: 1.5, thickness: 1 },
  reciclado: { label: 'Material reciclado', color: '#2a4b3a', roughness: 0.62, metalness: 0.2, transmission: 0, opacity: 1, edge: null, clearcoat: 0.4 },
  plastico: { label: 'Plástico recuperado', color: '#3d6f8f', roughness: 0.48, metalness: 0.05, transmission: 0.15, opacity: 1, edge: '#7fd0ff', clearcoat: 0.4 },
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
const BASE = {
  explode: 0, wire: 0, dissolve: 0, energy: 0.15, focus: 0, dolly: 0, spinBoost: 1, light: 1, scale: 1, layoutX: 0.48, particleSpread: 1,
  // Núcleo y capas internas: reveal (apertura de paneles), charge (intensidad del núcleo),
  // gyro (velocidad extra del giroscopio), orbitExpand, morph (núcleo esfera → cubo), scan.
  reveal: 0, charge: 0.32, gyro: 0, orbitExpand: 0, morph: 0, scan: 0,
};

export const VISUAL_STATES = {
  BOOT: { ...BASE, scale: 0.6, light: 0.2, energy: 0, charge: 0, particleSpread: 1.6 },
  IDLE: { ...BASE },
  // Requieren eventos que el backend aún no emite; solo se ven desde el laboratorio de desarrollo.
  NFC_DETECTED: { ...BASE, energy: 0.85, focus: 1, dolly: 0.12, spinBoost: 0.4, light: 1.35, particleSpread: 0.7, charge: 0.9, reveal: 0.3, gyro: 1.5, orbitExpand: 0.3, scan: 1 },
  READY: { ...BASE, energy: 0.55, focus: 1, dolly: 0.1, spinBoost: 0.25, light: 1.2, wire: 0.25, charge: 0.7, reveal: 0.45, gyro: 1 },
  // Reales: derivados del estado de la escena que entrega el servidor.
  // Arranque cinematográfico: el cubo pasa al centro, se abre y el núcleo se enciende. La rotación
  // es moderada porque la apertura ya es un movimiento fuerte (no se suman cámara y objeto).
  CHALLENGE_START: {
    ...BASE, energy: 1, explode: 0.5, wire: 0.3, dolly: 0.04, spinBoost: 1.8, light: 1.35, layoutX: 0, scale: 1, particleSpread: 1.4,
    reveal: 1, charge: 1, gyro: 2.5, orbitExpand: 0.45,
  },
  SCENE_ACTIVE: { ...BASE, energy: 0.35, layoutX: 0.52, scale: 1.05, charge: 0.45, reveal: 0.15 },
  CHALLENGE_COMPLETE: { ...BASE, energy: 0.6, focus: 1, dolly: 0.06, spinBoost: 0.5, light: 1.1, layoutX: 0, scale: 0.5, particleSpread: 0.6, charge: 0.8, reveal: 0.3, orbitExpand: 0.2 },
  RETURN_TO_IDLE: { ...BASE, spinBoost: 0.8 },
  RECONNECTING: { ...BASE, energy: 0, light: 0.45, spinBoost: 0.35, wire: 0.6, particleSpread: 0.8, charge: 0.05 },
  OFFLINE: { ...BASE, energy: 0, light: 0.3, spinBoost: 0.2, wire: 0.85, particleSpread: 0.6, charge: 0 },
};

/**
 * Durante una escena el cubo cuenta la historia de un material que regresa al ciclo:
 * sólido → se separa → se desintegra en partículas → se reconstruye con el material de la escena.
 * `at` es la fracción de la duración real de la escena; no alarga el Challenge.
 */
export const SCENE_TIMELINE = [
  { at: 0, look: { explode: 0.5, wire: 0.3, energy: 1, reveal: 1, charge: 1, gyro: 2.5, orbitExpand: 0.45 } }, // apertura
  { at: 0.14, look: { explode: 0.15, wire: 0.1, energy: 0.45, reveal: 0.2, charge: 0.5, scan: 1, material: true } }, // material de la escena
  { at: 0.42, look: { dissolve: 1, explode: 0.3, energy: 0.6, charge: 0.85, gyro: 1.2, orbitExpand: 0.3, material: true } }, // desintegración (el núcleo queda)
  { at: 0.62, look: { dissolve: 0, explode: 0, energy: 0.5, reveal: 0.35, charge: 0.6, morph: 1, material: 'reciclado' } }, // reconstrucción
  { at: 0.88, look: { dissolve: 0, explode: 0, energy: 0.7, charge: 0.55, scan: 1, material: 'b27', wire: 0.15 } }, // reintegración
];

/** Duración del arranque cinematográfico desde started_at (dentro del tiempo de la escena). */
export const START_SEQUENCE_MS = 2600;

/** Tiempo que dura el estado de cierre después de que el servidor retira la escena. */
export const RETURN_MS = 1800;

/** Perfiles de calidad. pixels = tope de píxeles renderizados (evita 4K nativo). */
export const QUALITY = {
  ultra: { key: 'ultra', label: 'Ultra', pixels: 2560 * 1440, maxDpr: 2, particles: 2600, rings: 3, env: true, halo: true, transmission: true },
  high: { key: 'high', label: 'Alta', pixels: 1920 * 1080, maxDpr: 1.5, particles: 1600, rings: 3, env: true, halo: true, transmission: true },
  medium: { key: 'medium', label: 'Media', pixels: 1280 * 720, maxDpr: 1, particles: 1100, rings: 2, env: true, halo: true, transmission: false },
  low: { key: 'low', label: 'Baja', pixels: 960 * 540, maxDpr: 1, particles: 700, rings: 1, env: false, halo: false, transmission: false },
};
export const QUALITY_ORDER = ['low', 'medium', 'high', 'ultra'];
