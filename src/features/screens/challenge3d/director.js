import * as THREE from 'three';

import { CUBE_DEFAULTS, MATERIALS, SCENE_TIMELINE, VISUAL_STATES } from './config';

const { damp, clamp, smoothstep } = THREE.MathUtils;

/** Orientación "mirando a cámara": cara B27 al frente con NFC y la cara superior a la vista. */
const FOCUS_QUAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.38, -0.62, 0.04));
const IDLE_CYCLE = 26; // s entre transformaciones ambientales en espera

const tmpQ = new THREE.Quaternion();
const tmpV = new THREE.Vector3();
const tmpColor = new THREE.Color();
const tmpEdge = new THREE.Color();

/**
 * Controlador de la escena (CubeAnimationController + ChallengeSceneController).
 *
 * React solo le pasa entradas cuando cambian (estado visual, material de la escena, configuración);
 * cada cuadro `step()` interpola los valores animados con amortiguación dependiente del delta time
 * y los aplica directamente a los objetos de Three.js. Nada de esto re-renderiza React.
 */
export class ChallengeDirector {
  constructor(rig, { reduced = false } = {}) {
    this.rig = rig;
    this.reduced = reduced;
    this.config = { ...CUBE_DEFAULTS };
    this.input = { key: 'BOOT', since: 0, progress: 0, sceneMaterial: 'reciclado', materialOverride: null, portrait: false };
    this.time = 0;
    // Valores animados (lo que realmente se ve). Arrancan en BOOT.
    this.anim = { ...VISUAL_STATES.BOOT, ambient: 0, matT: 0, opacity: 1, roughness: 0.42, metalness: 0.55, transmission: 0, clearcoat: 0.6, burst: 0, fit: 1, cx: 0, cy: 0 };
    this.color = new THREE.Color(this.config.color);
    this.edgeColor = new THREE.Color(MATERIALS.b27.edge);
    this.quat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.4, -0.7, 0));
    this.yaw = -0.7; // giro acumulado sobre Y
    this.userQuat = new THREE.Quaternion(); // giro aplicado con la mano, que se disipa
    this.autoQuat = new THREE.Quaternion();
    this.euler = new THREE.Euler();
    this.omegaUser = new THREE.Vector3();
    this.pointer = { x: 0, y: 0, lastInteraction: -1e9, dragging: false };
    this.shockAt = -1e9;
    this.lastKey = null;
    this.perf = { frames: 0, elapsed: 0 };
    this.onPerf = null;
  }

  setInput(next) {
    Object.assign(this.input, next);
    if (next.key && next.key !== this.lastKey) {
      // Una onda expansiva marca los momentos relevantes; repetir el mismo estado no la repite.
      if (['CHALLENGE_START', 'NFC_DETECTED', 'PARTICIPANT_RECOGNIZED', 'CHALLENGE_COMPLETE'].includes(next.key)) this.triggerShock();
      this.lastKey = next.key;
    }
  }

  setPerfHandler(handler) {
    this.onPerf = handler;
  }

  setConfig(config) {
    this.config = { ...CUBE_DEFAULTS, ...config };
  }

  triggerShock() {
    if (this.reduced) return;
    this.shockAt = this.time;
    this.anim.burst = 1;
  }

  // ─── Interacción (complementaria: la escena funciona sola) ─────────────────────────────────

  pointerMove(nx, ny) {
    this.pointer.x = nx;
    this.pointer.y = ny;
    this.pointer.lastInteraction = this.time;
  }

  drag(dx, dy) {
    // Gira en ejes de mundo: arrastrar a la derecha gira sobre Y, hacia abajo sobre X.
    const k = 0.0065;
    tmpQ.setFromAxisAngle(tmpV.set(0, 1, 0), dx * k);
    this.userQuat.premultiply(tmpQ);
    tmpQ.setFromAxisAngle(tmpV.set(1, 0, 0), dy * k);
    this.userQuat.premultiply(tmpQ);
    // Velocidad para la inercia al soltar.
    this.omegaUser.set(dy * k * 30, dx * k * 30, 0);
    this.pointer.lastInteraction = this.time;
  }

  // ─── Objetivos por estado ──────────────────────────────────────────────────────────────────

  targets() {
    const { key, progress, sceneMaterial, materialOverride } = this.input;
    const t = { ...(VISUAL_STATES[key] || VISUAL_STATES.IDLE), material: 'b27', layoutY: 0 };

    if (key === 'SCENE_ACTIVE' || key === 'CHALLENGE_START') {
      // Narrativa de circularidad ligada al progreso real de la escena.
      let frame = SCENE_TIMELINE[0];
      for (const kf of SCENE_TIMELINE) if (progress >= kf.at) frame = kf;
      const { material, ...look } = frame.look;
      Object.assign(t, look);
      t.material = material === true ? sceneMaterial : material || 'b27';
      if (key === 'CHALLENGE_START') Object.assign(t, VISUAL_STATES.CHALLENGE_START, { material: 'b27' });
    }
    if (key === 'CHALLENGE_COMPLETE') { t.layoutY = 0.42; t.material = 'b27'; }
    if (key === 'IDLE' && !this.reduced) {
      // Transformación ambiental breve y ocasional; alterna entre separarse y volverse estructura.
      const cycle = Math.floor(this.time / IDLE_CYCLE);
      const phase = this.time % IDLE_CYCLE;
      const on = smoothstep(phase, 17, 18.5) * (1 - smoothstep(phase, 21.5, 23));
      if (cycle % 2) { t.wire = 0.7 * on; t.energy += 0.25 * on; } else { t.explode = 0.42 * on; t.energy += 0.3 * on; }
      if (cycle % 3 === 2) t.dissolve = 0.85 * on;
    }
    if (materialOverride) t.material = materialOverride;
    return t;
  }

  // ─── Cuadro ────────────────────────────────────────────────────────────────────────────────

  step(state, rawDelta) {
    const dt = Math.min(rawDelta, 0.05); // tras una pausa (pestaña oculta) no hay saltos
    this.time += dt;
    const { rig, config, anim, reduced } = this;
    const { camera, size } = state;
    const tgt = this.targets();
    const speed = 2.6 / Math.max(0.25, config.transition);

    for (const k of ['explode', 'wire', 'dissolve', 'energy', 'focus', 'dolly', 'spinBoost', 'light', 'scale', 'layoutX', 'layoutY', 'particleSpread']) {
      anim[k] = damp(anim[k] ?? 0, tgt[k] ?? 0, speed, dt);
    }
    anim.burst = damp(anim.burst, 0, 2.2, dt);

    // Material: el preset del estado, mezclado con lo que ajuste el laboratorio.
    const preset = MATERIALS[tgt.material] || MATERIALS.b27;
    const custom = tgt.material === 'b27';
    tmpColor.set(custom ? config.color : preset.color);
    this.color.lerp(tmpColor, 1 - Math.exp(-speed * dt));
    tmpEdge.set(preset.edge);
    this.edgeColor.lerp(tmpEdge, 1 - Math.exp(-speed * dt));
    anim.roughness = damp(anim.roughness, custom ? config.roughness : preset.roughness, speed, dt);
    anim.metalness = damp(anim.metalness, custom ? config.metalness : preset.metalness, speed, dt);
    anim.clearcoat = damp(anim.clearcoat, preset.clearcoat ?? 0.5, speed, dt);
    anim.transmission = damp(anim.transmission, preset.transmission ?? 0, speed, dt);

    // ── Composición: dónde y de qué tamaño va el cubo según el área disponible ──
    const portrait = size.height > size.width;
    const fov = damp(camera.fov, config.fov * (1 - anim.dolly * 0.18), speed, dt);
    const dist = config.cameraDistance * (1 - anim.dolly * 0.35);
    const hh = dist * Math.tan(THREE.MathUtils.degToRad(fov / 2));
    const hw = hh * (size.width / Math.max(1, size.height));
    let cx;
    let cy;
    let room;
    const anchor = this.input.anchor;
    if (anchor && IDLE_LIKE.has(this.input.key)) {
      // En la espera el HTML reserva un hueco para el cubo: se coloca y escala dentro de él.
      cx = (anchor.cx * 2 - 1) * hw;
      cy = (1 - anchor.cy * 2) * hh;
      room = Math.min(anchor.w * 2 * hw, anchor.h * 2 * hh) * 0.98;
    } else if (portrait) {
      cx = 0;
      cy = hh * (this.input.key === 'CHALLENGE_COMPLETE' ? 0.4 : 0.3);
      room = Math.min(hw * 2 * 0.86, hh * 2 * 0.34);
    } else {
      cx = hw * anim.layoutX;
      cy = hh * anim.layoutY;
      const right = (hw - Math.abs(cx)) * 2;
      room = Math.min(anim.layoutX > 0.1 ? right * 0.95 : hw * 2, hh * 2 * 0.8);
    }
    // El cubo girando ocupa ~2.9 unidades: lo escalamos al ~70 % del área disponible.
    const fit = (room * 0.7) / 2.9;
    anim.fit = damp(anim.fit, fit, 4, dt);
    anim.cx = damp(anim.cx, cx + config.offsetX, 4, dt);
    anim.cy = damp(anim.cy, cy + config.offsetY, 4, dt);

    // ── Cámara: órbita moderada, acercamientos suaves, sin movimientos bruscos ──
    const orbit = reduced ? 0 : config.orbit;
    const az = orbit * Math.sin(this.time * 0.045) + this.pointer.x * 0.06;
    const el = 0.1 + orbit * 0.35 * Math.sin(this.time * 0.031 + 1) - this.pointer.y * 0.04;
    camera.fov = fov;
    camera.position.set(Math.sin(az) * dist, Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();

    rig.root.position.set(anim.cx, anim.cy, 0);
    rig.root.scale.setScalar(anim.fit);

    // ── Flotación ──
    const amp = reduced ? 0 : config.float;
    rig.float.position.set(
      Math.sin(this.time * 0.37) * config.sway * (reduced ? 0 : 1),
      Math.sin(this.time * 0.61) * amp + Math.sin(this.time * 0.23) * amp * 0.4,
      0,
    );
    rig.float.rotation.z = reduced ? 0 : Math.sin(this.time * 0.29) * 0.03;

    // ── Rotación con quaternions ──
    // Autónoma: inclinación fija (siempre se ven tres caras) + giro continuo con velocidad
    // variable + bamboleo suave. Encima, el giro de la mano (con inercia) que se disipa solo
    // tras unos segundos sin interacción. Con enfoque, interpola hacia "cara a la cámara".
    const idleFor = this.time - this.pointer.lastInteraction;
    const autonomy = smoothstep(idleFor, 3, 6);
    const base = (reduced ? 0.04 : config.spin) * anim.spinBoost * (1 - anim.focus * 0.85);
    this.yaw += base * (1 + 0.3 * Math.sin(this.time * 0.13)) * dt;
    const wobble = reduced ? 0 : config.tumble;
    this.euler.set(
      0.42 + wobble * 0.5 * Math.sin(this.time * 0.071 + 0.6),
      this.yaw,
      wobble * 0.3 * Math.sin(this.time * 0.053),
      'YXZ',
    );
    this.autoQuat.setFromEuler(this.euler);

    // Inercia del arrastre y regreso progresivo al comportamiento autónomo.
    this.omegaUser.multiplyScalar(Math.exp(-1.8 * dt));
    tmpV.copy(this.omegaUser);
    const w = tmpV.length();
    if (w > 1e-5) {
      tmpQ.setFromAxisAngle(tmpV.normalize(), w * dt);
      this.userQuat.premultiply(tmpQ);
    }
    if (autonomy > 0) this.userQuat.slerp(IDENTITY, 1 - Math.exp(-autonomy * 0.9 * dt));

    this.quat.multiplyQuaternions(this.userQuat, this.autoQuat);
    if (anim.focus > 0.01) {
      this.focusMix = damp(this.focusMix ?? 0, anim.focus * autonomy, 2.4, dt);
      tmpQ.copy(FOCUS_QUAT);
      this.quat.slerp(tmpQ, this.focusMix);
    } else {
      this.focusMix = 0;
    }
    rig.spin.quaternion.copy(this.quat);

    // ── Cuerpo: escala de estado, separación de caras, deformación ──
    const bodyScale = anim.scale * config.scale;
    rig.body.scale.setScalar(bodyScale);
    const explode = clamp(anim.explode + config.explode, 0, 2);
    const twist = config.deform;
    for (const face of rig.faces) {
      const { normal, base: q0, sign, decalMat } = face.userData;
      face.position.copy(normal).multiplyScalar(1 + explode * 1.25);
      face.quaternion.copy(q0);
      if (explode > 0.001 || twist > 0.001) {
        tmpQ.setFromAxisAngle(Z_AXIS, sign * (explode * 0.22 + twist * 0.7));
        face.quaternion.multiply(tmpQ);
      }
      decalMat.color.copy(this.edgeColor);
      decalMat.opacity = clamp((0.55 + anim.energy * 0.5) * config.emissive, 0, 1) * (1 - anim.dissolve) * (1 - anim.wire * 0.6);
    }

    const m = rig.materials;
    const solid = clamp(config.opacity * (1 - anim.wire * 0.9) * (1 - anim.dissolve), 0, 1);
    m.bodyMat.color.copy(this.color);
    m.bodyMat.roughness = anim.roughness;
    m.bodyMat.metalness = anim.metalness;
    m.bodyMat.clearcoat = anim.clearcoat;
    if (this.input.transmissionAllowed) m.bodyMat.transmission = Math.max(0.001, anim.transmission);
    // Sin transmisión (equipos modestos), los materiales transparentes se aproximan con opacidad.
    const glassy = this.input.transmissionAllowed ? 1 : 1 - anim.transmission * 0.45;
    m.bodyMat.opacity = solid * glassy;
    m.bodyMat.depthWrite = m.bodyMat.opacity > 0.9;
    for (const face of rig.faces) face.visible = m.bodyMat.opacity > 0.01 || explode > 0.01;

    const energy = anim.energy * config.emissive;
    m.coreMat.color.copy(CORE_DARK).lerp(this.edgeColor, Math.min(0.32, 0.03 + energy * 0.12 + explode * 0.16));
    rig.core.visible = anim.dissolve < 0.98;
    rig.core.scale.setScalar(1 - anim.dissolve * 0.6);
    m.edgeMat.color.copy(this.edgeColor);
    // Durante la desintegración las aristas quedan tenues: la nube conserva la silueta del cubo.
    m.edgeMat.opacity = clamp((0.18 + energy * 0.6 + anim.wire * 0.5) * (1 - anim.dissolve * 0.75), 0, 1);
    rig.edges.scale.setScalar(1 + explode * 0.62);
    m.gridMat.color.copy(this.edgeColor);
    m.gridMat.opacity = clamp(anim.wire * 0.55 * (1 - anim.dissolve), 0, 1);
    rig.grid.visible = m.gridMat.opacity > 0.01;
    rig.grid.scale.setScalar(1 + explode * 0.62);

    // ── Partículas ──
    const u = rig.particles.uniforms;
    u.uTime.value = this.time * (reduced ? 0.15 : 1);
    u.uForm.value = anim.dissolve;
    u.uSpread.value = anim.particleSpread;
    u.uBurst.value = anim.burst * 1.6;
    u.uScale.value = bodyScale * 1.02;
    u.uPixel.value = state.viewport.dpr * Math.max(0.6, size.height / 1080) * anim.fit;
    u.uEnergy.value = energy;
    u.uColor.value.copy(this.edgeColor);
    u.uOpacity.value = clamp(config.particles, 0, 2);

    // ── Halo, onda expansiva y anillos ──
    m.halo.color.copy(this.edgeColor);
    m.halo.opacity = clamp((0.08 + energy * 0.32) * config.glow, 0, 0.8);
    const since = this.time - this.shockAt;
    const shockOn = since < 1.6;
    rig.shock.visible = shockOn;
    if (shockOn) {
      const p = since / 1.6;
      rig.shock.scale.setScalar(1.4 + p * 2.6);
      rig.shock.quaternion.copy(camera.quaternion);
      m.shockMat.opacity = (1 - p) * (1 - p) * 0.6;
      m.shockMat.color.copy(this.edgeColor);
    }
    m.ringMat.color.copy(this.edgeColor);
    m.ringMat.opacity = 0.07 + energy * 0.12;
    for (const ring of rig.rings) ring.rotation.z += ring.userData.speed * dt * (reduced ? 0.2 : 1) * (1 + anim.energy);

    // ── Luces por estado ──
    const L = rig.lights;
    const light = anim.light * config.light;
    L.ambient.intensity = L.base.ambient * light;
    L.hemi.intensity = L.base.hemi * light;
    L.key.intensity = L.base.key * light;
    L.fill.intensity = L.base.fill * light;
    L.rim.intensity = L.base.rim * light * (0.8 + energy * 0.6 + Math.sin(this.time * 0.5) * 0.08);
    L.rim.color.copy(this.edgeColor);
    L.pulse.intensity = (energy * 3 + anim.burst * 9) * config.light;
    L.pulse.color.copy(this.edgeColor);

    this.measure(rawDelta);
  }

  /** Mide la fluidez real cada 2 s para ajustar resolución o calidad. */
  measure(delta) {
    this.perf.frames += 1;
    this.perf.elapsed += delta;
    if (this.perf.elapsed >= 2) {
      const fps = this.perf.frames / this.perf.elapsed;
      this.perf.frames = 0;
      this.perf.elapsed = 0;
      this.onPerf?.(fps);
    }
  }
}

const Z_AXIS = new THREE.Vector3(0, 0, 1);
const IDENTITY = new THREE.Quaternion();
const CORE_DARK = new THREE.Color('#06120c');
const IDLE_LIKE = new Set(['BOOT', 'IDLE', 'RETURN_TO_IDLE', 'RECONNECTING', 'OFFLINE', 'NFC_DETECTED', 'PARTICIPANT_RECOGNIZED', 'READY']);
