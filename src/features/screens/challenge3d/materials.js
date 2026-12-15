import * as THREE from 'three';

import { MINT } from './config';

/**
 * Paleta PBR del cubo. Todos los materiales son compartidos (una instancia por tipo) y el
 * controlador los ajusta en vivo sin recompilar shaders.
 *
 *  - panel: grafito oscuro microtexturizado (relieve procedural). Recibe los acabados de escena
 *    (PET, cartón, aluminio…). Clearcoat y reflejo moderados: evita los destellos blancos.
 *  - frame: metal anodizado de rieles y esquinas (más claro que el panel: define la silueta aun
 *    cuando el fondo es oscuro).
 *  - glass: vidrio ahumado de las ventanas por las que se intuye el núcleo. Transparencia simple
 *    (sin transmisión) para no multiplicar pasadas de render.
 *  - accent: verde translúcido emisivo de detalles y puntas de soporte.
 *  - strut: soportes internos de metal oscuro.
 */

/** Ruido fino en un canvas: se usa como relieve (bumpMap) para que el grafito no sea plástico. */
function microTexture(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  // Pseudoaleatorio determinista: misma textura en cada carga.
  let seed = 27;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let y = 0; y < size; y++) {
    // Cepillado horizontal: el valor de cada fila varía poco a lo largo de x.
    let row = rand();
    for (let x = 0; x < size; x++) {
      row = row * 0.92 + rand() * 0.08;
      const v = Math.round((0.5 + (row - 0.5) * 0.7 + (rand() - 0.5) * 0.25) * 255);
      const i = (y * size + x) * 4;
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  return texture;
}

export function createMaterials(quality, keep) {
  const micro = keep(microTexture());

  const panel = keep(new THREE.MeshPhysicalMaterial({
    color: '#161d1f', roughness: 0.5, metalness: 0.6, clearcoat: 0.25, clearcoatRoughness: 0.5,
    envMapIntensity: 0.7, bumpMap: micro, bumpScale: 0.6, transparent: true,
    // Con transmisión activa desde el inicio (aunque mínima) el shader se compila una sola vez.
    transmission: quality.transmission ? 0.001 : 0, thickness: 0.5, ior: 1.5,
  }));

  const frame = keep(new THREE.MeshStandardMaterial({
    color: '#3b4644', roughness: 0.34, metalness: 0.9, envMapIntensity: 0.85, bumpMap: micro, bumpScale: 0.3, transparent: true,
  }));

  const glass = keep(new THREE.MeshPhysicalMaterial({
    color: '#0c1915', roughness: 0.12, metalness: 0.1, envMapIntensity: 0.6, transparent: true, opacity: 0.55,
    depthWrite: false, clearcoat: 0.4, clearcoatRoughness: 0.2,
  }));

  const accent = keep(new THREE.MeshStandardMaterial({
    color: MINT, emissive: new THREE.Color(MINT), emissiveIntensity: 0.8, roughness: 0.4, metalness: 0,
    transparent: true, opacity: 0.8, toneMapped: false,
  }));

  const strut = keep(new THREE.MeshStandardMaterial({ color: '#1d2624', roughness: 0.45, metalness: 0.85, envMapIntensity: 0.7, transparent: true }));

  return { panel, frame, glass, accent, strut, micro };
}
