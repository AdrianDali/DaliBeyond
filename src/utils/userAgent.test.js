import { describe, expect, it } from 'vitest';

import { describeDevice } from './userAgent';

describe('describeDevice', () => {
  it('reconoce los casos comunes', () => {
    expect(describeDevice('Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) Version/19.0 Mobile Safari/604.1')).toBe('iPhone · Safari');
    expect(describeDevice('Mozilla/5.0 (Linux; Android 16) Chrome/140 Mobile Safari/537.36')).toBe('Android · Chrome');
    expect(describeDevice('Mozilla/5.0 (Windows NT 10.0) Chrome/140 Safari/537.36 Edg/140')).toBe('Windows · Edge');
  });

  it('distingue vacío de desconocido', () => {
    expect(describeDevice('')).toBe('');
    expect(describeDevice('curl/8.5')).toBe('Otro');
  });
});
