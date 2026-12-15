import { describe, expect, it } from 'vitest';

import { AmbientScheduler, envelope, FEATURES, SEQUENCES } from './choreography';

describe('envelope', () => {
  it('empieza y termina en cero (sin cortes bruscos)', () => {
    expect(envelope(0)).toBe(0);
    expect(envelope(1)).toBe(0);
    expect(envelope(0.5)).toBe(1);
  });
});

describe('SEQUENCES', () => {
  it('todas las secuencias regresan al estado de reposo al terminar', () => {
    for (const [name, seq] of Object.entries(SEQUENCES)) {
      const end = seq.look(1, { material: 'vidrio' });
      for (const [key, value] of Object.entries(end)) {
        if (key === 'scanPos') continue;
        if (key === 'material') expect(value, name).toBeNull();
        else expect(Math.abs(value), `${name}.${key}`).toBeLessThan(0.02);
      }
    }
  });
});

describe('AmbientScheduler', () => {
  it('alterna flotación con secuencias destacadas sin repetir las recientes', () => {
    const s = new AmbientScheduler(7);
    const names = [];
    let time = 0;
    for (let i = 0; i < 400; i++) {
      const { name } = s.sample(time);
      if (names[names.length - 1] !== name) names.push(name);
      time += 0.5;
    }
    const features = names.filter((n) => n !== 'floating');
    expect(features.length).toBeGreaterThan(5);
    for (let i = 1; i < features.length; i++) expect(features[i]).not.toBe(features[i - 1]);
    for (const f of features) expect(FEATURES).toContain(f);
    // Entre dos destacadas siempre hay flotación.
    for (let i = 1; i < names.length; i++) {
      if (names[i] !== 'floating') expect(names[i - 1]).toBe('floating');
    }
  });

  it('es determinista con la misma semilla', () => {
    const run = () => { const s = new AmbientScheduler(42); return Array.from({ length: 60 }, (_, i) => s.sample(i * 3).name); };
    expect(run()).toEqual(run());
  });

  it('el laboratorio puede forzar una secuencia', () => {
    const s = new AmbientScheduler(1);
    s.force('scan');
    expect(s.sample(0).name).toBe('scan');
    s.force(null);
    expect(s.sample(1).name).toBe('floating');
  });
});
