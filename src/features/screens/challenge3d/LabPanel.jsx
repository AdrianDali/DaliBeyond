import { useState } from 'react';
import { Box, Button, Divider, MenuItem, Slider, Stack, TextField, Typography } from '@mui/material';

import { SEQUENCES } from './choreography';
import { CUBE_DEFAULTS, MATERIALS, PRESETS, QUALITY, QUALITY_ORDER } from './config';
import { LAB_ONLY_STATES, REAL_STATES } from './stateMachine';

/**
 * Laboratorio visual del cubo (solo en desarrollo: `npm run dev` + `?lab=1`).
 * Todo ocurre en el navegador: forzar un estado o una coreografía no llama a la API ni registra
 * participaciones ni lecturas NFC. Vite elimina este módulo del build de producción (se importa
 * detrás de import.meta.env.DEV). Los presets propios se guardan en localStorage del navegador.
 */

const STORAGE = 'b27-lab-presets';

const GROUPS = [
  ['Transformación', {
    scale: [0.4, 2, 0.01, 'Escala'],
    offsetX: [-3, 3, 0.01, 'Posición X'],
    offsetY: [-2, 2, 0.01, 'Posición Y'],
    margin: [0.5, 1, 0.01, 'Margen de encuadre'],
  }],
  ['Movimiento', {
    spin: [0, 1.5, 0.01, 'Velocidad de giro'],
    tumble: [0, 1.5, 0.01, 'Giro secundario'],
    float: [0, 0.5, 0.005, 'Flotación'],
    sway: [0, 0.3, 0.005, 'Oscilación'],
    ambientSpeed: [0, 3, 0.05, 'Velocidad de coreografía'],
    transition: [0.25, 4, 0.05, 'Duración de transiciones'],
  }],
  ['Composición', {
    explode: [0, 1.5, 0.01, 'Separación de componentes'],
    reveal: [0, 1, 0.01, 'Apertura de paneles'],
    wire: [0, 1, 0.01, 'Estructura de líneas'],
    dissolve: [0, 1, 0.01, 'Disolución'],
    deform: [0, 1, 0.01, 'Torsión'],
  }],
  ['Materiales', {
    roughness: [0, 1, 0.01, 'Rugosidad del panel'],
    metalness: [0, 1, 0.01, 'Metalicidad del panel'],
    clearcoat: [0, 1, 0.01, 'Barniz del panel'],
    frameMetalness: [0, 1, 0.01, 'Metalicidad de rieles'],
    glassOpacity: [0, 1, 0.01, 'Opacidad del vidrio'],
    opacity: [0, 1, 0.01, 'Opacidad general'],
    envReflections: [0, 2, 0.01, 'Reflejos del entorno'],
    emissive: [0, 2.5, 0.01, 'Emisión'],
  }],
  ['Núcleo', {
    coreIntensity: [0, 2.5, 0.01, 'Intensidad'],
    coreScale: [0.5, 1.6, 0.01, 'Tamaño'],
    gyroSpeed: [0, 4, 0.05, 'Velocidad del giroscopio'],
  }],
  ['Órbitas y partículas', {
    orbitScale: [0.6, 1.6, 0.01, 'Tamaño de órbitas'],
    orbitOpacity: [0, 2, 0.01, 'Visibilidad de órbitas'],
    orbitSpeed: [0, 4, 0.05, 'Velocidad de órbitas'],
    particles: [0, 2, 0.01, 'Densidad de partículas'],
  }],
  ['Luz y cámara', {
    light: [0, 2.5, 0.01, 'Luces (general)'],
    keyLight: [0, 2.5, 0.01, 'Luz principal'],
    fillLight: [0, 2.5, 0.01, 'Luz de relleno'],
    rimLight: [0, 2.5, 0.01, 'Contraluz'],
    glow: [0, 3, 0.01, 'Halo (bloom)'],
    fov: [18, 60, 0.5, 'Campo de visión'],
    cameraDistance: [4, 12, 0.05, 'Distancia de cámara'],
    orbit: [0, 0.6, 0.01, 'Órbita de cámara'],
    shots: [0, 1.5, 0.01, 'Cambios de toma'],
  }],
  ['Entorno', {
    envGlow: [0, 3, 0.01, 'Luz del fondo'],
    envDots: [0, 3, 0.01, 'Campo de puntos'],
    vignette: [0, 1, 0.01, 'Viñeta'],
  }],
];

const COLORS = [
  ['color', 'Panel'], ['frameColor', 'Rieles'], ['glassColor', 'Vidrio'], ['accentColor', 'Acentos'],
  ['coreColorA', 'Núcleo (fondo)'], ['coreColorB', 'Núcleo (brillo)'],
];

function loadSaved() {
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE)) || {};
  } catch {
    return {};
  }
}

