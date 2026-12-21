import { useState } from 'react';
import { Button, Checkbox, FormControlLabel, FormHelperText, Link, Stack, TextField, Typography } from '@mui/material';
import toast from 'react-hot-toast';

import { fieldError } from '../../../api/client';
import { guestApi } from '../../../api/guest';
import { Panel } from '../../../components/ui';

/** Registro al evento desde el cubo. Se envía una sola vez; `onDone` recibe el estado nuevo. */
export default function CubeRegistration({ code, cube, onDone }) {
  const [form, setForm] = useState({
    first_name: cube.first_name, last_name: cube.last_name, email: '', phone: '', job_title: '',
    whatsapp_opt_in: false, privacy_accepted: false,
  });
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);

  const field = (name) => ({
    value: form[name],
    onChange: (event) => setForm((f) => ({ ...f, [name]: event.target.value })),
    error: Boolean(fieldError(error, name)),
    helperText: fieldError(error, name),
  });
  const check = (name) => (
    <Checkbox checked={form[name]} onChange={(event) => setForm((f) => ({ ...f, [name]: event.target.checked }))} sx={{ pt: 0 }} />
  );

  const submit = async (event) => {
    event.preventDefault();
    setSending(true);
    setError(null);
    try {
      onDone(await guestApi.registerCube(code, form));
      window.scrollTo({ top: 0 });
    } catch (err) {
      setError(err);
      toast.error(err.message);
      setSending(false);
    }
  };

  return (
    <Stack spacing={2.5} component="form" onSubmit={submit} noValidate>
      <Panel title="Completa tu registro">
        <Stack spacing={2.25}>
          <TextField label="Nombre" required autoComplete="given-name" {...field('first_name')} />
          <TextField label="Apellidos" required autoComplete="family-name" {...field('last_name')} />
          {/* La empresa la define Rennueva: se comparte entre invitados y no se edita aquí. */}
          {cube.company && <TextField label="Empresa" value={cube.company} disabled />}
          <TextField label="Correo" type="email" required autoComplete="email" {...field('email')} />
          <TextField label="Teléfono" type="tel" autoComplete="tel" required={form.whatsapp_opt_in} {...field('phone')}
            helperText={fieldError(error, 'phone') || '10 dígitos, o con + y lada si no es de México'} />
          <TextField label="Cargo (opcional)" autoComplete="organization-title" {...field('job_title')} />
          <FormControlLabel sx={{ alignItems: 'flex-start' }} control={check('whatsapp_opt_in')}
            label={<Typography variant="body2">Quiero recibir por WhatsApp mis accesos y resultados de Beyond 2027 (opcional).</Typography>} />
          {cube.privacy_url ? (
            <div>
              <FormControlLabel sx={{ alignItems: 'flex-start' }} control={check('privacy_accepted')}
                label={(
                  <Typography variant="body2">
                    Leí y acepto el{' '}
                    <Link href={cube.privacy_url} target="_blank" rel="noopener noreferrer">aviso de privacidad</Link>.
                  </Typography>
                )} />
              {fieldError(error, 'privacy_accepted') && <FormHelperText error>{fieldError(error, 'privacy_accepted')}</FormHelperText>}
            </div>
          ) : (
            <Typography variant="body2" color="text.secondary">
              Rennueva usará estos datos para organizar tu participación en Beyond 2027.
            </Typography>
          )}
        </Stack>
      </Panel>
      <Button type="submit" variant="bone" size="large" fullWidth disabled={sending}>
        {sending ? 'Enviando…' : 'Confirmar asistencia'}
      </Button>
    </Stack>
  );
}
