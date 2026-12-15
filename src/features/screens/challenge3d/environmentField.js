import * as THREE from 'three';

/**
 * Entorno reactivo: un triángulo a pantalla completa dibujado antes que todo (detrás del cubo).
 * Es parte de la escena 3D, no un degradado CSS: sigue la posición proyectada del cubo, se
 * ilumina con el núcleo, muestra un campo geométrico de puntos con paralaje de cámara y propaga
 * las ondas expansivas.
 *
 * Es translúcido: debajo siguen los fondos del HTML (video de la escena, degradado de espera).
 */

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = position.xy * 0.5 + 0.5;
    gl_Position = vec4(position.xy, 0.9999, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec2 uCenter;     // posición del cubo en NDC
  uniform vec2 uResolution; // px
  uniform vec2 uParallax;   // desplazamiento por la órbita de cámara
  uniform float uRadius;    // radio aparente del cubo (fracción de la altura)
  uniform float uEnergy;
  uniform float uCharge;
  uniform float uShock;     // 0–1 progreso de la onda; <0 sin onda
  uniform float uTime;
  uniform float uGlow;
  uniform float uDots;
  uniform float uDim;       // oscurecimiento de bordes (viñeta)
  uniform vec3 uColor;
  varying vec2 vUv;

  void main() {
    vec2 px = vUv * uResolution;
    vec2 center = (uCenter * 0.5 + 0.5) * uResolution;
    float h = uResolution.y;
    float d = length(px - center) / h; // distancia en alturas de pantalla

    // Luz localizada detrás del cubo.
    float glow = exp(-pow(d / max(0.05, uRadius * 1.5), 2.0)) * (0.07 + uEnergy * 0.07 + uCharge * 0.07) * uGlow;

    // Campo de puntos en retícula, visible solo alrededor del cubo y con paralaje.
    float cell = h / 26.0;
    vec2 g = px + uParallax * h * 0.04;
    vec2 q = mod(g, cell) - cell * 0.5;
    float dot = smoothstep(1.6, 0.4, length(q));
    float field = smoothstep(uRadius * 3.2, uRadius * 0.9, d) * smoothstep(uRadius * 0.55, uRadius * 1.05, d);
    float twinkle = 0.6 + 0.4 * sin(uTime * 0.8 + floor(g.x / cell) * 1.7 + floor(g.y / cell) * 2.3);
    float dots = dot * field * twinkle * (0.05 + uCharge * 0.07) * uDots;

    // Onda expansiva: anillo que recorre el campo y enciende los puntos que toca.
    float ripple = 0.0;
    if (uShock >= 0.0) {
      float r = uRadius * (1.0 + uShock * 5.0);
      float band = exp(-pow((d - r) / (0.012 + uShock * 0.03), 2.0));
      ripple = band * (1.0 - uShock) * 0.22;
      dots += dot * band * (1.0 - uShock) * 0.5 * uDots;
    }

    // Viñeta: concentra la mirada en el cubo sin tapar el contenido HTML.
    float vig = smoothstep(0.55, 1.25, length((vUv - 0.5) * vec2(uResolution.x / h, 1.0))) * uDim;

    vec3 col = uColor * (glow + dots + ripple);
    if (glow + dots + ripple + vig <= 0.001) discard;
    // Salida premultiplicada (blending personalizado): luz aditiva + viñeta que oscurece.
    gl_FragColor = vec4(col, clamp(vig, 0.0, 1.0));
  }
`;

export function createEnvironmentField(keep, color) {
  const geometry = keep(new THREE.BufferGeometry());
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const uniforms = {
    uCenter: { value: new THREE.Vector2() },
    uResolution: { value: new THREE.Vector2(1920, 1080) },
    uParallax: { value: new THREE.Vector2() },
    uRadius: { value: 0.25 },
    uEnergy: { value: 0 },
    uCharge: { value: 0 },
    uShock: { value: -1 },
    uTime: { value: 0 },
    uGlow: { value: 1 },
    uDots: { value: 1 },
    uDim: { value: 0.35 },
    uColor: { value: new THREE.Color(color) },
  };
  const material = keep(new THREE.ShaderMaterial({
    // Opaco a efectos de orden (se dibuja primero, renderOrder −10) pero con mezcla propia.
    vertexShader, fragmentShader, uniforms, transparent: false, depthTest: false, depthWrite: false, toneMapped: false,
    // color: suma la luz (src·1) y oscurece por la viñeta (dst·(1-a)); alfa del lienzo: se acumula.
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.OneFactor,
    blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  }));
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return { mesh, uniforms };
}
