import { describe, expect, it } from 'vitest';

import { buildSteps, firstPendingStep, scoreColor, shortTitle, stepQuestions } from './pulse';
import { palette } from '../../theme/tokens';

const environmental = {
  dimensions: [],
  questions: [1, 2, 3, 4, 5].map((order) => ({ order, dimension: null })),
};

const corporate = {
  dimensions: [{ order: 1, name: 'Calidad' }, { order: 2, name: 'Seguridad' }],
  questions: [
    { order: 1, dimension: 1 }, { order: 2, dimension: 1 },
    { order: 3, dimension: 2 }, { order: 4, dimension: 2 },
  ],
};

describe('buildSteps', () => {
  it('pone una pregunta por paso cuando no hay dimensiones', () => {
    const steps = buildSteps(environmental);
    expect(steps.map((s) => s.type)).toEqual(['cover', 'question', 'question', 'question', 'question', 'question', 'result']);
    expect(steps[1]).toMatchObject({ index: 0, total: 5 });
  });

  it('agrupa por dimensión cuando las hay', () => {
    const steps = buildSteps(corporate);
    expect(steps.map((s) => s.type)).toEqual(['cover', 'dimension', 'dimension', 'result']);
    expect(steps[2].questions.map((q) => q.order)).toEqual([3, 4]);
  });

  it('omite dimensiones sin preguntas', () => {
    const steps = buildSteps({ ...corporate, dimensions: [...corporate.dimensions, { order: 3, name: 'Vacía' }] });
    expect(steps.filter((s) => s.type === 'dimension')).toHaveLength(2);
  });

  it('devuelve una lista vacía sin cuestionario', () => {
    expect(buildSteps(null)).toEqual([]);
  });
});

describe('firstPendingStep', () => {
  it('apunta a la primera pregunta sin responder', () => {
    const steps = buildSteps(environmental);
    expect(firstPendingStep(steps, {})).toBe(1);
    expect(firstPendingStep(steps, { 1: 'A', 2: 'B' })).toBe(3);
  });

  it('apunta al resultado cuando todo está respondido', () => {
    const steps = buildSteps(corporate);
    expect(firstPendingStep(steps, { 1: 'A', 2: 'A', 3: 'B', 4: 'C' })).toBe(steps.length - 1);
  });

  it('en dimensiones, una respuesta faltante deja pendiente el paso completo', () => {
    const steps = buildSteps(corporate);
    expect(firstPendingStep(steps, { 1: 'A', 2: 'A', 3: 'B' })).toBe(2);
  });
});

describe('helpers', () => {
  it('stepQuestions solo devuelve preguntas en pasos con preguntas', () => {
    const steps = buildSteps(corporate);
    expect(stepQuestions(steps[0])).toEqual([]);
    expect(stepQuestions(steps[1])).toHaveLength(2);
    expect(stepQuestions(undefined)).toEqual([]);
  });

  it('shortTitle quita el sufijo Pulse', () => {
    expect(shortTitle('Environmental Compliance Pulse')).toBe('Environmental Compliance');
    expect(shortTitle()).toBe('');
  });

  it('scoreColor usa los umbrales provisionales', () => {
    expect(scoreColor(null)).toBe(palette.textSecondary);
    expect(scoreColor(80)).toBe(palette.green);
    expect(scoreColor(68)).toBe(palette.yellow);
    expect(scoreColor(55)).toBe(palette.orange);
    expect(scoreColor(20)).toBe(palette.red);
  });
});
