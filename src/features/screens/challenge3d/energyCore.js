import * as THREE from 'three';

import { createParticles } from './particles';

/**
 * Núcleo energético: el corazón del cubo. Capas (cada una con su propio movimiento):
 *  - shell: esfera procedural (shader) con plasma, fresnel y deformación; puede volverse cubo (morph)
 *  - lattice: icosaedro de líneas que gira en sentido contrario
 *  - gyroscope: tres anillos metálicos sobre ejes distintos
 *  - filaments: filamentos de energía con pulsos que viajan hacia afuera
 *  - particles: partículas en órbita cercana
 *  - light: luz interior que ilumina paneles y estructura conforme el núcleo se intensifica
 */

const NOISE = /* glsl */ `
  float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x) {
    vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p) { float v = 0.0; float a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
`;

const shellVertex = /* glsl */ `
  uniform float uTime;
  uniform float uPower;
  uniform float uMorph;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vPos;
  ${NOISE}
  void main() {
    vec3 p = position;
    // Morph: proyecta la esfera sobre un cubo (transformación de la forma).
    vec3 a = abs(normalize(p));
    vec3 cube = normalize(p) / max(max(a.x, a.y), a.z) * 0.36;
    p = mix(p, cube, uMorph);
    float n = fbm(normalize(position) * 2.4 + uTime * 0.35);
    p += normalize(position) * (n - 0.5) * 0.07 * (0.4 + uPower) * (1.0 - uMorph * 0.7);
    vPos = normalize(position);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

const shellFragment = /* glsl */ `
  uniform float uTime;
  uniform float uPower;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vPos;
  ${NOISE}
  void main() {
    float fres = pow(1.0 - max(dot(normalize(vNormal), normalize(vView)), 0.0), 2.2);
    float plasma = fbm(vPos * 3.2 + vec3(0.0, uTime * 0.25, uTime * 0.18));
    float veins = smoothstep(0.48, 0.52, fbm(vPos * 6.0 - uTime * 0.2));
    vec3 col = mix(uColorA, uColorB, plasma);
    col += uColorB * veins * 0.35;
    col *= 0.35 + uPower * 0.9;
    col += uColorB * fres * (0.6 + uPower * 1.4);
    gl_FragColor = vec4(col, 1.0);
  }
`;

const filamentVertex = /* glsl */ `
  attribute float aT;
  attribute float aSeed;
  varying float vT;
  varying float vSeed;
  void main() { vT = aT; vSeed = aSeed; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const filamentFragment = /* glsl */ `
  uniform float uTime;
  uniform float uPower;
  uniform vec3 uColor;
  varying float vT;
  varying float vSeed;
  void main() {
    float head = fract(uTime * (0.25 + vSeed * 0.3) + vSeed);
    float pulse = smoothstep(0.18, 0.0, abs(vT - head));
    float base = 0.12 * (1.0 - vT);
    gl_FragColor = vec4(uColor, (base + pulse) * uPower);
  }
`;

/** Filamentos: curvas desde el núcleo hacia la estructura, como una sola geometría. */
function filamentGeometry(count, random) {
  const pos = [];
  const ts = [];
  const seeds = [];
  const steps = 18;
  for (let i = 0; i < count; i++) {
    const dir = new THREE.Vector3(random() * 2 - 1, random() * 2 - 1, random() * 2 - 1).normalize();
    const side = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0.3)).normalize();
    const curve = new THREE.CatmullRomCurve3([
      dir.clone().multiplyScalar(0.34),
      dir.clone().multiplyScalar(0.55).addScaledVector(side, 0.12 * (random() - 0.5)),
      dir.clone().multiplyScalar(0.68).addScaledVector(side, 0.18 * (random() - 0.5)),
      dir.clone().multiplyScalar(0.8),
    ]);
    const pts = curve.getPoints(steps);
    const seed = random();
    for (let s = 0; s < steps; s++) {
      pos.push(...pts[s].toArray(), ...pts[s + 1].toArray());
      ts.push(s / steps, (s + 1) / steps);
      seeds.push(seed, seed);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aT', new THREE.Float32BufferAttribute(ts, 1));
  g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seeds, 1));
  return g;
}

export function createEnergyCore(quality, keep, random = Math.random) {
  const group = new THREE.Group();

  const shellUniforms = {
    uTime: { value: 0 }, uPower: { value: 0.3 }, uMorph: { value: 0 },
    uColorA: { value: new THREE.Color('#060402') }, uColorB: { value: new THREE.Color('#E8C583') },
  };
  const shell = new THREE.Mesh(
    keep(new THREE.IcosahedronGeometry(0.36, quality.key === 'low' ? 3 : 5)),
    keep(new THREE.ShaderMaterial({ vertexShader: shellVertex, fragmentShader: shellFragment, uniforms: shellUniforms, toneMapped: false })),
  );
  group.add(shell);

  const latticeMat = keep(new THREE.LineBasicMaterial({ color: '#E8C583', transparent: true, opacity: 0.4, toneMapped: false, depthWrite: false }));
  const lattice = new THREE.LineSegments(keep(new THREE.EdgesGeometry(keep(new THREE.IcosahedronGeometry(0.5, 1)))), latticeMat);
  group.add(lattice);

  const gyroMat = keep(new THREE.MeshStandardMaterial({ color: '#2b3833', metalness: 1, roughness: 0.32, emissive: new THREE.Color('#E8C583'), emissiveIntensity: 0.15, envMapIntensity: 1 }));
  const gyroscope = new THREE.Group();
  const gyroRings = [0.62, 0.71, 0.8].map((r, i) => {
    const ring = new THREE.Mesh(keep(new THREE.TorusGeometry(r, 0.011 + i * 0.002, 8, 96)), gyroMat);
    ring.rotation.set(i === 0 ? Math.PI / 2 : 0, i === 1 ? Math.PI / 2 : 0, 0);
    const pivot = new THREE.Group();
    pivot.add(ring);
    pivot.userData = { axis: new THREE.Vector3(i === 0 ? 1 : 0.3, i === 1 ? 1 : 0.2, i === 2 ? 1 : 0.4).normalize(), speed: [0.5, -0.38, 0.27][i] };
    gyroscope.add(pivot);
    return pivot;
  });
  group.add(gyroscope);

  const filamentUniforms = { uTime: { value: 0 }, uPower: { value: 0.3 }, uColor: { value: new THREE.Color('#E8C583') } };
  const filaments = new THREE.LineSegments(
    keep(filamentGeometry(quality.key === 'low' ? 8 : 16, random)),
    keep(new THREE.ShaderMaterial({ vertexShader: filamentVertex, fragmentShader: filamentFragment, uniforms: filamentUniforms,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })),
  );
  group.add(filaments);

  const particles = createParticles(Math.round(quality.particles * 0.25), { half: 0.36, rMin: 0.45, rSpan: 0.45, height: 0.35, size: 0.7 });
  keep(particles);
  group.add(particles.points);

  const light = new THREE.PointLight('#E8C583', 0, 3.2, 2);
  group.add(light);

  return {
    group, shell, lattice, gyroscope, gyroRings, filaments, particles, light,
    uniforms: { shell: shellUniforms, filaments: filamentUniforms },
    materials: { lattice: latticeMat, gyro: gyroMat },
  };
}
