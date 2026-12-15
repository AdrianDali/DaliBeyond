import { useState } from 'react';
import {
  Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, InputAdornment,
  Stack, TextField, Tooltip, Typography,
} from '@mui/material';
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded';
import QrCode2RoundedIcon from '@mui/icons-material/QrCode2Rounded';
import { QRCodeSVG } from 'qrcode.react';
import toast from 'react-hot-toast';

import { staffApi } from '../../../api/staff';
import { palette, radius } from '../../../theme/tokens';
import { formatDateTime } from '../../../utils/format';

/**
 * Acceso alternativo cuando el WhatsApp no llega (cotización §4.3, R07). El staff confirma, se
 * emite un enlace nuevo y el invitado escanea el QR desde su teléfono. Los enlaces anteriores
 * siguen vigentes hasta su vencimiento.
 */
export default function AccessLinkDialog({ participant, onClose }) {
  return (
    <Dialog open={Boolean(participant)} onClose={onClose} maxWidth="xs" fullWidth aria-labelledby="access-link-title">
      <DialogTitle id="access-link-title" sx={{ pb: 1 }}>Acceso con código QR</DialogTitle>
      {/* `key`: cada invitado empieza su propio flujo. */}
      {participant && <AccessLinkContent key={participant.id} participant={participant} onClose={onClose} />}
    </Dialog>
  );
}

function AccessLinkContent({ participant, onClose }) {
  const [state, setState] = useState({ step: 'confirm', link: null, error: null });

  const generate = async () => {
    setState({ step: 'loading', link: null, error: null });
    try {
      const link = await staffApi.accessLink(participant.id);
      setState({ step: 'ready', link, error: null });
    } catch (error) {
      setState({ step: 'confirm', link: null, error });
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(state.link.url);
      toast.success('Enlace copiado');
    } catch {
      toast.error('No se pudo copiar; selecciónalo manualmente.');
    }
  };

  if (state.step === 'ready') {
    const { link } = state;
    return (
      <>
        <DialogContent>
          <Stack spacing={2} sx={{ alignItems: 'center' }}>
            <Typography variant="body2" sx={{ color: palette.textSecondary, textAlign: 'center' }}>
              Pide a <Box component="b" sx={{ color: palette.text }}>{link.participant}</Box> que escanee el código con la
              cámara de su teléfono.
            </Typography>
            <Box sx={{ p: 2, backgroundColor: '#fff', borderRadius: `${radius.lg}px` }}
              role="img" aria-label={`Código QR del enlace personal de ${link.participant}`}>
              <QRCodeSVG value={link.url} size={232} level="M" />
            </Box>
            <TextField value={link.url} size="small" label="Enlace personal"
              slotProps={{
                htmlInput: { readOnly: true, onFocus: (e) => e.target.select() },
                input: { endAdornment: (
                  <InputAdornment position="end">
                    <Tooltip title="Copiar enlace">
                      <IconButton edge="end" size="small" onClick={copy} aria-label="Copiar enlace">
                        <ContentCopyRoundedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </InputAdornment>
                ) },
              }} />
            <Typography variant="caption" sx={{ color: palette.textMuted, textAlign: 'center' }}>
              Vigente hasta {formatDateTime(link.expires_at)}. Es personal: no lo compartas en grupos.
            </Typography>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button variant="bone" onClick={onClose}>Listo</Button>
        </DialogActions>
      </>
    );
  }

  const loading = state.step === 'loading';
  return (
    <>
      <DialogContent>
        <Stack spacing={2}>
          <Typography variant="body2" sx={{ color: palette.textSecondary }}>
            Se generará un enlace personal nuevo para <Box component="b" sx={{ color: palette.text }}>{participant.full_name}</Box>
            {participant.company ? ` (${participant.company})` : ''}. Úsalo cuando el invitado no recibió su WhatsApp.
          </Typography>
          <Typography variant="body2" sx={{ color: palette.textSecondary }}>
            Los enlaces que ya tenga siguen funcionando.
          </Typography>
          {state.error && <Alert severity="error" variant="outlined">{state.error.message}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} disabled={loading} sx={{ color: palette.textSecondary }}>Cancelar</Button>
        <Button variant="bone" onClick={generate} disabled={loading}
          startIcon={loading ? <CircularProgress size={16} sx={{ color: 'inherit' }} /> : <QrCode2RoundedIcon />}>
          {loading ? 'Generando…' : 'Generar código QR'}
        </Button>
      </DialogActions>
    </>
  );
}
