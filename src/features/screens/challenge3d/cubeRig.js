import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

import { MINT } from './config';
import { createEnergyCore } from './energyCore';
import { createEnvironmentField } from './environmentField';
import { createMaterials } from './materials';
import { createOrbitalSystem } from './orbitalSystem';
import { createParticles } from './particles';
import { createFaceTextures, createGlowTexture } from './textures';

/**
 * Construye la escena del cubo B27 de forma imperativa (Three.js puro) para que el controlador la
 * anime directamente cada cuadro, sin pasar por el estado de React.
 *
 * El cubo es un objeto de varias capas con transformaciones independientes:
 *
 *   root (escala de encuadre)
 *    ├─ ReactiveEnvironment: campo de fondo (luz localizada, puntos, ondas)
 *    ├─ halo, shock: brillo de fondo y onda expansiva
 *    ├─ lights: key / fill / rim / top / pulso
 *    └─ float (flotación)
 *        ├─ OrbitalSystem: elipses y arcos con corredores
 *        └─ spin (orientación con quaternion)
 *            ├─ body (escala de estado)
 *            │   ├─ EnergyCore: esfera procedural, retícula, filamentos, luz interior
 *            │   ├─ InternalGyroscope: tres anillos metálicos
 *            │   ├─ CoreParticles: partículas de órbita cercana
 *            │   ├─ InternalStructure: retícula interior + soportes núcleo → paneles
 *            │   ├─ Frame: 12 rieles + 8 esquinas anodizadas (exoesqueleto)
 *            │   ├─ ExternalPanels: 6 paneles con bisel y ventana de vidrio ahumado + grabado
 *            │   ├─ SurfaceDetails: tiras emisivas sobre los rieles
 *            │   └─ WireframeField: aristas, retícula de superficie y línea de escaneo
 *            └─ particles (campo de partículas: ambiente / desintegración)
 *
 * Al separarse, cada pieza se mueve en su propia dirección (paneles por su normal, rieles por la
 * diagonal de su arista, esquinas por la diagonal del cubo) y los soportes se estiran: la vista
 * explosionada sigue siendo coherente.
 */

const FACE_NORMALS = [
  new THREE.Vector3(1, 0, 0), new THREE.Vector3(-1, 0, 0),
  new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, -1, 0),
  new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, -1),
];
const Z = new THREE.Vector3(0, 0, 1);
const Y = new THREE.Vector3(0, 1, 0);
const X = new THREE.Vector3(1, 0, 0);

// Medidas (cubo de lado 2): los paneles ocupan ±0.81 y los rieles el canal entre 0.83 y 1.
const PANEL = 1.62;
const WINDOW = 1.1;
const RAIL = 0.915; // centro de los rieles y esquinas
const RAIL_W = 0.17;
const PANEL_OUT = 0.985; // superficie exterior del panel (un poco hundida respecto al riel)
const PANEL_DEPTH = 0.12;
const CORE_R = 0.42;

/** Radio que ocupa el cubo girando, con separación `explode` y apertura `reveal` (unidades del cuerpo). */
export function cubeExtent(explode, reveal) {
  return Math.sqrt(3) * (RAIL + RAIL_W / 2) * (1 + explode * 0.74 + reveal * 0.12) + explode * 0.25;
}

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

/** Cuadrado redondeado centrado (para el marco del panel y su ventana). */
function roundedSquare(size, r, shape = new THREE.Shape()) {
  const h = size / 2;
  shape.moveTo(-h + r, -h);
  shape.lineTo(h - r, -h);
  shape.quadraticCurveTo(h, -h, h, -h + r);
  shape.lineTo(h, h - r);
  shape.quadraticCurveTo(h, h, h - r, h);
  shape.lineTo(-h + r, h);
  shape.quadraticCurveTo(-h, h, -h, h - r);
  shape.lineTo(-h, -h + r);
  shape.quadraticCurveTo(-h, -h, -h + r, -h);
  return shape;
}

/** Marco del panel: cuadrado biselado con una ventana. Su cara exterior queda en z = 0. */
function panelGeometry(lowPoly) {
  const shape = roundedSquare(PANEL, 0.1);
  shape.holes.push(roundedSquare(WINDOW, 0.09, new THREE.Path()));
  const bevel = 0.022;
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: PANEL_DEPTH - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel,
    bevelSegments: lowPoly ? 1 : 3, curveSegments: lowPoly ? 4 : 8,
  });
  geo.translate(0, 0, -(PANEL_DEPTH - bevel));
  return geo;
}

