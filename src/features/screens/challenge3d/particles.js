import * as THREE from 'three';

/**
 * Partículas reactivas: un solo THREE.Points con BufferGeometry y un shader propio. Todo el
 * movimiento ocurre en la GPU; la CPU solo actualiza unos cuantos uniforms por cuadro.
 *
 * Cada partícula tiene dos destinos y se mezcla entre ellos con uForm:
 *  - una órbita alrededor del cubo (ambiente)
 *  - un punto sobre la superficie del cubo (cubo de partículas / reconstrucción)
 */

const vertexShader = /* glsl */ `
  attribute vec3 aSurface;
  attribute vec4 aOrbit; // radio, fase, velocidad, altura
  attribute float aSeed;
  uniform float uTime;
  uniform float uForm;
  uniform float uSpread;
  uniform float uBurst;
  uniform float uScale;
  uniform float uPixel;
  uniform float uEnergy;
  uniform float uSize;
  varying float vAlpha;

  void main() {
    float angle = aOrbit.y + uTime * aOrbit.z;
    float radius = aOrbit.x * uSpread;
    vec3 orbit = vec3(cos(angle) * radius, aOrbit.w * uSpread + sin(uTime * 0.3 + aSeed * 6.28) * 0.08, sin(angle) * radius);
    // En la superficie del cubo cada partícula vibra apenas para que se sienta viva.
    vec3 surface = aSurface * uScale * (1.0 + 0.015 * sin(uTime * 2.0 + aSeed * 40.0));
    // La transición no es lineal para todas: cada una llega con un desfase propio.
    float form = smoothstep(aSeed * 0.35, 0.65 + aSeed * 0.35, uForm);
    vec3 pos = mix(orbit, surface, form);
    pos += normalize(pos + 0.0001) * uBurst * (0.6 + aSeed);

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    float size = mix(2.2, 3.4, aSeed) * (1.0 + uEnergy * 0.5) * mix(1.0, 1.6, form);
    gl_PointSize = size * uSize * uPixel * (10.0 / -mv.z);
    vAlpha = mix(0.35, 0.9, aSeed) * mix(0.5, 1.0, form) * (0.6 + uEnergy * 0.4) * mix(1.0, 1.6, form);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vAlpha;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    float soft = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(uColor, soft * vAlpha * uOpacity);
  }
`;

function randomSurfacePoint(half) {
  // Punto uniforme sobre las 6 caras de un cubo de lado 2·half.
  const face = Math.floor(Math.random() * 6);
  const u = (Math.random() * 2 - 1) * half;
  const v = (Math.random() * 2 - 1) * half;
  const s = face % 2 ? -half : half;
  if (face < 2) return [s, u, v];
  if (face < 4) return [u, s, v];
  return [u, v, s];
}

/**
 * @param {number} count
 * @param {{half?: number, rMin?: number, rSpan?: number, height?: number, size?: number}} [options]
 *   half: medio lado del cubo destino; rMin/rSpan: radio de órbita; height: dispersión vertical;
 *   size: multiplicador del tamaño de punto (las partículas internas del núcleo son más finas).
 */
export function createParticles(count, { half = 1, rMin = 2.2, rSpan = 3.4, height = 1.6, size = 1 } = {}) {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const surface = new Float32Array(count * 3);
  const orbit = new Float32Array(count * 4);
  const seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const [x, y, z] = randomSurfacePoint(half);
    surface.set([x, y, z], i * 3);
    const r = rMin + Math.pow(Math.random(), 0.7) * rSpan;
    orbit.set([r, Math.random() * Math.PI * 2, (0.03 + Math.random() * 0.08) * (Math.random() < 0.5 ? -1 : 1), (Math.random() * 2 - 1) * height], i * 4);
    seed[i] = Math.random();
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aSurface', new THREE.BufferAttribute(surface, 3));
  geometry.setAttribute('aOrbit', new THREE.BufferAttribute(orbit, 4));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  // Los vértices se calculan en el shader: el volumen de recorte debe abarcar toda la órbita.
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), (rMin + rSpan) * 2 + height);

  const uniforms = {
    uTime: { value: 0 },
    uForm: { value: 0 },
    uSpread: { value: 1 },
    uBurst: { value: 0 },
    uScale: { value: 1 },
    uPixel: { value: 1 },
    uEnergy: { value: 0 },
    uColor: { value: new THREE.Color('#5EDC97') },
    uOpacity: { value: 1 },
    uSize: { value: size },
  };
  const material = new THREE.ShaderMaterial({
    vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return {
    points,
    uniforms,
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
