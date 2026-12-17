import * as THREE from 'three';

import { fonts } from '../../../theme/tokens';

/**
 * Grabados de las caras del cubo. Se dibujan una vez en un canvas 2D y se usan como textura de
 * las ventanas de vidrio de cada panel: rotan con la geometría y respetan su perspectiva.
 * Son blancos sobre transparente; el color lo pone el material (verde Rennueva u otro acabado).
 *
 * Cada cara tiene un concepto propio y legible a distancia (sin texto diminuto):
 *   +Z identidad y participación (B27) · +X conectividad (NFC) · +Y circularidad
 *   −Y materiales (capas) · −X innovación (circuito + RENNUEVA) · −Z transformación (□ → ○)
 */

const SIZE = 1024;
const C = SIZE / 2;
const FONT = fonts.body;

function canvasTexture(draw) {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  const paint = () => {
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.strokeStyle = '#fff';
    ctx.fillStyle = '#fff';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = 1;
    ctx.letterSpacing = '0px';
    draw(ctx);
  };
  paint();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  // Repinta cuando la tipografía termina de cargar (la primera vez puede usar la de respaldo).
  // El canvas no pide por sí solo los pesos que usa: se cargan explícitamente.
  const fontsReady = document.fonts
    ? Promise.all(['600', '800'].map((w) => document.fonts.load(`${w} 64px ${FONT}`))).catch(() => {})
    : null;
  fontsReady?.then(() => { paint(); texture.needsUpdate = true; });
  return texture;
}