/** Rieles (12), tiras de detalle (24) y esquinas (8): posiciones base sobre el cubo. */
function frameLayout() {
  const rails = [];
  const strips = [];
  for (let axis = 0; axis < 3; axis++) {
    const [a1, a2] = [0, 1, 2].filter((k) => k !== axis);
    for (const s1 of [-1, 1]) {
      for (const s2 of [-1, 1]) {
        const p = [0, 0, 0];
        p[a1] = s1 * RAIL;
        p[a2] = s2 * RAIL;
        rails.push({ axis, pos: new THREE.Vector3(...p) });
        // Una tira emisiva en cada cara exterior del riel.
        for (const [outer, sign] of [[a1, s1], [a2, s2]]) {
          const q = [...p];
          q[outer] += sign * (RAIL_W / 2 + 0.004);
          const scale = [0, 0, 0];
          scale[axis] = 0.46;
          scale[outer] = 0.008;
          scale[outer === a1 ? a2 : a1] = 0.026;
          strips.push({ pos: new THREE.Vector3(...q), scale: new THREE.Vector3(...scale), base: new THREE.Vector3(...p) });
        }
      }
    }
  }
  const corners = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) corners.push(new THREE.Vector3(x, y, z).multiplyScalar(RAIL));
  return { rails, strips, corners };
}

const RAIL_QUATS = [
  new THREE.Quaternion(),
  new THREE.Quaternion().setFromAxisAngle(Z, Math.PI / 2),
  new THREE.Quaternion().setFromAxisAngle(Y, Math.PI / 2),
];

const tmpM = new THREE.Matrix4();
const tmpP = new THREE.Vector3();
const tmpS = new THREE.Vector3();
const tmpQ = new THREE.Quaternion();
const ONE = new THREE.Vector3(1, 1, 1);
const IDENTITY = new THREE.Quaternion();

