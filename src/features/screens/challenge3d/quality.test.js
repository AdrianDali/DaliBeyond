import { describe, expect, it } from 'vitest';

import { QUALITY } from './config';
import { lowerQuality, pixelRatioFor } from './quality';

describe('pixelRatioFor', () => {
  it('una TV 4K no se renderiza a 4K nativo', () => {
    const dpr = pixelRatioFor(QUALITY.high, 3840, 2160, 1);
    expect(3840 * dpr * 2160 * dpr).toBeLessThanOrEqual(QUALITY.high.pixels + 1);
  });

  it('respeta el DPR del equipo y el tope del perfil', () => {
    expect(pixelRatioFor(QUALITY.ultra, 1280, 720, 1)).toBe(1);
    expect(pixelRatioFor(QUALITY.medium, 390, 844, 3)).toBe(1);
  });

  it('nunca baja de 0.5', () => {
    expect(pixelRatioFor(QUALITY.low, 7680, 4320, 1)).toBe(0.5);
  });
});

describe('lowerQuality', () => {
  it('baja un perfil y se queda en el mínimo', () => {
    expect(lowerQuality('ultra')).toBe('high');
    expect(lowerQuality('low')).toBe('low');
  });
});
