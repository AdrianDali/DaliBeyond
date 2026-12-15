import { useEffect, useState } from 'react';
import {
  Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography,
} from '@mui/material';
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded';
import { QRCodeSVG } from 'qrcode.react';
import toast from 'react-hot-toast';

import { staffApi } from '../../../api/staff';
import { LoadingState } from '../../../components/ui';
import { formatDateTime } from '../../../utils/format';

/**
 * Acceso alternativo cuando el WhatsApp no llega (cotización §4.3, R07): el staff genera un enlace
 * nuevo y el invitado escanea el QR desde su teléfono. Cada vez se emite un token distinto.
 */
export default function AccessLinkDialog({ participant, onClose }) {
  return (
    <Dialog open={Boolean(participant)} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Enlace de acceso</DialogTitle>
      {/* `key`: cada invitado monta su propio contenido y genera su propio enlace. */}
      {participant && <AccessLinkContent key={participant.id} participant={participant} onClose={onClose} />}
    </Dialog>
  );
}

function AccessLinkContent({ participant, onClose }) {
  const [state, setState] = useState({ loading: true, link: null, error: null });

  useEffect(() => {
    let active = true;
    staffApi.accessLink(participant.id)
      .then((link) => active && setState({ loading: false, link, error: null }))
      .catch((error) => active && setState({ loading: false, link: null, error }));
    return () => {
      active = false;
    };
  }, [participant.id]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(state.link.url);
      toast.success('Enlace copiado');
    } catch {
      toast.error('No se pudo copiar; selecciónalo manualmente.');
    }
  };

  return (
    <>
      <DialogContent>
        {state.loading && <LoadingState minHeight={280} label="Generando enlace…" />}
        {state.error && <Alert severity="error" variant="outlined">{state.error.message}</Alert>}
        {state.link && (
          <Stack spacing={2} sx={{ alignItems: 'center' }}>
            <Typography variant="body2" color="text.secondary" textAlign="center">
              Pide a <b>{state.link.participant}</b> que escanee el código con la cámara de su teléfono.
            </Typography>
            <Box sx={{ p: 2, backgroundColor: '#fff', borderRadius: 3 }}>
              <QRCodeSVG value={state.link.url} size={220} level="M" />
            </Box>
            <TextField value={state.link.url} size="small" label="Enlace personal"
              slotProps={{ htmlInput: { readOnly: true, onFocus: (e) => e.target.select() } }} />
            <Typography variant="caption" color="text.secondary">
              Vigente hasta {formatDateTime(state.link.expires_at)}. Es personal: no lo compartas en grupos.
            </Typography>
          </Stack>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        {state.link && <Button startIcon={<ContentCopyRoundedIcon />} onClick={copy}>Copiar</Button>}
        <Button variant="ghost" onClick={onClose}>Cerrar</Button>
      </DialogActions>
    </>
  );
}