export function createCubeRig(quality) {
  const disposables = [];
  const keep = (x) => { disposables.push(x); return x; };
  const lowPoly = quality.key === 'low';
  const named = (name, ...children) => {
    const g = new THREE.Group();
    g.name = name;
    if (children.length) g.add(...children);
    return g;
  };

  const root = named('B27Root');
  const float = named('Float');
  const spin = named('Spin');
  const body = named('Body');
  root.add(float);
  float.add(spin);
  spin.add(body);

  const mats = createMaterials(quality, keep);
  const edgeMat = keep(new THREE.LineBasicMaterial({ color: MINT, transparent: true, opacity: 0.3, toneMapped: false, depthWrite: false }));
  const gridMat = keep(new THREE.LineBasicMaterial({ color: MINT, transparent: true, opacity: 0, toneMapped: false, depthWrite: false }));
  const innerMat = keep(new THREE.LineBasicMaterial({ color: MINT, transparent: true, opacity: 0.12, toneMapped: false, depthWrite: false }));

  // ── Núcleo energético y su sistema interior ──
  const core = createEnergyCore(quality, keep);
  const gyroscope = named('InternalGyroscope', core.gyroscope);
  const coreParticles = named('CoreParticles', core.particles.points);
  const glowTexture = keep(createGlowTexture());
  const coreGlow = new THREE.Sprite(keep(new THREE.SpriteMaterial({
    map: glowTexture, color: MINT, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  })));
  coreGlow.scale.setScalar(1.7);
  core.group.name = 'EnergyCore';
  core.group.add(coreGlow);

  // ── Estructura interior: retícula + soportes del núcleo a cada panel ──
  const inner = new THREE.LineSegments(keep(new THREE.EdgesGeometry(keep(new THREE.BoxGeometry(1.5, 1.5, 1.5)))), innerMat);
  const struts = new THREE.InstancedMesh(keep(new THREE.CylinderGeometry(0.022, 0.022, 1, lowPoly ? 6 : 10)), mats.strut, 6);
  const internalStructure = named('InternalStructure', inner, struts);

  // ── Exoesqueleto: rieles y esquinas anodizados ──
  const layout = frameLayout();
  const rails = new THREE.InstancedMesh(keep(new RoundedBoxGeometry(1.66, RAIL_W, RAIL_W, 2, 0.03)), mats.frame, layout.rails.length);
  const corners = new THREE.InstancedMesh(keep(new RoundedBoxGeometry(0.2, 0.2, 0.2, 2, 0.045)), mats.frame, layout.corners.length);
  const frame = named('Frame', rails, corners);
  const strips = new THREE.InstancedMesh(keep(new THREE.BoxGeometry(1, 1, 1)), mats.accent, layout.strips.length);
  const surfaceDetails = named('SurfaceDetails', strips);

  // ── Paneles exteriores ──
  const panelGeo = keep(panelGeometry(lowPoly));
  const windowGeo = keep(new THREE.PlaneGeometry(WINDOW, WINDOW));
  const decalGeo = keep(new THREE.PlaneGeometry(WINDOW * 0.98, WINDOW * 0.98));
  const textures = createFaceTextures().map(keep);
  const externalPanels = named('ExternalPanels');
  const faces = FACE_NORMALS.map((normal, i) => {
    const group = new THREE.Group();
    group.quaternion.setFromUnitVectors(Z, normal);
    const panel = new THREE.Mesh(panelGeo, mats.panel);
    const glass = new THREE.Mesh(windowGeo, mats.glass);
    glass.position.z = -0.055;
    const decalMat = keep(new THREE.MeshBasicMaterial({
      map: textures[i], color: MINT, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false,
      polygonOffset: true, polygonOffsetFactor: -2,
    }));
    const decal = new THREE.Mesh(decalGeo, decalMat);
    decal.position.z = -0.052;
    decal.renderOrder = 2;
    group.add(panel, glass, decal);
    group.userData = { normal, base: group.quaternion.clone(), decalMat, sign: i % 2 ? -1 : 1, index: i };
    externalPanels.add(group);
    return group;
  });

  // ── Campo de líneas: aristas, retícula y escaneo ──
  const edges = new THREE.LineSegments(keep(new THREE.EdgesGeometry(keep(new THREE.BoxGeometry(2.006, 2.006, 2.006)))), edgeMat);
  const grid = new THREE.LineSegments(keep(gridGeometry(1.03, 6)), gridMat);
  const scanLineMat = keep(new THREE.LineBasicMaterial({ color: MINT, transparent: true, opacity: 0, toneMapped: false, depthWrite: false }));
  const scanPlaneMat = keep(new THREE.MeshBasicMaterial({
    color: MINT, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  }));
  const scanLine = new THREE.LineLoop(keep(new THREE.BufferGeometry().setFromPoints(
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => new THREE.Vector3(x * 1.1, 0, z * 1.1)),
  )), scanLineMat);
  const scanPlane = new THREE.Mesh(keep(new THREE.PlaneGeometry(2.2, 2.2)), scanPlaneMat);
  scanPlane.rotation.x = -Math.PI / 2;
  const scan = named('Scan', scanLine, scanPlane);
  scan.visible = false;
  const wireframeField = named('WireframeField', edges, grid, scan);

  body.add(core.group, gyroscope, coreParticles, internalStructure, frame, externalPanels, surfaceDetails, wireframeField);

  // ── Partículas del campo (ambiente / desintegración) ──
  const particles = createParticles(quality.particles);
  disposables.push(particles);
  spin.add(particles.points);

  // ── Sistema orbital ──
  const orbital = createOrbitalSystem(quality.key, keep, MINT);
  orbital.group.name = 'OrbitalSystem';
  float.add(orbital.group);

  // ── Entorno reactivo, halo y onda ──
  const env = createEnvironmentField(keep, MINT);
  env.mesh.name = 'ReactiveEnvironment';
  root.add(env.mesh);

  const halo = new THREE.Sprite(keep(new THREE.SpriteMaterial({
    map: glowTexture, color: MINT, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  })));
  halo.scale.setScalar(7.5);
  halo.position.z = -1.6;
  halo.visible = quality.halo;
  root.add(halo);

  const shockMat = keep(new THREE.MeshBasicMaterial({
    color: MINT, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
  }));
  const shock = new THREE.Mesh(keep(new THREE.RingGeometry(0.985, 1, 128)), shockMat);
  shock.visible = false;
  root.add(shock);

  // ── Iluminación ──
  // key: principal cálida y moderada (sin destellos blancos) · fill: fría y amplia para que las
  // caras oscuras no se pierdan · rim: contraluz verde · top: recorte superior trasero ·
  // pulse: destello con las ondas · core.light (dentro del cubo): ilumina paneles y soportes.
  const lights = named('Lights');
  const ambient = new THREE.AmbientLight('#cfe9dc', 0.2);
  const hemi = new THREE.HemisphereLight('#dff7ea', '#0b1210', 0.55);
  const key = new THREE.DirectionalLight('#fff4e6', 1.6);
  key.position.set(4, 4.5, 6);
  const fill = new THREE.DirectionalLight('#a8d8ff', 0.9);
  fill.position.set(-6, 0.5, 4);
  const top = new THREE.DirectionalLight('#e8fff4', 0.8);
  top.position.set(0.5, 6, -5);
  const rim = new THREE.PointLight(MINT, 14, 14, 2);
  rim.position.set(-2.6, 2.2, -3.2);
  const pulse = new THREE.PointLight(MINT, 0, 10, 2);
  pulse.position.set(0, 0, 3.2);
  lights.add(ambient, hemi, key, fill, top, rim, pulse);
  root.add(lights);
  const baseIntensity = { ambient: 0.2, hemi: 0.55, key: 1.6, fill: 0.9, top: 0.8, rim: 14 };

  // ── Disposición de la estructura (solo se recalcula si cambia) ──
  const faceDist = new Float32Array(6);
  let lastKey = '';
  function updateStructure({ explode, reveal, twist }) {
    const key = `${explode.toFixed(4)}|${twist.toFixed(4)}|${Array.from(reveal, (r) => r.toFixed(4)).join(',')}`;
    if (key === lastKey) return;
    lastKey = key;
    let avgReveal = 0;
    for (let i = 0; i < 6; i++) avgReveal += reveal[i] / 6;

    for (const face of faces) {
      const { normal, base, sign, index } = face.userData;
      const r = reveal[index];
      const dist = PANEL_OUT + r * 0.42 + explode * 1.25;
      faceDist[index] = dist;
      face.position.copy(normal).multiplyScalar(dist);
      face.quaternion.copy(base);
      if (explode > 0.001 || twist > 0.001 || r > 0.001) {
        tmpQ.setFromAxisAngle(Z, sign * (explode * 0.22 + twist * 0.7));
        face.quaternion.multiply(tmpQ);
        // Al revelarse, el panel se abre apenas como un pétalo.
        tmpQ.setFromAxisAngle(X, sign * r * 0.16);
        face.quaternion.multiply(tmpQ);
      }
    }

    // Rieles y tiras: por la diagonal de su arista; esquinas: por la diagonal del cubo (un poco más).
    const kr = 1 + explode * 0.62 + avgReveal * 0.1;
    const kc = 1 + explode * 0.74 + avgReveal * 0.12;
    layout.rails.forEach((rail, i) => {
      tmpP.copy(rail.pos).multiplyScalar(kr);
      rails.setMatrixAt(i, tmpM.compose(tmpP, RAIL_QUATS[rail.axis], ONE));
    });
    layout.strips.forEach((strip, i) => {
      tmpP.copy(strip.base).multiplyScalar(kr).add(strip.pos).sub(strip.base);
      strips.setMatrixAt(i, tmpM.compose(tmpP, IDENTITY, strip.scale));
    });
    layout.corners.forEach((corner, i) => {
      tmpP.copy(corner).multiplyScalar(kc);
      corners.setMatrixAt(i, tmpM.compose(tmpP, IDENTITY, ONE));
    });
    rails.instanceMatrix.needsUpdate = true;
    strips.instanceMatrix.needsUpdate = true;
    corners.instanceMatrix.needsUpdate = true;

    // Soportes: del núcleo a la cara interior de cada panel; se estiran con la separación.
    FACE_NORMALS.forEach((n, i) => {
      const inside = faceDist[i] - PANEL_DEPTH;
      const len = Math.max(0.01, inside - CORE_R);
      tmpP.copy(n).multiplyScalar(CORE_R + len / 2);
      tmpQ.setFromUnitVectors(Y, n);
      tmpS.set(1, len, 1);
      struts.setMatrixAt(i, tmpM.compose(tmpP, tmpQ, tmpS));
    });
    struts.instanceMatrix.needsUpdate = true;

    // Las aristas siguen el borde exterior de los rieles; la retícula, la superficie.
    edges.scale.setScalar((RAIL * kr + RAIL_W / 2 + 0.003) / 1.003);
    grid.scale.setScalar(1 + explode * 0.62);
    inner.scale.setScalar(1 + explode * 0.25 + avgReveal * 0.05);
  }
  updateStructure({ explode: 0, reveal: new Float32Array(6), twist: 0 });
  for (const mesh of [rails, corners, strips, struts]) mesh.frustumCulled = false; // las instancias se mueven

  return {
    root, float, spin, body, faces, core, orbital, env, particles, halo, coreGlow, shock, scan, edges, grid,
    layers: { internalStructure, frame, externalPanels, surfaceDetails, wireframeField, gyroscope, coreParticles },
    materials: {
      ...mats, edgeMat, gridMat, innerMat, shockMat, scanLineMat, scanPlaneMat,
      halo: halo.material, coreGlow: coreGlow.material,
    },
    lights: { ambient, hemi, key, fill, top, rim, pulse, base: baseIntensity },
    updateStructure,
    dispose() {
      for (const d of disposables) d.dispose?.();
      rails.dispose();
      corners.dispose();
      strips.dispose();
      struts.dispose();
    },
  };
}
