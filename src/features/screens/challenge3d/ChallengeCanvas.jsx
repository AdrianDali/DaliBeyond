import { useEffect, useMemo, useRef, useState } from 'react';
import { Box } from '@mui/material';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

import { QUALITY } from './config';
import { createCubeRig } from './cubeRig';
import { ChallengeDirector } from './director';
import { lowerQuality, pixelRatioFor } from './quality';

/**
 * Lienzo WebGL de Beyond Challenge. Monta la escena una vez y la mantiene viva entre la espera, la
 * escena y el cierre: los cambios de estado solo cambian las entradas del controlador.
 *
 * Props:
 * - input: { key, since, progress, sceneMaterial } — estado visual derivado del servidor
 * - config: ajustes del laboratorio (opcional)
 * - materialOverride: fuerza un acabado (laboratorio)
 * - quality / onQuality: perfil de calidad; el lienzo lo baja solo si el equipo no rinde
 * - onLost: el contexto WebGL se perdió y no se pudo recuperar → la vista usa el respaldo SVG
 * - directorRef: acceso al controlador (laboratorio: onda expansiva manual)
 */
export default function ChallengeCanvas({ input, config, materialOverride, quality, onQuality, onLost, directorRef, interactive = true }) {
  const [generation, setGeneration] = useState(0);
  const [lost, setLost] = useState(false);
  const losses = useRef(0);
  const generationRef = useRef(generation);
  useEffect(() => { generationRef.current = generation; }, [generation]);
  const profile = QUALITY[quality];

  const reduced = useMemo(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false, []);

  const onCreated = ({ gl }) => {
    const mine = generation;
    // Al desmontar, el renderer libera su contexto a propósito: esa pérdida no es una falla.
    const current = () => mine === generationRef.current && gl.domElement.isConnected;
    gl.domElement.addEventListener('webglcontextlost', (event) => {
      if (!current()) return;
      event.preventDefault(); // permite que el navegador lo restaure
      losses.current += 1;
      setLost(true);
    });
    gl.domElement.addEventListener('webglcontextrestored', () => {
      if (!current()) return;
      setLost(false);
      setGeneration((g) => g + 1); // se reconstruye la escena con recursos nuevos
    });
  };

  useEffect(() => {
    if (!lost) return undefined;
    // Si el contexto no vuelve en 4 s (o se pierde repetidamente), se cambia al respaldo SVG.
    const id = window.setTimeout(() => onLost?.(), losses.current > 2 ? 0 : 4000);
    return () => window.clearTimeout(id);
  }, [lost, onLost]);

  return (
    <Box aria-hidden sx={{ position: 'absolute', inset: 0, touchAction: interactive ? 'none' : 'auto', opacity: lost ? 0 : 1, transition: 'opacity 400ms' }}>
      {/* La calidad cambia sin desmontar el lienzo: solo se reconstruye el contenido de la escena. */}
      <Canvas key={generation} onCreated={onCreated} flat={false}
        dpr={pixelRatioFor(profile, window.innerWidth, window.innerHeight)}
        gl={{ antialias: quality !== 'low', alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: false }}
        camera={{ fov: 32, near: 0.1, far: 60, position: [0, 0, 7.2] }}
        style={{ width: '100%', height: '100%' }}>
        <Scene input={input} config={config} materialOverride={materialOverride} quality={quality}
          onQuality={onQuality} reduced={reduced} directorRef={directorRef} interactive={interactive} />
      </Canvas>
    </Box>
  );
}

function Scene({ input, config, materialOverride, quality, onQuality, reduced, directorRef, interactive }) {
  const profile = QUALITY[quality];
  const { gl, scene, size, setDpr } = useThree();
  const rig = useMemo(() => createCubeRig(profile), [profile]);
  const director = useMemo(() => new ChallengeDirector(rig, { reduced }), [rig, reduced]);
  const dpr = useRef(pixelRatioFor(profile, size.width, size.height));
  const slow = useRef(0);

  useEffect(() => () => rig.dispose(), [rig]);

  // Reflejos con un entorno procedural (perfiles media o superior).
  useEffect(() => (profile.env ? applyEnvironment(gl, scene) : undefined), [gl, scene, profile.env]);

  // Entradas del estado real → controlador (sin re-render por cuadro).
  useEffect(() => {
    director.setInput({ ...input, materialOverride: materialOverride || null, transmissionAllowed: profile.transmission, envAllowed: profile.env });
  }, [director, input, materialOverride, profile.transmission, profile.env]);
  useEffect(() => { director.setConfig(config || {}); }, [director, config]);
  useEffect(() => {
    if (directorRef) directorRef.current = director;
  }, [director, directorRef]);

  // Ajuste por resolución: se recalcula el tope de píxeles cuando cambia el tamaño.
  useEffect(() => {
    dpr.current = pixelRatioFor(profile, size.width, size.height);
    setDpr(dpr.current);
  }, [profile, size.width, size.height, setDpr]);

  // Resolución dinámica: baja la nitidez si la fluidez cae y, si no basta, baja el perfil.
  useEffect(() => {
    director.setPerfHandler((fps) => {
      const cap = pixelRatioFor(profile, size.width, size.height);
      if (fps < 45 && dpr.current > 0.6) {
        dpr.current = Math.max(0.6, dpr.current * 0.85);
        setDpr(dpr.current);
      } else if (fps > 58 && dpr.current < cap) {
        dpr.current = Math.min(cap, dpr.current + 0.1);
        setDpr(dpr.current);
      }
      slow.current = fps < 28 ? slow.current + 1 : 0;
      if (slow.current >= 3 && quality !== 'low') {
        slow.current = 0;
        onQuality?.(lowerQuality(quality));
      }
    });
    return () => director.setPerfHandler(null);
  }, [director, profile, size.width, size.height, setDpr, quality, onQuality]);

  // Interacción: arrastrar para girar (con inercia) y paralaje moderado con el cursor.
  useEffect(() => {
    if (!interactive) return undefined;
    const el = gl.domElement;
    let last = null;
    const down = (e) => { last = { x: e.clientX, y: e.clientY }; el.setPointerCapture?.(e.pointerId); };
    const move = (e) => {
      const rect = el.getBoundingClientRect();
      director.pointerMove(((e.clientX - rect.left) / rect.width) * 2 - 1, ((e.clientY - rect.top) / rect.height) * 2 - 1);
      if (last) {
        director.drag(e.clientX - last.x, e.clientY - last.y);
        last = { x: e.clientX, y: e.clientY };
      }
    };
    const up = () => { last = null; };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
    };
  }, [gl, director, interactive]);

  useFrame((state, delta) => director.step(state, delta));

  return <primitive object={rig.root} />;
}

/** Entorno procedural para reflejos (sin archivos HDR externos). Devuelve la limpieza. */
function applyEnvironment(gl, scene) {
  const pmrem = new THREE.PMREMGenerator(gl);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.04).texture;
  scene.environment = env;
  return () => {
    scene.environment = null;
    env.dispose();
    pmrem.dispose();
    room.traverse?.((o) => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
  };
}
