import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { guestApi } from '../../../api/guest';
import { ApiError } from '../../../api/client';
import CubePage from './CubePage';

const open = (path) => render(
  <MemoryRouter initialEntries={[path]}><Routes><Route path="/:code" element={<CubePage />} /></Routes></MemoryRouter>,
);

describe('CubePage', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('da la bienvenida con nombre y empresa', async () => {
    vi.spyOn(guestApi, 'cube').mockResolvedValue({ first_name: 'Ana', full_name: 'Ana López', company: 'Lumen', registration: 'CLOSED' });
    open('/JgrK7M2QXA');
    expect(await screen.findByText('Ana López')).toBeInTheDocument();
    expect(screen.getByText('Lumen')).toBeInTheDocument();
  });

  it('registra al invitado y muestra la confirmación', async () => {
    const cube = { first_name: 'Ana', last_name: 'López', full_name: 'Ana López', company: 'Lumen', registration: 'OPEN',
      event: { name: 'Beyond 2027', starts_at: '2027-01-20T15:00:00Z', venue: 'CDMX' }, privacy_url: 'https://r.mx/aviso' };
    vi.spyOn(guestApi, 'cube').mockResolvedValue(cube);
    const register = vi.spyOn(guestApi, 'registerCube').mockResolvedValue({ ...cube, registration: 'DONE' });
    open('/JgrK7M2QXA');
    fireEvent.change(await screen.findByLabelText(/Correo/), { target: { value: 'ana@l.mx' } });
    expect(screen.getByLabelText(/WhatsApp/)).not.toBeChecked();
    fireEvent.click(screen.getByLabelText(/aviso de privacidad/));
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar asistencia' }));
    expect(await screen.findByText('Tu asistencia está confirmada')).toBeInTheDocument();
    expect(register).toHaveBeenCalledWith('JgrK7M2QXA', expect.objectContaining({
      email: 'ana@l.mx', last_name: 'López', privacy_accepted: true, whatsapp_opt_in: false }));
  });

  it('sin aviso de privacidad publicado no pide aceptarlo', async () => {
    vi.spyOn(guestApi, 'cube').mockResolvedValue({ first_name: 'Ana', last_name: 'López', full_name: 'Ana López',
      company: 'Lumen', registration: 'OPEN', event: null, privacy_url: '' });
    open('/JgrK7M2QXA');
    expect(await screen.findByLabelText(/Nombre/)).toHaveValue('Ana');
    expect(screen.getByLabelText(/Empresa/)).toHaveValue('Lumen');
    expect(screen.queryByText(/aviso de privacidad/)).toBeNull();
  });

  it('un código desconocido muestra "no encontrado"', async () => {
    vi.spyOn(guestApi, 'cube').mockRejectedValue(new ApiError({ status: 404, code: 'NOT_FOUND' }));
    const { container } = open('/NOEXISTE99');
    await vi.waitFor(() => expect(container.textContent).not.toContain('Leyendo tu cubo'));
    expect(screen.queryByText(/bienvenida/)).toBeNull();
  });

  it('una ruta cualquiera no consulta la API', () => {
    const cube = vi.spyOn(guestApi, 'cube');
    open('/hola');
    expect(cube).not.toHaveBeenCalled();
  });
});
