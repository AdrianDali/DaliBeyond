import * as THREE from 'three';

/**
 * Grabados de las caras del cubo. Se dibujan una vez en un canvas 2D y se usan como textura de
 * planos pegados a cada cara: rotan con la geometría y respetan su perspectiva (no son HTML).
 * Son blancos sobre transparente; el color lo pone el material (verde Rennueva u otro acabado).
 */

const SIZE = 512;
const FONT = '"Inter", "Roboto", system-ui, sans-serif';

function canvasTexture(draw) {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  const paint = () => {
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.strokeStyle = '#fff';
    ctx.fillStyle = '#fff';
    draw(ctx);
  };
  paint();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  // Repinta cuando la tipografía termina de cargar (la primera vez puede usar la de respaldo).
  document.fonts?.ready.then(() => { paint(); texture.needsUpdate = true; });
  return texture;
}

/** Marco fino con esquinas, común a todas las caras: da el carácter de "artefacto diseñado". */
function frame(ctx, inset = 34) {
  const s = SIZE - inset * 2;
  const c = 46;
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.55;
  for (const [x, y, dx, dy] of [[inset, inset, 1, 1], [inset + s, inset, -1, 1], [inset, inset + s, 1, -1], [inset + s, inset + s, -1, -1]]) {
    ctx.beginPath();
    ctx.moveTo(x, y + c * dy);
    ctx.lineTo(x, y);
    ctx.lineTo(x + c * dx, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function nfcWaves(ctx, cx, cy, scale = 1, count = 3) {
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    ctx.lineWidth = 14 * scale;
    ctx.globalAlpha = 1 - i * 0.22;
    ctx.beginPath();
    ctx.arc(cx, cy, (46 + i * 44) * scale, -Math.PI / 4, Math.PI / 4);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, 14 * scale, 0, Math.PI * 2);
  ctx.fill();
}

export function createFaceTextures() {
  const front = canvasTexture((ctx) => {
    frame(ctx);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 210px ${FONT}`;
    ctx.fillText('B27', SIZE / 2, SIZE / 2 - 10);
    ctx.font = `600 30px ${FONT}`;
    ctx.globalAlpha = 0.7;
    ctx.letterSpacing = '12px';
    ctx.fillText('BEYOND 2027', SIZE / 2 + 6, SIZE / 2 + 128);
    ctx.globalAlpha = 1;
  });

  const nfc = canvasTexture((ctx) => {
    frame(ctx);
    nfcWaves(ctx, SIZE / 2 - 40, SIZE / 2, 1.25);
    ctx.textAlign = 'center';
    ctx.font = `700 34px ${FONT}`;
    ctx.globalAlpha = 0.75;
    ctx.letterSpacing = '10px';
    ctx.fillText('NFC', SIZE / 2 + 5, SIZE - 86);
    ctx.globalAlpha = 1;
  });

  const circuit = canvasTexture((ctx) => {
    frame(ctx);
    ctx.lineWidth = 4;
    ctx.globalAlpha = 0.6;
    const paths = [
      [[96, 150], [210, 150], [250, 190], [416, 190]],
      [[96, 256], [180, 256], [220, 296], [330, 296], [360, 266], [416, 266]],
      [[96, 362], [260, 362], [300, 322], [416, 322]],
    ];
    for (const path of paths) {
      ctx.beginPath();
      path.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
      for (const [x, y] of [path[0], path[path.length - 1]]) {
        ctx.beginPath();
        ctx.arc(x, y, 9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 0.8;
    ctx.textAlign = 'center';
    ctx.font = `600 28px ${FONT}`;
    ctx.letterSpacing = '12px';
    ctx.fillText('RENNUEVA', SIZE / 2 + 6, SIZE - 70);
    ctx.globalAlpha = 1;
  });

  const grid = canvasTexture((ctx) => {
    frame(ctx);
    ctx.globalAlpha = 0.5;
    for (let x = 0; x < 7; x++) {
      for (let y = 0; y < 7; y++) {
        const on = (x * 3 + y * 5) % 7 < 2;
        ctx.globalAlpha = on ? 0.95 : 0.28;
        ctx.beginPath();
        ctx.arc(118 + x * 46, 118 + y * 46, on ? 9 : 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  });

  const coil = canvasTexture((ctx) => {
    frame(ctx);
    ctx.lineWidth = 5;
    for (let i = 0; i < 6; i++) {
      ctx.globalAlpha = 0.25 + i * 0.1;
      const inset = 110 + i * 22;
      ctx.strokeRect(inset, inset, SIZE - inset * 2, SIZE - inset * 2);
    }
    ctx.globalAlpha = 1;
  });

  const back = canvasTexture((ctx) => {
    frame(ctx);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 120px ${FONT}`;
    ctx.globalAlpha = 0.9;
    ctx.fillText('B27', SIZE / 2, SIZE / 2 - 40);
    ctx.font = `500 26px ${FONT}`;
    ctx.globalAlpha = 0.6;
    ctx.letterSpacing = '8px';
    ctx.fillText('SEGUNDA VIDA', SIZE / 2 + 4, SIZE / 2 + 60);
    ctx.fillText('DE LOS MATERIALES', SIZE / 2 + 4, SIZE / 2 + 100);
    ctx.globalAlpha = 1;
  });

  // Orden de las caras: +X, -X, +Y, -Y, +Z, -Z
  return [nfc, circuit, grid, coil, front, back];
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
