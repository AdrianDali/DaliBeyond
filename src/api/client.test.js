import { describe, expect, it } from 'vitest';

import { ApiError, fieldError, toApiError } from './client';

describe('toApiError', () => {
  it('lee el formato de error del contrato', () => {
    const error = toApiError({
      response: {
        status: 400,
        headers: {},
        data: { error: { code: 'MISSING_ANSWERS', message: 'Faltan respuestas.', details: { missing: [3] } } },
      },
    });
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 400, code: 'MISSING_ANSWERS', message: 'Faltan respuestas.' });
    expect(error.details.missing).toEqual([3]);
  });

  it('distingue errores de red y de tiempo de espera', () => {
    expect(toApiError(new Error('Network Error')).code).toBe('NETWORK_ERROR');
    expect(toApiError({ code: 'ECONNABORTED' }).code).toBe('TIMEOUT');
  });

  it('da un mensaje genérico para errores 5xx sin cuerpo y lee Retry-After', () => {
    const error = toApiError({ response: { status: 503, headers: { 'retry-after': '30' }, data: '<html>' } });
    expect(error.code).toBe('SERVER_ERROR');
    expect(error.message).toMatch(/nuestro lado/);
    expect(error.retryAfter).toBe(30);
  });

  it('no envuelve dos veces', () => {
    const original = new ApiError({ code: 'X' });
    expect(toApiError(original)).toBe(original);
  });
});

describe('fieldError', () => {
  it('devuelve el primer mensaje del campo', () => {
    const error = new ApiError({ code: 'VALIDATION_ERROR', details: { email: ['Correo inválido.'], phone: 'Requerido.' } });
    expect(fieldError(error, 'email')).toBe('Correo inválido.');
    expect(fieldError(error, 'phone')).toBe('Requerido.');
    expect(fieldError(error, 'name')).toBe('');
  });
});
