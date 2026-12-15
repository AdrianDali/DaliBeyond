/**
 * Biblioteca de coreografías del cubo B27 y el programador ambiental de la espera.
 *
 * Una coreografía es una función del tiempo normalizado (0–1) que devuelve una "apariencia"
 * parcial: cuánto se separan los paneles, cuánto se revela el núcleo, si hay escaneo, etc.
 * El controlador interpola hacia esa apariencia con amortiguación, así que las transiciones
 * entre secuencias nunca son instantáneas.
 *
 * Claves de apariencia (0–1 salvo que se indique):
 *   explode    separación ordenada de componentes
 *   reveal     apertura de paneles para mostrar el núcleo
 *   charge     intensidad del núcleo energético
 *   gyro       velocidad extra del giroscopio interior (0–3)
 *   orbitExpand expansión del sistema orbital
 *   scan / scanPos  intensidad y posición (0–1) de la línea de escaneo
 *   dissolve   geometría → partículas (y de regreso: reconstrucción)
 *   wire       estructura de líneas
 *   morph      el núcleo pasa de esfera a cubo
 *   material   acabado temporal de los paneles (clave de MATERIALS) o null
 *
 * Nada de esto simula una lectura NFC ni una participación: son solo variaciones visuales.
 */

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Sube entre `a` y `a + ramp` y baja entre `b - ramp` y `b`. */
export const envelope = (t, a = 0.15, b = 0.85, ramp = 0.18) => smooth(a, a + ramp, t) * (1 - smooth(b - ramp, b, t));

export const SEQUENCES = {
  floating: { label: 'Flotación', duration: [9, 15], look: () => ({}) },
  breathing: {
    label: 'Respiración', duration: [10, 14],
    look: (t) => ({ explode: 0.14 * Math.sin(t * Math.PI * 3) ** 2 * envelope(t, 0, 1, 0.15) }),
  },
  coreReveal: {
    label: 'Revelar núcleo', duration: [10, 13],
    look: (t) => ({ reveal: envelope(t, 0.1, 0.85, 0.25), charge: 0.55 * envelope(t, 0.2, 0.8) }),
  },
  gyroscope: {
    label: 'Giroscopio', duration: [9, 12],
    look: (t) => ({ reveal: 0.45 * envelope(t), gyro: 2.4 * envelope(t, 0.15, 0.85, 0.3), charge: 0.3 * envelope(t) }),
  },
  orbitalExpansion: {
    label: 'Expansión orbital', duration: [9, 12],
    look: (t) => ({ orbitExpand: 0.5 * envelope(t), explode: 0.12 * envelope(t), charge: 0.2 * envelope(t) }),
  },
  scan: {
    label: 'Escaneo', duration: [6, 8],
    look: (t) => ({ scan: envelope(t, 0.05, 0.95, 0.1), scanPos: smooth(0.1, 0.9, t) }),
  },
  energyCharge: {
    label: 'Carga de energía', duration: [8, 10],
    look: (t) => ({ charge: smooth(0.05, 0.7, t) * (1 - smooth(0.78, 0.98, t)), reveal: 0.25 * envelope(t, 0.3, 0.9), orbitExpand: 0.2 * envelope(t, 0.5, 0.95) }),
  },
  explodedView: {
    label: 'Vista explosionada', duration: [11, 14],
    look: (t) => ({ explode: 0.75 * envelope(t, 0.1, 0.85, 0.25), wire: 0.25 * envelope(t), reveal: 0.3 * envelope(t), charge: 0.3 * envelope(t) }),
  },
  dissolution: {
    label: 'Disolución y reconstrucción', duration: [12, 15],
    look: (t) => ({ dissolve: envelope(t, 0.12, 0.78, 0.25), charge: 0.45 * envelope(t), orbitExpand: 0.15 * envelope(t) }),
  },
  materialMorph: {
    label: 'Cambio de material', duration: [11, 14],
    look: (t, params) => ({ material: t > 0.12 && t < 0.82 ? params.material : null, scan: envelope(t, 0.05, 0.3, 0.1), scanPos: smooth(0.05, 0.28, t) }),
  },
  geometryMorph: {
    label: 'Transformación del núcleo', duration: [10, 13],
    look: (t) => ({ reveal: 0.65 * envelope(t, 0.08, 0.92), morph: envelope(t, 0.25, 0.75, 0.2), charge: 0.4 * envelope(t) }),
  },
};

export const FEATURES = Object.keys(SEQUENCES).filter((k) => k !== 'floating');
const MORPH_MATERIALS = ['aluminio', 'vidrio', 'reciclado', 'plastico', 'carton'];

/** PRNG determinista (mulberry32): la misma semilla produce la misma coreografía. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Programa la espera: alterna flotación con una secuencia destacada elegida al azar (sin repetir
 * las dos últimas), con duraciones variables. Así sigue siendo interesante tras varios minutos.
 */
export class AmbientScheduler {
  constructor(seed = 2027) {
    this.random = rng(seed);
    this.recent = [];
    this.current = null;
    this.forced = null;
  }

  pick(name) {
    const seq = SEQUENCES[name];
    const [min, max] = seq.duration;
    const params = name === 'materialMorph' ? { material: MORPH_MATERIALS[Math.floor(this.random() * MORPH_MATERIALS.length)] } : {};
    return { name, duration: min + this.random() * (max - min), params };
  }

  next() {
    if (this.forced) return this.pick(this.forced);
    if (!this.current || this.current.name !== 'floating') return this.pick('floating');
    const options = FEATURES.filter((f) => !this.recent.includes(f));
    const name = options[Math.floor(this.random() * options.length)];
    this.recent = [name, ...this.recent].slice(0, 2);
    return this.pick(name);
  }

  /** Fuerza una secuencia (laboratorio); null regresa al programa automático. */
  force(name) {
    this.forced = name && SEQUENCES[name] ? name : null;
    this.current = null;
  }

  /** Apariencia en el instante `time` (s). Avanza a la siguiente secuencia cuando termina. */
  sample(time) {
    if (!this.current) this.current = { ...this.next(), start: time };
    let elapsed = time - this.current.start;
    if (elapsed >= this.current.duration) {
      this.current = { ...this.next(), start: time };
      elapsed = 0;
    }
    const t = elapsed / this.current.duration;
    return { name: this.current.name, t, look: SEQUENCES[this.current.name].look(t, this.current.params) };
  }
}
