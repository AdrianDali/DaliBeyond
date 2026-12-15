import * as THREE from 'three';

/**
 * Sistema orbital: elipses completas y arcos parciales en 3D, cada uno con su inclinación y
 * velocidad, más "corredores" (puntos con estela) que recorren sus trayectorias. Enmarca el cubo
 * sin competir con él: líneas finas, opacidad baja y reacción al núcleo (expansión, brillo).
 *
 * Las trayectorias viven en el plano XZ de su grupo; el grupo aplica la inclinación y el giro.
 * Los corredores se calculan en CPU (pocas decenas de vértices por cuadro).
 */

const runnerVertex = /* glsl */ `
  attribute float aAlpha;
  uniform float uPixel;
  varying float vAlpha;
  void main() {
    vAlpha = aAlpha;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (1.5 + aAlpha * 3.5) * uPixel * (10.0 / -mv.z);
  }
`;
const runnerFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    gl_FragColor = vec4(uColor, smoothstep(0.5, 0.0, d) * vAlpha * uOpacity);
  }
`;

// a, b: semiejes · arc: fracción de la elipse dibujada · tilt: [x, z] · speed: rad/s del grupo
// runners: corredores · runSpeed: vueltas/s de los corredores · dashed: trazo punteado
const ORBITS = [
  { a: 2.3, b: 2.05, arc: 1, tilt: [1.2, 0.32], speed: 0.05, runners: 2, runSpeed: 0.05 },
  { a: 2.55, b: 2.2, arc: 1, tilt: [1.85, -0.42], speed: -0.035, runners: 1, runSpeed: -0.038, dashed: true },
  { a: 2.15, b: 2.15, arc: 0.38, tilt: [0.5, 0.9], speed: 0.12, runners: 1, runSpeed: 0.09 },
  { a: 2.75, b: 2.4, arc: 0.24, tilt: [1.45, 1.6], speed: -0.09, runners: 1, runSpeed: -0.07 },
];
const TRAIL = 10;

/** Cantidad de órbitas por perfil de calidad. */
const COUNT = { ultra: 4, high: 4, medium: 3, low: 2 };

export const ORBIT_RADIUS = Math.max(...ORBITS.map((o) => o.a));

export function createOrbitalSystem(qualityKey, keep, color) {
  const group = new THREE.Group();
  const lineMat = keep(new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.2, depthWrite: false, toneMapped: false }));
  const dashMat = keep(new THREE.LineDashedMaterial({ color, transparent: true, opacity: 0.2, depthWrite: false, toneMapped: false, dashSize: 0.06, gapSize: 0.08 }));
  const runnerUniforms = { uColor: { value: new THREE.Color(color) }, uOpacity: { value: 0.8 }, uPixel: { value: 1 } };
  const runnerMat = keep(new THREE.ShaderMaterial({
    vertexShader: runnerVertex, fragmentShader: runnerFragment, uniforms: runnerUniforms,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  }));

  const orbits = ORBITS.slice(0, COUNT[qualityKey] ?? 2).map((o, i) => {
    const pivot = new THREE.Group();
    pivot.rotation.set(o.tilt[0], 0, o.tilt[1]);
    const spinner = new THREE.Group();
    pivot.add(spinner);
    const start = i * 1.7;
    const curve = new THREE.EllipseCurve(0, 0, o.a, o.b, start, start + o.arc * Math.PI * 2, false, 0);
    const pts = curve.getPoints(o.arc === 1 ? 200 : Math.ceil(200 * o.arc)).map((p) => new THREE.Vector3(p.x, 0, p.y));
    const geo = keep(new THREE.BufferGeometry().setFromPoints(pts));
    const line = o.arc === 1 ? new THREE.LineLoop(geo, o.dashed ? dashMat : lineMat) : new THREE.Line(geo, lineMat);
    if (o.dashed) line.computeLineDistances();
    spinner.add(line);

    const n = o.runners * TRAIL;
    const positions = new Float32Array(n * 3);
    const alpha = new Float32Array(n);
    for (let r = 0; r < o.runners; r++) for (let k = 0; k < TRAIL; k++) alpha[r * TRAIL + k] = (1 - k / TRAIL) ** 2;
    const runGeo = keep(new THREE.BufferGeometry());
    runGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    runGeo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));
    runGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), o.a * 2);
    const runners = new THREE.Points(runGeo, runnerMat);
    runners.frustumCulled = false;
    spinner.add(runners);
    group.add(pivot);
    return { ...o, pivot, spinner, start, runners, positions, phase: i * 2.1 };
  });

  /**
   * @param {number} time  segundos
   * @param {number} dt    delta
   * @param {{expand:number, energy:number, opacity:number, speed:number, color:THREE.Color, pixel:number}} s
   */
  function update(time, dt, s) {
    const scale = 1 + s.expand * 0.45;
    group.scale.setScalar(scale);
    lineMat.color.copy(s.color);
    dashMat.color.copy(s.color);
    runnerUniforms.uColor.value.copy(s.color);
    const op = (0.1 + s.energy * 0.16 + s.expand * 0.12) * s.opacity;
    lineMat.opacity = op;
    dashMat.opacity = op * 1.2;
    runnerUniforms.uOpacity.value = Math.min(1, (0.45 + s.energy * 0.6) * s.opacity);
    runnerUniforms.uPixel.value = s.pixel;
    group.visible = s.opacity > 0.01;
    for (const o of orbits) {
      o.spinner.rotation.y += o.speed * dt * s.speed * (1 + s.energy * 1.5);
      // Los corredores aceleran con el núcleo y se quedan dentro del arco que recorren.
      o.phase += o.runSpeed * Math.PI * 2 * dt * s.speed * (1 + s.energy * 2);
      const span = o.arc * Math.PI * 2;
      for (let r = 0; r < o.runners; r++) {
        for (let k = 0; k < TRAIL; k++) {
          let u = o.phase + (r / o.runners) * span - k * 0.022 * Math.sign(o.runSpeed);
          if (o.arc < 1) u = ((((u % span) + span) % span));
          const angle = o.start + u;
          const idx = (r * TRAIL + k) * 3;
          o.positions[idx] = Math.cos(angle) * o.a;
          o.positions[idx + 1] = 0;
          o.positions[idx + 2] = Math.sin(angle) * o.b;
        }
      }
      o.runners.geometry.attributes.position.needsUpdate = true;
    }
    return scale;
  }

  return { group, orbits, update, materials: { lineMat, dashMat, runnerMat } };
}
