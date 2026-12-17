import { useState } from 'react';
import {
  Box, Button, Chip, FormControlLabel, Radio, RadioGroup, Stack, TextField, Typography,
} from '@mui/material';
import toast from 'react-hot-toast';

import { fieldError } from '../../../api/client';
import { guestApi } from '../../../api/guest';
import { BrandLine, LoadingState, Overline, Panel } from '../../../components/ui';
import { useAsync } from '../../../hooks/useAsync';
import { palette } from '../../../theme/tokens';
import { formatTime } from '../../../utils/format';
import GuestLayout from '../GuestLayout';
import { useGuest } from '../GuestContext';

const MAX_LENGTH = 280;

const STATUS_CHIP = {
  PENDING: { label: 'En revisión', color: palette.yellow },
  APPROVED: { label: 'En el muro', color: palette.green },
  REJECTED: { label: 'No publicado', color: palette.textMuted },
};

/** Comentario para el muro colectivo (M04). Queda en revisión hasta que el staff lo aprueba. */
export default function FeedbackPage() {
  const { me, refresh } = useGuest();
  const { data, loading, reload } = useAsync(() => guestApi.feedback(), []);
  const [body, setBody] = useState('');
  const [mode, setMode] = useState('COMPANY');
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);

  const items = data?.items || [];
  const limit = data?.limit ?? me.feedback.limit;
  const reachedLimit = items.length >= limit;
  const authorPreview = {
    COMPANY: me.participant.company || me.contact_defaults.contact_name,
    NAME: me.contact_defaults.contact_name,
    ANONYMOUS: 'Asistente Beyond',
  }[mode];

  const submit = async (event) => {
    event.preventDefault();
    setSending(true);
    setError(null);
    try {
      const response = await guestApi.sendFeedback({ body, display_mode: mode });
      toast.success(response.message);
      setBody('');
      reload();
      refresh();
    } catch (err) {
      setError(err);
      if (err.code !== 'VALIDATION_ERROR') toast.error(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <GuestLayout back="/b27">
      <Stack spacing={2.5}>
        <Box>
          <BrandLine />
          <Typography variant="h4" component="h1" sx={{ mt: 2, lineHeight: 1.2 }}>
            {data?.prompt || me.feedback.prompt}
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1 }}>
            Tu compromiso aparecerá en el muro del evento cuando el equipo lo apruebe.
          </Typography>
        </Box>

        {loading && !data ? <LoadingState minHeight={160} /> : reachedLimit ? (
          <Panel>
            <Typography fontWeight={500}>¡Gracias por participar!</Typography>
            <Typography color="text.secondary" variant="body2" sx={{ mt: 0.5 }}>
              Ya enviaste los {limit} compromisos que permite el muro.
            </Typography>
          </Panel>
        ) : (
          <Panel component="form" onSubmit={submit} noValidate>
            <TextField
              label="Tu compromiso"
              value={body}
              onChange={(e) => setBody(e.target.value.slice(0, MAX_LENGTH))}
              multiline minRows={4}
              placeholder="Por ejemplo: medir cuántos kilos de PET y cartón generamos al mes."
              error={Boolean(fieldError(error, 'body'))}
              helperText={fieldError(error, 'body') || `${body.length} / ${MAX_LENGTH}`}
              slotProps={{ formHelperText: { sx: { textAlign: fieldError(error, 'body') ? 'left' : 'right' } } }}
            />
            <Overline sx={{ mt: 2.5, mb: 1 }}>¿Cómo quieres aparecer?</Overline>
            <RadioGroup value={mode} onChange={(e) => setMode(e.target.value)}>
              <FormControlLabel value="COMPANY" control={<Radio />} label="Con el nombre de mi empresa" />
              <FormControlLabel value="NAME" control={<Radio />} label="Con mi nombre" />
              <FormControlLabel value="ANONYMOUS" control={<Radio />} label="Anónimo" />
            </RadioGroup>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              Se verá como: <Box component="span" sx={{ color: palette.text }}>{authorPreview}</Box>
            </Typography>
            <Button type="submit" variant="bone" size="large" fullWidth sx={{ mt: 3 }}
              disabled={sending || body.trim().length < 3}>
              {sending ? 'Enviando…' : 'Enviar al muro'}
            </Button>
            <Typography variant="caption" sx={{ display: 'block', textAlign: 'center', mt: 1.5,
              color: palette.textMuted }}>
              Puedes enviar hasta {limit}. Llevas {items.length}.
            </Typography>
          </Panel>
        )}

        {items.length > 0 && (
          <Panel title="Tus compromisos">
            <Stack spacing={2} divider={<Box sx={{ borderTop: `1px solid ${palette.border}` }} />}>
              {items.map((item) => {
                const chip = STATUS_CHIP[item.status] || STATUS_CHIP.PENDING;
                return (
                  <Box key={item.created_at + item.body}>
                    <Typography>{item.body}</Typography>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mt: 1 }}>
                      <Chip size="small" label={chip.label} variant="outlined"
                        sx={{ color: chip.color, borderColor: chip.color }} />
                      <Typography variant="caption" color="text.secondary">{formatTime(item.created_at)}</Typography>
                    </Stack>
                  </Box>
                );
              })}
            </Stack>
          </Panel>
        )}
      </Stack>
    </GuestLayout>
  );
}
