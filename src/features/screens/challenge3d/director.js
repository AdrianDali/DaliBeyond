import * as THREE from 'three';

import { AmbientScheduler } from './choreography';
import { CUBE_DEFAULTS, MATERIALS, SCENE_TIMELINE, VISUAL_STATES } from './config';
import { cubeExtent } from './cubeRig';
import { ORBIT_RADIUS } from './orbitalSystem';

const { damp, clamp, smoothstep } = THREE.MathUtils;

/** Orientación "mirando a cámara": cara B27 al frente con NFC y la cara superior a la vista. */
const FOCUS_QUAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.38, -0.62, 0.04));
const IDENTITY = new THREE.Quaternion();
const IDLE_LIKE = new Set(['BOOT', 'IDLE', 'RETURN_TO_IDLE', 'RECONNECTING', 'OFFLINE', 'NFC_DETECTED', 'PARTICIPANT_RECOGNIZED', 'READY']);
// Durante el Challenge la mano no altera la secuencia (la pantalla puede ser táctil o tener público cerca).
const NO_MANUAL = new Set(['CHALLENGE_START', 'SCENE_ACTIVE', 'CHALLENGE_COMPLETE']);
const ANIMATED = ['explode', 'wire', 'dissolve', 'energy', 'focus', 'dolly', 'spinBoost', 'light', 'scale', 'layoutX', 'layoutY',
  'particleSpread', 'reveal', 'charge', 'gyro', 'orbitExpand', 'morph', 'scan'];
// Ritmo con el que se abre cada panel: el desfase entre ellos hace la apertura escalonada.
const REVEAL_SPEED = [1.05, 0.8, 1.25, 0.7, 1.4, 0.9];

/**
 * Tomas de cámara de la espera (desplazamientos alrededor del cubo). Cambian con cada secuencia
 * ambiental, con transición muy lenta; su amplitud baja cuando el objeto se mueve mucho.
 * az / el en radianes · d: factor de distancia (<1 acerca).
 */
const SHOTS = [
  { az: 0, el: 0.1, d: 1 },
  { az: 0.24, el: 0.05, d: 0.94 },
  { az: -0.3, el: 0.16, d: 0.98 },
  { az: 0.12, el: -0.04, d: 0.96 },
  { az: -0.14, el: 0.22, d: 1 },
];

const tmpQ = new THREE.Quaternion();
const tmpV = new THREE.Vector3();
const tmpColor = new THREE.Color();
const tmpEdge = new THREE.Color();

/**
 * Controlador de la escena (CubeAnimationController + ChallengeSceneController + CameraController).
 *
 * React solo le pasa entradas cuando cambian (estado visual, material de la escena, configuración);
 * cada cuadro `step()` interpola los valores animados con amortiguación dependiente del delta time
 * y los aplica directamente a los objetos de Three.js. Nada de esto re-renderiza React ni hace
 * solicitudes: la animación es independiente de la frecuencia de actualización del servidor.
 */
