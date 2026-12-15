import { describe, expect, it } from 'vitest';

import { formatNumber, formatPercent, formatTime, pad2, timeAgo } from './format';

describe('format', () => {
  it('formatNumber usa separadores es-MX y guion para vacíos', () => {
    expect(formatNumber(1234.56)).toBe('1,234.6');
    expect(formatNumber(null)).toBe('—');
    expect(formatNumber('x')).toBe('—');
  });

  it('formatPercent redondea y tolera total cero', () => {
    expect(formatPercent(1, 3)).toBe('33 %');
    expect(formatPercent(5, 0)).toBe('0 %');
  });

  it('formatTime muestra la hora de Ciudad de México', () => {
    expect(formatTime('2027-01-20T16:05:00Z')).toMatch(/10:05/);
    expect(formatTime(null)).toBe('—');
  });

  it('timeAgo escala de segundos a días', () => {
    const now = Date.parse('2027-01-20T12:00:00Z');
    expect(timeAgo('2027-01-20T11:59:50Z', now)).toBe('hace un momento');
    expect(timeAgo('2027-01-20T11:50:00Z', now)).toBe('hace 10 min');
    expect(timeAgo('2027-01-20T09:00:00Z', now)).toBe('hace 3 h');
    expect(timeAgo('2027-01-18T12:00:00Z', now)).toBe('hace 2 d');
    expect(timeAgo(null, now)).toBe('nunca');
  });

  it('pad2 rellena con cero', () => {
    expect(pad2(3)).toBe('03');
    expect(pad2(12)).toBe('12');
  });
});