export default function LabPanel({ config, onConfig, forced, onForce, onChoreography, material, onMaterial, quality, onQuality, onShock }) {
  const [open, setOpen] = useState(true);
  const [copied, setCopied] = useState(false);
  const [choreo, setChoreo] = useState('');
  const [saved, setSaved] = useState(loadSaved);
  const [name, setName] = useState('');
  const set = (key, value) => onConfig({ ...config, [key]: value });
  const diff = () => Object.fromEntries(Object.entries(config).filter(([k, v]) => CUBE_DEFAULTS[k] !== v));

  const exportConfig = async () => {
    const json = JSON.stringify(diff(), null, 2);
    try {
      await navigator.clipboard.writeText(json);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      window.prompt('Configuración del cubo', json);
    }
  };

  const save = () => {
    const key = name.trim();
    if (!key) return;
    const next = { ...saved, [key]: diff() };
    window.localStorage.setItem(STORAGE, JSON.stringify(next));
    setSaved(next);
    setName('');
  };

  const applyPreset = (value) => {
    if (!value) return;
    const [kind, key] = value.split(':');
    const preset = kind === 'saved' ? saved[key] : PRESETS[key];
    onConfig({ ...CUBE_DEFAULTS, ...preset });
  };

  return (
    <Box sx={{ position: 'absolute', top: 12, right: 12, zIndex: 20, width: 320, maxHeight: 'calc(100% - 24px)', overflowY: 'auto',
      p: 1.5, borderRadius: 2, backgroundColor: 'rgba(12,15,16,0.92)', border: '1px solid rgba(255,255,255,0.12)', cursor: 'default',
      backdropFilter: 'blur(8px)', userSelect: 'none', pointerEvents: 'auto' }}>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="overline" sx={{ color: 'warning.main', lineHeight: 1.4 }}>Laboratorio · solo desarrollo</Typography>
        <Button size="small" onClick={() => setOpen((o) => !o)}>{open ? 'Ocultar' : 'Mostrar'}</Button>
      </Stack>
      {open && (
        <Stack spacing={1.25} sx={{ mt: 1 }}>
          <TextField select size="small" label="Estado visual" value={forced || ''} onChange={(e) => onForce(e.target.value || null)}>
            <MenuItem value="">Real (servidor)</MenuItem>
            {REAL_STATES.map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
            {LAB_ONLY_STATES.map((s) => <MenuItem key={s} value={s}>{s} · requiere backend</MenuItem>)}
            <MenuItem value="SCENE_ACTIVE@0.2">SCENE_ACTIVE · material</MenuItem>
            <MenuItem value="SCENE_ACTIVE@0.5">SCENE_ACTIVE · desintegración</MenuItem>
            <MenuItem value="SCENE_ACTIVE@0.7">SCENE_ACTIVE · reconstrucción</MenuItem>
            <MenuItem value="SCENE_ACTIVE@0.9">SCENE_ACTIVE · reintegración</MenuItem>
          </TextField>
          <TextField select size="small" label="Coreografía de espera (IDLE)" value={choreo}
            onChange={(e) => { setChoreo(e.target.value); onChoreography?.(e.target.value || null); }}>
            <MenuItem value="">Programa automático</MenuItem>
            {Object.entries(SEQUENCES).map(([k, s]) => <MenuItem key={k} value={k}>{s.label}</MenuItem>)}
          </TextField>
          <TextField select size="small" label="Material" value={material || ''} onChange={(e) => onMaterial(e.target.value || null)}>
            <MenuItem value="">Según estado</MenuItem>
            {Object.entries(MATERIALS).map(([k, m]) => <MenuItem key={k} value={k}>{m.label}</MenuItem>)}
          </TextField>
          <TextField select size="small" label="Preset" value="" onChange={(e) => applyPreset(e.target.value)}>
            {Object.keys(PRESETS).map((k) => <MenuItem key={k} value={`preset:${k}`}>{k}</MenuItem>)}
            {Object.keys(saved).map((k) => <MenuItem key={k} value={`saved:${k}`}>Guardado · {k}</MenuItem>)}
          </TextField>
          <TextField select size="small" label="Calidad" value={quality} onChange={(e) => onQuality(e.target.value)}>
            {QUALITY_ORDER.map((k) => <MenuItem key={k} value={k}>{QUALITY[k].label}</MenuItem>)}
          </TextField>

          <Divider />
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>Colores por superficie</Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0.75 }}>
            {COLORS.map(([key, label]) => (
              <Stack key={key} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <input type="color" aria-label={label} value={config[key]} onChange={(e) => set(key, e.target.value)} />
                <Typography variant="caption">{label}</Typography>
              </Stack>
            ))}
          </Box>

          {GROUPS.map(([title, ranges]) => (
            <Box key={title}>
              <Divider sx={{ mb: 1 }} />
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>{title}</Typography>
              {Object.entries(ranges).map(([key, [min, max, step, label]]) => (
                <Box key={key}>
                  <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                    <Typography variant="caption">{label}</Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>{Number(config[key]).toFixed(2)}</Typography>
                  </Stack>
                  <Slider size="small" min={min} max={max} step={step} value={config[key]} onChange={(_, v) => set(key, v)} aria-label={label} />
                </Box>
              ))}
            </Box>
          ))}

          <Divider />
          <Stack direction="row" spacing={1}>
            <TextField size="small" label="Nombre del preset" value={name} onChange={(e) => setName(e.target.value)} sx={{ flex: 1 }} />
            <Button size="small" variant="outlined" onClick={save} disabled={!name.trim()}>Guardar</Button>
          </Stack>
          <Stack direction="row" spacing={1}>
            <Button size="small" variant="outlined" onClick={onShock}>Onda</Button>
            <Button size="small" variant="outlined" onClick={() => onConfig({ ...CUBE_DEFAULTS })}>Restaurar</Button>
            <Button size="small" variant="outlined" onClick={exportConfig}>{copied ? 'Copiado' : 'Exportar'}</Button>
          </Stack>
        </Stack>
      )}
    </Box>
  );
}