export class ChallengeDirector {
  constructor(rig, { reduced = false, seed } = {}) {
    this.rig = rig;
    this.reduced = reduced;
    this.config = { ...CUBE_DEFAULTS };
    this.input = { key: 'BOOT', since: 0, progress: 0, sceneMaterial: 'reciclado', materialOverride: null, portrait: false };
    this.time = 0;
    this.ambientTime = 0;
    this.scheduler = new AmbientScheduler(seed ?? Math.floor(Math.random() * 1e9));
    this.ambientName = null;
    this.shotIndex = 0;
    // Valores animados (lo que realmente se ve). Arrancan en BOOT.
    this.anim = {
      ...VISUAL_STATES.BOOT, layoutY: 0, scanPos: 0, roughness: 0.5, metalness: 0.6, transmission: 0,
      clearcoat: 0.25, burst: 0, fit: 1, ndcX: 0, ndcY: 0, az: 0, el: 0.1, shotD: 1,
    };
    this.faceReveal = new Float32Array(6);
    this.color = new THREE.Color(this.config.color);
    this.edgeColor = new THREE.Color(MATERIALS.b27.edge);
    this.coreColor = new THREE.Color(this.config.coreColorB);
    this.glassColor = new THREE.Color(this.config.glassColor);
    this.quat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.4, -0.7, 0));
    this.yaw = -0.7; // giro acumulado sobre Y
    this.userQuat = new THREE.Quaternion(); // giro aplicado con la mano, que se disipa
    this.autoQuat = new THREE.Quaternion();
    this.euler = new THREE.Euler();
    this.omegaUser = new THREE.Vector3();
    this.pointer = { x: 0, y: 0, lastInteraction: -1e9 };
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

  /** Laboratorio: fuerza una coreografía de espera (null = programa automático). */
  forceChoreography(name) {
    this.scheduler.force(name);
  }

  triggerShock() {
    if (this.reduced) return;
    this.shockAt = this.time;
    this.anim.burst = 1;
  }

  get manualAllowed() {
    return !NO_MANUAL.has(this.input.key);
  }

  // ─── Interacción (complementaria: la escena funciona sola) ─────────────────────────────────

  pointerMove(nx, ny) {
    if (!this.manualAllowed) return;
    this.pointer.x = nx;
    this.pointer.y = ny;
    this.pointer.lastInteraction = this.time;
  }

  drag(dx, dy) {
    if (!this.manualAllowed) return;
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
    const t = { ...(VISUAL_STATES[key] || VISUAL_STATES.IDLE), material: 'b27', layoutY: 0, scanPos: null };

    if (key === 'SCENE_ACTIVE' || key === 'CHALLENGE_START') {
      // Narrativa de circularidad ligada al progreso real de la escena.
      let index = 0;
      SCENE_TIMELINE.forEach((kf, i) => { if (progress >= kf.at) index = i; });
      const frame = SCENE_TIMELINE[index];
      const nextAt = SCENE_TIMELINE[index + 1]?.at ?? 1;
      const local = clamp((progress - frame.at) / Math.max(0.001, nextAt - frame.at), 0, 1);
      const { material, scan, ...look } = frame.look;
      Object.assign(t, look);
      if (scan) {
        // El escaneo recorre el cubo una vez al entrar a la etapa.
        t.scan = scan * (1 - smoothstep(local, 0.4, 0.55));
        t.scanPos = clamp(local / 0.45, 0, 1);
      }
      t.material = material === true ? sceneMaterial : material || 'b27';
      if (key === 'CHALLENGE_START') Object.assign(t, VISUAL_STATES.CHALLENGE_START, { material: 'b27', scan: 0 });
    }
    if (key === 'CHALLENGE_COMPLETE') { t.layoutY = 0.42; t.material = 'b27'; }
    if (key === 'IDLE' && !this.reduced) {
      // Coreografía de espera: alterna flotación con secuencias destacadas (variación con semilla).
      const sample = this.scheduler.sample(this.ambientTime);
      if (sample.name !== this.ambientName) {
        this.ambientName = sample.name;
        this.shotIndex = (this.shotIndex + 1) % SHOTS.length;
      }
      for (const [k, v] of Object.entries(sample.look)) {
        if (k === 'material') { if (v) t.material = v; } else if (k === 'scanPos') t.scanPos = v;
        else if (k === 'charge' || k === 'gyro') t[k] += v;
        else t[k] = Math.max(t[k] ?? 0, v);
      }
    }
    if (materialOverride) t.material = materialOverride;
    return t;
  }

  // ─── Cuadro ────────────────────────────────────────────────────────────────────────────────

  step(state, rawDelta) {
    const dt = Math.min(rawDelta, 0.05); // tras una pausa (pestaña oculta) no hay saltos
    this.time += dt;
    const { rig, config, anim, reduced } = this;
    this.ambientTime += dt * config.ambientSpeed;
    const { camera, size } = state;
    const tgt = this.targets();
    const speed = 2.6 / Math.max(0.25, config.transition);

    for (const k of ANIMATED) anim[k] = damp(anim[k] ?? 0, tgt[k] ?? 0, speed, dt);
    if (tgt.scanPos != null) anim.scanPos = damp(anim.scanPos, tgt.scanPos, 8, dt);
    anim.burst = damp(anim.burst, 0, 2.2, dt);
    const revealTarget = clamp(tgt.reveal + config.reveal, 0, 1);
    for (let i = 0; i < 6; i++) this.faceReveal[i] = damp(this.faceReveal[i], revealTarget, speed * REVEAL_SPEED[i], dt);

    // ── Materiales: el acabado del estado mezclado con lo que ajuste el laboratorio ──
    const preset = MATERIALS[tgt.material] || MATERIALS.b27;
    const custom = tgt.material === 'b27';
    const k = 1 - Math.exp(-speed * dt);
    this.color.lerp(tmpColor.set(custom ? config.color : preset.color), k);
    this.edgeColor.lerp(tmpEdge.set(custom ? config.accentColor : preset.edge ?? config.accentColor), k);
    this.coreColor.lerp(tmpColor.set(custom ? config.coreColorB : preset.edge ?? config.coreColorB), k);
    // El vidrio ahumado toma un poco del tono del acabado para que el cambio de material se lea.
    tmpColor.set(config.glassColor);
    if (!custom) tmpColor.lerp(tmpEdge.set(preset.color), 0.35);
    this.glassColor.lerp(tmpColor, k);
    anim.roughness = damp(anim.roughness, custom ? config.roughness : preset.roughness, speed, dt);
    anim.metalness = damp(anim.metalness, custom ? config.metalness : preset.metalness, speed, dt);
    anim.clearcoat = damp(anim.clearcoat, custom ? config.clearcoat : preset.clearcoat ?? 0.3, speed, dt);
    anim.transmission = damp(anim.transmission, preset.transmission ?? 0, speed, dt);

    const explode = clamp(anim.explode + config.explode, 0, 2);
    const wire = clamp(anim.wire + config.wire, 0, 1);
    const dissolve = clamp(anim.dissolve + config.dissolve, 0, 1);
    const reveal = clamp(anim.reveal + config.reveal, 0, 1);
    const bodyScale = anim.scale * config.scale;

    // ── Encuadre: el conjunto (cubo expandido + órbitas) cabe con margen en el área disponible ──
    const portrait = size.height > size.width;
    const aspect = size.width / Math.max(1, size.height);
    // Medidas de referencia (sin acercamientos): de ellas sale la escala; los acercamientos de la
    // cámara se ven como tales y se limitan para no salirse del margen.
    const hh0 = config.cameraDistance * Math.tan(THREE.MathUtils.degToRad(config.fov / 2));
    const hw0 = hh0 * aspect;
    let ndcX;
    let ndcY;
    let roomR;
    const anchor = this.input.anchor;
    if (anchor && IDLE_LIKE.has(this.input.key)) {
      // En la espera el HTML reserva un hueco para el cubo: se coloca y escala dentro de él.
      ndcX = anchor.cx * 2 - 1;
      ndcY = 1 - anchor.cy * 2;
      roomR = Math.min(anchor.w * hw0, anchor.h * hh0);
    } else if (portrait) {
      ndcX = 0;
      ndcY = this.input.key === 'CHALLENGE_COMPLETE' ? 0.4 : 0.3;
      roomR = Math.min(hw0 * 0.9, hh0 * 0.36);
    } else {
      ndcX = anim.layoutX;
      ndcY = anim.layoutY;
      const offCenter = Math.abs(ndcX) > 0.1;
      roomR = Math.min(offCenter ? hw0 * (1 - Math.abs(ndcX)) * 0.97 : hw0, hh0 * (offCenter ? 0.8 : 0.72));
    }
    // Radio requerido: se usa el mayor entre el valor actual y el objetivo para que una expansión
    // en curso nunca recorte el objeto.
    const s = Math.max(1, Math.max(anim.scale, tgt.scale) * config.scale);
    const cubeR = cubeExtent(Math.max(explode, tgt.explode + config.explode), Math.max(reveal, revealTarget));
    const orbitR = config.orbitOpacity > 0.05
      ? ORBIT_RADIUS * 0.94 * config.orbitScale * (1 + Math.max(anim.orbitExpand, tgt.orbitExpand) * 0.45)
      : 0;
    const required = Math.max(cubeR, orbitR) * s;
    anim.fit = damp(anim.fit, (roomR * config.margin) / required, 4, dt);
    anim.ndcX = damp(anim.ndcX, ndcX + config.offsetX / Math.max(0.01, hw0), 4, dt);
    anim.ndcY = damp(anim.ndcY, ndcY + config.offsetY / Math.max(0.01, hh0), 4, dt);

    // ── Cámara: orbita el cubo; la posición en pantalla se logra desplazando el encuadre ──
    // Cuanto más se abre o desintegra el objeto, más quieta la cámara (no se suman ambos movimientos).
    const objectMotion = clamp(explode + dissolve * 0.8 + reveal * 0.4 + Math.max(0, anim.spinBoost - 1) * 0.25, 0, 1);
    const calm = reduced ? 0 : 1 - objectMotion * 0.75;
    const shot = this.input.key === 'IDLE' && !reduced ? SHOTS[this.shotIndex] : SHOTS[0];
    const shotAmp = config.shots * calm;
    anim.az = damp(anim.az, shot.az * shotAmp, 0.45, dt);
    anim.el = damp(anim.el, 0.1 + (shot.el - 0.1) * shotAmp, 0.45, dt);
    anim.shotD = damp(anim.shotD, 1 + (shot.d - 1) * shotAmp, 0.45, dt);
    const manual = this.manualAllowed ? 1 : 0;
    if (!manual) { this.pointer.x = 0; this.pointer.y = 0; }
    const orbit = (reduced ? 0 : config.orbit) * calm;
    const az = anim.az + orbit * Math.sin(this.time * 0.045) + this.pointer.x * 0.06;
    const el = anim.el + orbit * 0.35 * Math.sin(this.time * 0.031 + 1) - this.pointer.y * 0.04;
    // Acercamiento total respecto a la referencia, limitado al margen que queda libre.
    let dist = config.cameraDistance * (1 - anim.dolly * 0.35) * anim.shotD;
    const maxZoom = 0.97 / Math.max(0.5, config.margin);
    if (config.cameraDistance / dist > maxZoom) dist = config.cameraDistance / maxZoom;
    camera.fov = damp(camera.fov, config.fov, speed, dt);
    camera.position.set(Math.sin(az) * Math.cos(el) * dist, Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist);
    camera.lookAt(0, 0, 0);
    // Desplaza el encuadre para que el cubo quede en (ndcX, ndcY) sin sacar la cámara de su órbita.
    camera.setViewOffset(size.width, size.height, (-anim.ndcX * size.width) / 2, (anim.ndcY * size.height) / 2, size.width, size.height);
    camera.updateProjectionMatrix();

    rig.root.position.set(0, 0, 0);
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
    const autonomy = manual ? smoothstep(idleFor, 3, 6) : 1;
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

    // Inercia del arrastre y regreso progresivo al comportamiento autónomo (más rápido si el
    // Challenge empieza mientras alguien lo estaba girando).
    this.omegaUser.multiplyScalar(Math.exp(-(manual ? 1.8 : 6) * dt));
    tmpV.copy(this.omegaUser);
    const w = tmpV.length();
    if (w > 1e-5) {
      tmpQ.setFromAxisAngle(tmpV.normalize(), w * dt);
      this.userQuat.premultiply(tmpQ);
    }
    if (autonomy > 0) this.userQuat.slerp(IDENTITY, 1 - Math.exp(-autonomy * (manual ? 0.9 : 2.5) * dt));

    this.quat.multiplyQuaternions(this.userQuat, this.autoQuat);
    if (anim.focus > 0.01) {
      this.focusMix = damp(this.focusMix ?? 0, anim.focus * autonomy, 2.4, dt);
      this.quat.slerp(FOCUS_QUAT, this.focusMix);
    } else {
      this.focusMix = 0;
    }
    rig.spin.quaternion.copy(this.quat);

    // ── Estructura: paneles, rieles, esquinas y soportes ──
    rig.body.scale.setScalar(bodyScale);
    rig.updateStructure({ explode, reveal: this.faceReveal, twist: config.deform });

    const m = rig.materials;
    const energy = anim.energy * config.emissive;
    const solid = clamp(config.opacity * (1 - wire * 0.9) * (1 - dissolve), 0, 1);
    // Sin transmisión (equipos modestos), los materiales transparentes se aproximan con opacidad.
    const glassy = this.input.transmissionAllowed ? 1 : 1 - anim.transmission * 0.45;
    // Sin mapa de entorno (perfil bajo) el metal puro se ve negro: se compensa con menos metalicidad.
    const metalScale = this.input.envAllowed === false ? 0.45 : 1;
    m.panel.color.copy(this.color);
    m.panel.roughness = anim.roughness;
    m.panel.metalness = anim.metalness * metalScale;
    m.panel.clearcoat = anim.clearcoat;
    m.panel.envMapIntensity = config.envReflections;
    if (this.input.transmissionAllowed) m.panel.transmission = Math.max(0.001, anim.transmission);
    m.panel.opacity = solid * glassy;
    m.panel.depthWrite = m.panel.opacity > 0.9;

    m.frame.color.set(config.frameColor);
    m.frame.metalness = config.frameMetalness * metalScale;
    m.frame.envMapIntensity = config.envReflections * 1.2;
    m.frame.opacity = clamp(config.opacity * (1 - wire * 0.8) * (1 - dissolve), 0, 1);
    m.frame.depthWrite = m.frame.opacity > 0.9;
    rig.layers.frame.visible = m.frame.opacity > 0.01;

    m.glass.color.copy(this.glassColor);
    m.glass.opacity = clamp(config.glassOpacity * (1 - reveal * 0.45) * (1 - wire * 0.8) * (1 - dissolve) * (1 - anim.transmission * 0.5), 0, 1);
    m.glass.envMapIntensity = config.envReflections;

    m.accent.color.copy(this.edgeColor);
    m.accent.emissive.copy(this.edgeColor);
    m.accent.emissiveIntensity = (0.45 + energy * 0.9 + anim.charge * 0.3) * config.emissive;
    m.accent.opacity = clamp((1 - dissolve) * (1 - wire * 0.5), 0, 1);
    rig.layers.surfaceDetails.visible = m.accent.opacity > 0.01;

    m.strut.opacity = clamp(1 - dissolve, 0, 1);
    m.strut.depthWrite = m.strut.opacity > 0.9;
    m.innerMat.color.copy(this.edgeColor);
    m.innerMat.opacity = clamp((0.08 + reveal * 0.2 + wire * 0.3 + explode * 0.15) * (1 - dissolve * 0.7), 0, 1);
    rig.layers.internalStructure.visible = m.strut.opacity > 0.01 || m.innerMat.opacity > 0.01;

    rig.layers.externalPanels.visible = m.panel.opacity > 0.01 || m.glass.opacity > 0.01 || explode > 0.01;
    for (const face of rig.faces) {
      const { decalMat } = face.userData;
      decalMat.color.copy(this.edgeColor);
      decalMat.opacity = clamp((0.55 + energy * 0.5) * config.emissive, 0, 1) * (1 - dissolve) * (1 - wire * 0.6);
    }

    m.edgeMat.color.copy(this.edgeColor);
    // Durante la desintegración las aristas quedan tenues: la nube conserva la silueta del cubo.
    m.edgeMat.opacity = clamp((0.1 + energy * 0.35 + wire * 0.5) * (1 - dissolve * 0.75), 0, 1);
    m.gridMat.color.copy(this.edgeColor);
    m.gridMat.opacity = clamp(wire * 0.5 * (1 - dissolve), 0, 1);
    rig.grid.visible = m.gridMat.opacity > 0.01;

    // ── Escaneo ──
    const scan = clamp(anim.scan, 0, 1);
    rig.scan.visible = scan > 0.01;
    if (rig.scan.visible) {
      rig.scan.position.y = (anim.scanPos * 2 - 1) * 1.02 * (1 + explode * 0.6);
      rig.scan.scale.setScalar(1 + explode * 0.6);
      m.scanLineMat.color.copy(this.edgeColor);
      m.scanLineMat.opacity = scan * 0.85;
      m.scanPlaneMat.color.copy(this.edgeColor);
      m.scanPlaneMat.opacity = scan * 0.07;
    }

    // ── Núcleo energético ──
    const charge = clamp(anim.charge, 0, 2) * config.coreIntensity;
    const core = rig.core;
    const t = this.time * (reduced ? 0.2 : 1);
    const slow = reduced ? 0.2 : 1;
    core.group.scale.setScalar(config.coreScale * (0.85 + Math.min(1, charge) * 0.25 + Math.sin(t * 2.2) * 0.02 * charge));
    core.shell.rotation.y += dt * (0.15 + charge * 0.3) * slow;
    core.uniforms.shell.uTime.value = t;
    core.uniforms.shell.uPower.value = charge;
    core.uniforms.shell.uMorph.value = clamp(anim.morph, 0, 1);
    core.uniforms.shell.uColorA.value.set(config.coreColorA);
    core.uniforms.shell.uColorB.value.copy(this.coreColor);
    core.lattice.rotation.y -= dt * (0.12 + charge * 0.35) * slow;
    core.lattice.rotation.x += dt * 0.06 * slow;
    core.materials.lattice.color.copy(this.coreColor);
    core.materials.lattice.opacity = clamp(0.12 + charge * 0.4, 0, 0.8);
    const gyroRate = (0.35 + anim.gyro) * config.gyroSpeed * (reduced ? 0.15 : 1);
    for (const pivot of core.gyroRings) {
      tmpQ.setFromAxisAngle(pivot.userData.axis, pivot.userData.speed * gyroRate * dt * 2);
      pivot.quaternion.multiply(tmpQ);
    }
    core.materials.gyro.emissive.copy(this.coreColor);
    core.materials.gyro.emissiveIntensity = 0.08 + charge * 0.35;
    core.uniforms.filaments.uTime.value = t;
    core.uniforms.filaments.uPower.value = clamp(charge * (0.35 + reveal * 0.65), 0, 1.5);
    core.uniforms.filaments.uColor.value.copy(this.coreColor);
    const pixel = state.viewport.dpr * Math.max(0.6, size.height / 1080) * anim.fit;
    const cp = core.particles.uniforms;
    cp.uTime.value = t;
    cp.uSpread.value = 1 + anim.orbitExpand * 0.3 + anim.burst * 0.3;
    cp.uEnergy.value = Math.min(1, charge);
    cp.uColor.value.copy(this.coreColor);
    cp.uOpacity.value = clamp((0.3 + charge * 0.6) * config.particles, 0, 2);
    cp.uPixel.value = pixel;
    // La luz interior ilumina soportes, giroscopio y la cara interna de los paneles.
    core.light.color.copy(this.coreColor);
    core.light.intensity = charge * (2.5 + reveal * 6 + explode * 3) * config.light;
    m.coreGlow.color.copy(this.coreColor);
    m.coreGlow.opacity = clamp(charge * (0.12 + reveal * 0.4 + dissolve * 0.3) * config.glow, 0, 0.9);
    rig.coreGlow.scale.setScalar(1.3 + Math.min(1, charge) * 0.8);

    // ── Partículas del campo ──
    const u = rig.particles.uniforms;
    u.uTime.value = this.time * (reduced ? 0.15 : 1);
    u.uForm.value = dissolve;
    u.uSpread.value = anim.particleSpread;
    u.uBurst.value = anim.burst * 1.6;
    u.uScale.value = bodyScale * 1.02;
    u.uPixel.value = pixel;
    u.uEnergy.value = energy;
    u.uColor.value.copy(this.edgeColor);
    u.uOpacity.value = clamp(config.particles, 0, 2);

    // ── Sistema orbital ──
    rig.orbital.update(this.time, dt, {
      expand: anim.orbitExpand,
      energy: Math.min(1, charge * 0.6 + energy * 0.4),
      opacity: config.orbitOpacity * clamp(anim.light, 0.3, 1),
      speed: config.orbitSpeed * (reduced ? 0.2 : 1),
      color: this.edgeColor,
      pixel,
    });
    rig.orbital.group.scale.multiplyScalar(config.orbitScale * bodyScale);

    // ── Halo, onda expansiva y entorno ──
    m.halo.color.copy(this.edgeColor);
    m.halo.opacity = clamp((0.06 + energy * 0.24 + charge * 0.08) * config.glow, 0, 0.8);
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
    const env = rig.env.uniforms;
    const hh = dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    env.uCenter.value.set(anim.ndcX, anim.ndcY);
    env.uResolution.value.set(size.width, size.height);
    env.uParallax.value.set(az, el);
    env.uRadius.value = (anim.fit * cubeExtent(explode, reveal) * bodyScale) / (2 * hh);
    env.uEnergy.value = energy;
    env.uCharge.value = Math.min(1.5, charge);
    env.uShock.value = shockOn ? since / 1.6 : -1;
    env.uTime.value = t;
    env.uGlow.value = config.envGlow * clamp(anim.light, 0.2, 1.5);
    env.uDots.value = reduced ? config.envDots * 0.5 : config.envDots;
    env.uDim.value = config.vignette;
    env.uColor.value.copy(this.edgeColor);

    // ── Luces por estado ──
    const L = rig.lights;
    const light = anim.light * config.light;
    L.ambient.intensity = L.base.ambient * light;
    L.hemi.intensity = L.base.hemi * light;
    L.key.intensity = L.base.key * light * config.keyLight;
    L.fill.intensity = L.base.fill * light * config.fillLight;
    L.top.intensity = L.base.top * light;
    L.rim.intensity = L.base.rim * light * config.rimLight * (0.8 + energy * 0.5 + Math.sin(this.time * 0.5) * 0.08);
    L.rim.color.copy(this.edgeColor);
    L.pulse.intensity = (energy * 2 + anim.burst * 8) * config.light;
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
