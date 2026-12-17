import { useState } from 'react';
import { Box, Button, MenuItem, Stack, TextField, Typography } from '@mui/material';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';

import { fieldError } from '../../../api/client';
import { guestApi } from '../../../api/guest';
import { BrandLine, Panel } from '../../../components/ui';
import { palette } from '../../../theme/tokens';
import GuestLayout from '../GuestLayout';
import { useGuest } from '../GuestContext';
import { shortTitle } from '../pulse';

const INTERESTS = [
  'Revisión de cumplimiento ambiental',
  'Diagnóstico de madurez corporativa',
  'Gestión integral de residuos',
  'Reciclaje y economía circular',
  'Estrategia y reportes ESG',
  'Otro',
];

const DEFAULT_INTEREST = {
  environmental: 'Revisión de cumplimiento ambiental',
  corporate: 'Diagnóstico de madurez corporativa',
};

/** Solicitud de información (POST /guest/leads/). Viene del botón del resultado o del inicio. */
export default function InterestPage() {
  const { me } = useGuest();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const fromSlug = params.get('diagnostico');
  const fromQuestionnaire = me.questionnaires.find((q) => q.slug === fromSlug && q.status === 'COMPLETED');

  const [form, setForm] = useState(() => ({
    ...me.contact_defaults,
    interest: DEFAULT_INTEREST[fromQuestionnaire?.slug] || INTERESTS[0],
    message: '',
  }));
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);

  const update = (field) => (event) => setForm((f) => ({ ...f, [field]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setSending(true);
    setError(null);
    try {
      await guestApi.createLead({
        ...form,
        source: fromQuestionnaire ? 'ASSESSMENT_CTA' : 'FORM',
        ...(fromQuestionnaire ? { questionnaire: fromQuestionnaire.slug } : {}),
      });
      setDone(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err);
      if (err.code !== 'VALIDATION_ERROR') toast.error(err.message);
    } finally {
      setSending(false);
    }
  };

  if (done) {
    return (
      <GuestLayout back="/b27">
        <Stack spacing={3} sx={{ alignItems: 'center', textAlign: 'center', pt: 8 }}>
          <CheckCircleRoundedIcon sx={{ fontSize: 72, color: palette.green }} />
          <Typography variant="h4" component="h1">¡Gracias, {me.participant.first_name}!</Typography>
          <Typography color="text.secondary" sx={{ maxWidth: 360 }}>
            Recibimos tu solicitud. Un especialista de Rennueva te contactará para dar seguimiento.
          </Typography>
          <Button variant="bone" size="large" fullWidth onClick={() => navigate('/b27')}>Volver al inicio</Button>
        </Stack>
      </GuestLayout>
    );
  }

  return (
    <GuestLayout back={-1}>
      <Stack spacing={2.5} component="form" onSubmit={submit} noValidate>
        <Box>
          <BrandLine />
          <Typography variant="h4" component="h1" sx={{ mt: 2, lineHeight: 1.15 }}>
            {fromQuestionnaire ? 'Conoce tu exposición real' : 'Habla con Rennueva'}
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1 }}>
            {fromQuestionnaire
              ? `Un especialista revisará contigo tu resultado de ${shortTitle(fromQuestionnaire.title)} y los siguientes pasos.`
              : 'Déjanos tus datos y cuéntanos qué necesitas. Te contactamos después del evento.'}
          </Typography>
        </Box>

        <Panel>
          <Stack spacing={2.25}>
            <TextField select label="¿Qué te interesa?" value={form.interest} onChange={update('interest')}
              error={Boolean(fieldError(error, 'interest'))} helperText={fieldError(error, 'interest')}>
              {INTERESTS.map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}
            </TextField>
            <TextField label="Nombre" value={form.contact_name} onChange={update('contact_name')} required
              autoComplete="name" error={Boolean(fieldError(error, 'contact_name'))}
              helperText={fieldError(error, 'contact_name')} />
            <TextField label="Empresa" value={form.company_name} onChange={update('company_name')}
              autoComplete="organization" />
            <TextField label="Correo" type="email" value={form.contact_email} onChange={update('contact_email')}
              autoComplete="email" error={Boolean(fieldError(error, 'contact_email'))}
              helperText={fieldError(error, 'contact_email')} />
            <TextField label="Teléfono" type="tel" value={form.contact_phone} onChange={update('contact_phone')}
              autoComplete="tel" error={Boolean(fieldError(error, 'contact_phone'))}
              helperText={fieldError(error, 'contact_phone') || 'Con lada, p. ej. +52 55 1234 5678'} />
            <TextField label="Mensaje (opcional)" value={form.message} onChange={update('message')} multiline
              minRows={3} slotProps={{ htmlInput: { maxLength: 1000 } }}
              placeholder="Por ejemplo: tenemos auditoría de un cliente en marzo." />
          </Stack>
        </Panel>

        {fieldError(error, 'questionnaire') && (
          <Typography color="error" variant="body2">{fieldError(error, 'questionnaire')}</Typography>
        )}

        <Button type="submit" variant="bone" size="large" fullWidth disabled={sending}>
          {sending ? 'Enviando…' : 'Solicitar información'}
        </Button>
        <Typography variant="caption" sx={{ textAlign: 'center', color: palette.textMuted }}>
          Usaremos estos datos solo para dar seguimiento a tu solicitud.
        </Typography>
      </Stack>
    </GuestLayout>
  );
}
