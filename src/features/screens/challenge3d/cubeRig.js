import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

import { MINT } from './config';
import { createParticles } from './particles';
import { createFaceTextures, createGlowTexture } from './textures';

/**
 * Construye la escena del cubo B27 de forma imperativa (Three.js puro) para que el controlador la
 * anime directamente cada cuadro, sin pasar por el estado de React.
 *
 * Jerarquía:
 *   root (posición en pantalla, escala de ajuste)
 *    ├─ float (flotación)
 *    │   └─ spin (orientación con quaternion)
 *    │       ├─ body (escala de estado)
 *    │       │   ├─ core: núcleo luminoso, visible entre las caras al separarse
 *    │       │   ├─ faces[6]: placa biselada + grabado (B27, NFC, circuito…), separables
 *    │       │   ├─ edges: aristas luminosas
 *    │       │   └─ grid: estructura de líneas (estado wireframe)
 *    │       └─ particles
 *    ├─ halo (sustituye al bloom)
 *    ├─ shock (onda expansiva)
 *    └─ rings[] (anillos orbitales)
 */

const FACE_NORMALS = [
  new THREE.Vector3(1, 0, 0), new THREE.Vector3(-1, 0, 0),
  new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, -1, 0),
  new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, -1),
];
const Z = new THREE.Vector3(0, 0, 1);

/** Líneas de una retícula sobre las 6 caras de un cubo de lado 2·h con `div` divisiones. */
function gridGeometry(h, div) {
  const pts = [];
  for (let i = 0; i <= div; i++) {
    const t = -h + (2 * h * i) / div;
    for (const s of [-h, h]) {
      pts.push(t, -h, s, t, h, s, -h, t, s, h, t, s); // caras ±Z
      pts.push(s, t, -h, s, t, h, s, -h, t, s, h, t); // caras ±X
      pts.push(t, s, -h, t, s, h, -h, s, t, h, s, t); // caras ±Y
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  return g;
}

export function createCubeRig(quality) {
  const disposables = [];
  const keep = (x) => { disposables.push(x); return x; };

  const root = new THREE.Group();
  const float = new THREE.Group();
  const spin = new THREE.Group();
  const body = new THREE.Group();
  root.add(float);
  float.add(spin);
  spin.add(body);

  // Materiales compartidos: se modifican en vivo sin recompilar shaders.
  const bodyMat = keep(new THREE.MeshPhysicalMaterial({
    color: '#121719', roughness: 0.42, metalness: 0.55, clearcoat: 0.6, clearcoatRoughness: 0.35,
    envMapIntensity: 0.9, transparent: true,
    // Con transmisión activa desde el inicio (aunque mínima) el shader se compila una sola vez.
    transmission: quality.transmission ? 0.001 : 0, thickness: 0.6, ior: 1.5,
  }));
  // Núcleo de energía sin iluminación: su brillo lo controla solo el estado, no las luces.
  const coreMat = keep(new THREE.MeshBasicMaterial({ color: '#06120c', transparent: true, opacity: 0.92, toneMapped: false }));
  const edgeMat = keep(new THREE.LineBasicMaterial({ color: MINT, transparent: true, opacity: 0.5, toneMapped: false }));
  const gridMat = keep(new THREE.LineBasicMaterial({ color: MINT, transparent: true, opacity: 0, toneMapped: false, depthWrite: false }));

  const slabGeo = keep(new RoundedBoxGeometry(1.94, 1.94, 0.2, 4, 0.07));
  const decalGeo = keep(new THREE.PlaneGeometry(1.62, 1.62));
  const textures = createFaceTextures().map(keep);

  const core = new THREE.Mesh(keep(new RoundedBoxGeometry(1.36, 1.36, 1.36, 3, 0.12)), coreMat);
  body.add(core);

  const faces = FACE_NORMALS.map((normal, i) => {
    const group = new THREE.Group();
    group.quaternion.setFromUnitVectors(Z, normal);
    group.position.copy(normal);
    const slab = new THREE.Mesh(slabGeo, bodyMat);
    slab.position.z = -0.1;
    const decalMat = keep(new THREE.MeshBasicMaterial({
      map: textures[i], color: MINT, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false,
      polygonOffset: true, polygonOffsetFactor: -2,
    }));
    const decal = new THREE.Mesh(decalGeo, decalMat);
    decal.position.z = 0.004;
    group.add(slab, decal);
    group.userData = { normal, base: group.quaternion.clone(), decalMat, sign: i % 2 ? -1 : 1 };
    body.add(group);
    return group;
  });

  const edges = new THREE.LineSegments(keep(new THREE.EdgesGeometry(keep(new THREE.BoxGeometry(2.02, 2.02, 2.02)))), edgeMat);
  body.add(edges);
  const grid = new THREE.LineSegments(keep(gridGeometry(1.03, 6)), gridMat);
  body.add(grid);

  const particles = createParticles(quality.particles);
  disposables.push(particles);
  spin.add(particles.points);

  const glowTexture = keep(createGlowTexture());
  const halo = new THREE.Sprite(keep(new THREE.SpriteMaterial({
    map: glowTexture, color: MINT, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  })));
  halo.scale.setScalar(7.5);
  halo.position.z = -1.2;
  halo.visible = quality.halo;
  root.add(halo);

  const shockMat = keep(new THREE.MeshBasicMaterial({
    color: MINT, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
  }));
  const shock = new THREE.Mesh(keep(new THREE.RingGeometry(0.985, 1, 128)), shockMat);
  shock.visible = false;
  root.add(shock);

  const ringMat = keep(new THREE.MeshBasicMaterial({ color: MINT, transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false }));
  const rings = Array.from({ length: quality.rings }, (_, i) => {
    const ring = new THREE.Mesh(keep(new THREE.TorusGeometry(2.55 + i * 0.5, 0.006 + i * 0.002, 6, 180)), ringMat);
    ring.rotation.set(Math.PI / 2 + 0.35 - i * 0.28, 0.2 * i, 0);
    ring.userData.speed = (i % 2 ? -1 : 1) * (0.05 + i * 0.02);
    root.add(ring);
    return ring;
  });

  // Iluminación: ambiente tenue, luz principal, contraluz verde (rim) y un punto que pulsa con la energía.
  const lights = new THREE.Group();
  const ambient = new THREE.AmbientLight('#cfe9dc', 0.25);
  const hemi = new THREE.HemisphereLight('#dff7ea', '#0b0f10', 0.45);
  const key = new THREE.DirectionalLight('#ffffff', 2.2);
  key.position.set(4, 5, 6);
  const fill = new THREE.DirectionalLight('#9ad7ff', 0.5);
  fill.position.set(-6, -1, 3);
  const rim = new THREE.PointLight(MINT, 18, 14, 2);
  rim.position.set(-2.5, 2.2, -3.2);
  const pulse = new THREE.PointLight(MINT, 0, 10, 2);
  pulse.position.set(0, 0, 3.2);
  lights.add(ambient, hemi, key, fill, rim, pulse);
  root.add(lights);
  const baseIntensity = { ambient: 0.25, hemi: 0.45, key: 2.2, fill: 0.5, rim: 18 };

  return {
    root, float, spin, body, core, faces, edges, grid, particles, halo, shock, rings,
    materials: { bodyMat, coreMat, edgeMat, gridMat, shockMat, ringMat, halo: halo.material },
    lights: { ambient, hemi, key, fill, rim, pulse, base: baseIntensity },
    dispose() {
      for (const d of disposables) d.dispose?.();
    },
  };
}