/** Marcas de registro en las esquinas y una retícula de escala: lenguaje común de "pieza técnica". */
function frame(ctx) {
  const inset = 56;
  const s = SIZE - inset * 2;
  const c = 84;
  ctx.lineWidth = 5;
  ctx.globalAlpha = 0.55;
  for (const [x, y, dx, dy] of [[inset, inset, 1, 1], [inset + s, inset, -1, 1], [inset, inset + s, 1, -1], [inset + s, inset + s, -1, -1]]) {
    ctx.beginPath();
    ctx.moveTo(x, y + c * dy);
    ctx.lineTo(x, y);
    ctx.lineTo(x + c * dx, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.3;
  for (let i = 1; i < 8; i++) {
    const t = inset + (s * i) / 8;
    ctx.fillRect(t - 2, inset - 14, 4, i % 4 ? 8 : 16);
    ctx.fillRect(t - 2, inset + s + 6, 4, i % 4 ? 8 : 16);
  }
  ctx.globalAlpha = 1;
}

function label(ctx, text, y, size = 52, spacing = 18, alpha = 0.75) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${size}px ${FONT}`;
  ctx.letterSpacing = `${spacing}px`;
  ctx.globalAlpha = alpha;
  ctx.fillText(text, C + spacing / 2, y);
  ctx.globalAlpha = 1;
  ctx.letterSpacing = '0px';
}

function arrowHead(ctx, x, y, angle, size) {
  ctx.beginPath();
  ctx.moveTo(x + Math.cos(angle) * size, y + Math.sin(angle) * size);
  ctx.lineTo(x + Math.cos(angle + 2.5) * size, y + Math.sin(angle + 2.5) * size);
  ctx.lineTo(x + Math.cos(angle - 2.5) * size, y + Math.sin(angle - 2.5) * size);
  ctx.closePath();
  ctx.fill();
}

/** Cuadrado con esquinas redondeadas (arcTo: compatible con navegadores de TV antiguos). */
function roundedSquare(ctx, cx, cy, size, r) {
  const h = size / 2;
  const radius = Math.max(0.01, Math.min(r, h));
  ctx.beginPath();
  ctx.moveTo(cx, cy - h);
  ctx.arcTo(cx + h, cy - h, cx + h, cy + h, radius);
  ctx.arcTo(cx + h, cy + h, cx - h, cy + h, radius);
  ctx.arcTo(cx - h, cy + h, cx - h, cy - h, radius);
  ctx.arcTo(cx - h, cy - h, cx + h, cy - h, radius);
  ctx.closePath();
}

export function createFaceTextures() {
  // +Z · identidad y participación
  const front = canvasTexture((ctx) => {
    frame(ctx);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 400px ${FONT}`;
    ctx.letterSpacing = '-8px';
    ctx.fillText('B27', C - 4, C - 30);
    ctx.lineWidth = 6;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.moveTo(C - 250, C + 190);
    ctx.lineTo(C + 250, C + 190);
    ctx.stroke();
    label(ctx, 'BEYOND 2027', C + 270, 60, 22, 0.8);
  });

  // +X · conectividad (punto de lectura NFC)
  const nfc = canvasTexture((ctx) => {
    frame(ctx);
    const cx = C - 70;
    for (let i = 0; i < 4; i++) {
      ctx.lineWidth = 26;
      ctx.globalAlpha = 1 - i * 0.2;
      ctx.beginPath();
      ctx.arc(cx, C - 40, 90 + i * 86, -Math.PI / 4, Math.PI / 4);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(cx, C - 40, 32, 0, Math.PI * 2);
    ctx.fill();
    label(ctx, 'NFC', SIZE - 190, 72, 26, 0.85);
  });

  // −X · innovación (trazas de circuito)
  const circuit = canvasTexture((ctx) => {
    frame(ctx);
    ctx.lineWidth = 9;
    ctx.globalAlpha = 0.7;
    const paths = [
      [[190, 270], [420, 270], [500, 350], [834, 350]],
      [[190, 480], [350, 480], [430, 560], [650, 560], [710, 500], [834, 500]],
      [[190, 690], [520, 690], [600, 610], [834, 610]],
    ];
    for (const path of paths) {
      ctx.beginPath();
      path.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
      for (const [x, y] of [path[0], path[path.length - 1]]) {
        ctx.beginPath();
        ctx.arc(x, y, 18, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    label(ctx, 'RENNUEVA', SIZE - 170, 56, 20, 0.8);
  });

  // +Y · circularidad (tres flechas en ciclo)
  const circular = canvasTexture((ctx) => {
    frame(ctx);
    const r = 250;
    ctx.lineWidth = 30;
    for (let i = 0; i < 3; i++) {
      const a0 = (i * Math.PI * 2) / 3 + 0.22;
      const a1 = a0 + (Math.PI * 2) / 3 - 0.55;
      ctx.globalAlpha = 0.95 - i * 0.12;
      ctx.beginPath();
      ctx.arc(C, C, r, a0, a1);
      ctx.stroke();
      arrowHead(ctx, C + Math.cos(a1) * r, C + Math.sin(a1) * r, a1 + Math.PI / 2, 52);
    }
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(C, C, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  });

  // −Y · materiales (capas apiladas, cada una con una trama distinta)
  const layers = canvasTexture((ctx) => {
    frame(ctx);
    const w = 600;
    const h = 92;
    for (let i = 0; i < 5; i++) {
      const y = 240 + i * 118;
      const x = C - w / 2 + (i % 2 ? 30 : -30);
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 7;
      ctx.strokeRect(x, y, w, h);
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 5;
      for (let k = -h; k < w; k += [22, 34, 48, 26, 60][i]) {
        ctx.beginPath();
        if (i % 3 === 0) { ctx.moveTo(x + k, y + h); ctx.lineTo(x + k + h, y); } // diagonal
        else if (i % 3 === 1) { ctx.moveTo(x + k, y); ctx.lineTo(x + k, y + h); } // vertical
        else { ctx.arc(x + k + 24, y + h / 2, 10, 0, Math.PI * 2); ctx.fill(); } // puntos
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  });

  // −Z · transformación (una forma que pasa de cuadrado a círculo)
  const transform = canvasTexture((ctx) => {
    frame(ctx);
    const steps = 5;
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      const size = 150 - i * 6;
      const x = 170 + i * 171;
      const y = C - 40;
      ctx.globalAlpha = 0.45 + t * 0.55;
      ctx.lineWidth = 12;
      roundedSquare(ctx, x, y, size, (size / 2) * t);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(170, C + 110);
    ctx.lineTo(854, C + 110);
    ctx.stroke();
    arrowHead(ctx, 864, C + 110, 0, 26);
    label(ctx, 'SEGUNDA VIDA', SIZE - 190, 56, 18, 0.8);
  });

  // Orden de las caras: +X, -X, +Y, -Y, +Z, -Z
  return [nfc, circuit, circular, layers, front, transform];
}

/** Degradado radial para el halo (sustituye al bloom: barato y estable en TVs). */
export function createGlowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,255,255,0.9)');
  g.addColorStop(0.25, 'rgba(255,255,255,0.35)');
  g.addColorStop(0.6, 'rgba(255,255,255,0.08)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
