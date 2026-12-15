import { useState } from 'react';
import { Box, Button, MenuItem, Slider, Stack, TextField, Typography } from '@mui/material';

import { CUBE_DEFAULTS, MATERIALS, QUALITY, QUALITY_ORDER } from './config';
import { LAB_ONLY_STATES, REAL_STATES } from './stateMachine';

/**
 * Laboratorio visual del cubo (solo en desarrollo: `npm run dev` + `?lab=1`).
 * Todo ocurre en el navegador: forzar un estado no llama a la API ni registra participaciones.
 * Vite elimina este módulo del build de producción (se importa detrás de import.meta.env.DEV).
 */

const RANGES = {
  scale: [0.4, 2, 0.01, 'Escala'],
  offsetX: [-3, 3, 0.01, 'Posición X'],
  offsetY: [-2, 2, 0.01, 'Posición Y'],
  spin: [0, 1.5, 0.01, 'Velocidad de giro'],
  tumble: [0, 1.5, 0.01, 'Giro secundario'],
  float: [0, 0.5, 0.005, 'Flotación'],
  sway: [0, 0.3, 0.005, 'Oscilación'],
  roughness: [0, 1, 0.01, 'Rugosidad'],
  metalness: [0, 1, 0.01, 'Metalicidad'],
  emissive: [0, 2.5, 0.01, 'Emisión'],
  opacity: [0, 1, 0.01, 'Opacidad'],
  explode: [0, 1.5, 0.01, 'Separación de caras'],
  deform: [0, 1, 0.01, 'Deformación'],
  light: [0, 2.5, 0.01, 'Intensidad de luces'],
  fov: [18, 60, 0.5, 'Campo de visión'],
  cameraDistance: [4, 12, 0.05, 'Distancia de cámara'],
  orbit: [0, 0.6, 0.01, 'Órbita de cámara'],
  particles: [0, 2, 0.01, 'Densidad de partículas'],
  glow: [0, 3, 0.01, 'Halo (bloom)'],
  transition: [0.25, 4, 0.05, 'Duración de transiciones'],
};

export default function LabPanel({ config, onConfig, forced, onForce, material, onMaterial, quality, onQuality, onShock }) {
  const [open, setOpen] = useState(true);
  const [copied, setCopied] = useState(false);
  const set = (key, value) => onConfig({ ...config, [key]: value });

  const exportConfig = async () => {
    const json = JSON.stringify(Object.fromEntries(Object.entries(config).filter(([k, v]) => CUBE_DEFAULTS[k] !== v)), null, 2);
    try {
      await navigator.clipboard.writeText(json);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      window.prompt('Configuración del cubo', json);
    }
  };

  return (
    <Box sx={{ position: 'absolute', top: 12, right: 12, zIndex: 20, width: 300, maxHeight: 'calc(100% - 24px)', overflowY: 'auto',
      p: 1.5, borderRadius: 2, backgroundColor: 'rgba(12,15,16,0.92)', border: '1px solid rgba(255,255,255,0.12)', cursor: 'default',
      backdropFilter: 'blur(8px)', userSelect: 'none' }}>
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
            <MenuItem value="SCENE_ACTIVE@0.5">SCENE_ACTIVE · desintegración</MenuItem>
            <MenuItem value="SCENE_ACTIVE@0.7">SCENE_ACTIVE · reconstrucción</MenuItem>
          </TextField>
          <TextField select size="small" label="Material" value={material || ''} onChange={(e) => onMaterial(e.target.value || null)}>
            <MenuItem value="">Según estado</MenuItem>
            {Object.entries(MATERIALS).map(([k, m]) => <MenuItem key={k} value={k}>{m.label}</MenuItem>)}
          </TextField>
          <TextField select size="small" label="Calidad" value={quality} onChange={(e) => onQuality(e.target.value)}>
            {QUALITY_ORDER.map((k) => <MenuItem key={k} value={k}>{QUALITY[k].label}</MenuItem>)}
          </TextField>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <Typography variant="caption" sx={{ flex: 1 }}>Color base</Typography>
            <input type="color" aria-label="Color base" value={config.color} onChange={(e) => set('color', e.target.value)} />
          </Stack>
          {Object.entries(RANGES).map(([key, [min, max, step, label]]) => (
            <Box key={key}>
              <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                <Typography variant="caption">{label}</Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>{Number(config[key]).toFixed(2)}</Typography>
              </Stack>
              <Slider size="small" min={min} max={max} step={step} value={config[key]} onChange={(_, v) => set(key, v)} aria-label={label} />
            </Box>
          ))}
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
