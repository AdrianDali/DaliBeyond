import { useEffect, useRef, useState } from 'react';
import {
  Alert, Avatar, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, InputAdornment,
  Stack, TextField, Tooltip, Typography, useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded';
import ChatOutlinedIcon from '@mui/icons-material/ChatOutlined';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import QrCode2RoundedIcon from '@mui/icons-material/QrCode2Rounded';
import { AnimatePresence, motion as m } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';
import toast from 'react-hot-toast';

import { staffApi } from '../../../api/staff';
import { variants } from '../../../theme/motion';
import { palette, radius, type } from '../../../theme/tokens';
import { formatDateTime } from '../../../utils/format';

/**
 * Acceso alternativo cuando el WhatsApp no llega (cotización §4.3, R07). El staff confirma, se
 * emite un enlace nuevo y el invitado escanea el QR desde su teléfono. Los enlaces anteriores
 * siguen vigentes hasta su vencimiento.
 */
export default function AccessLinkDialog({ participant, onClose }) {
  const theme = useTheme();
  // En el teléfono ocupa toda la pantalla: el QR se ve grande y se escanea desde otro dispositivo.
  const phone = useMediaQuery(theme.breakpoints.down('sm'));
  return (
    <Dialog open={Boolean(participant)} onClose={onClose} maxWidth="xs" fullWidth fullScreen={phone} aria-labelledby="access-link-title">
      <Stack direction="row" sx={{ alignItems: 'center', pr: 1.5 }}>
        <DialogTitle id="access-link-title" sx={{ pb: 1, flex: 1 }}>Acceso con código QR</DialogTitle>
        <IconButton onClick={onClose} aria-label="Cerrar"><CloseRoundedIcon /></IconButton>
      </Stack>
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

  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef(null);
  useEffect(() => () => window.clearTimeout(copiedTimer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(state.link.url);
      setCopied(true);
      window.clearTimeout(copiedTimer.current);
      copiedTimer.current = window.setTimeout(() => setCopied(false), 2000);
      toast.success('Enlace copiado');
    } catch {
      toast.error('No se pudo copiar; selecciónalo manualmente.');
    }
  };

  // Para mandarlo a mano por WhatsApp o correo.
  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(`Hola, ${participant.full_name}. Este es tu acceso personal a Beyond 2027 de Rennueva: ${state.link.url}\n\nDesde ahí puedes hacer tus diagnósticos y ver tus resultados. El enlace es solo para ti; por favor no lo compartas.`);
      toast.success('Mensaje copiado');
    } catch {
      toast.error('No se pudo copiar; copia el enlace manualmente.');
    }
  };

  if (state.step === 'ready') {
    const { link } = state;
    return (
      <>
        <DialogContent>
          <Stack spacing={2} sx={{ alignItems: 'center' }}>
            <Identity participant={participant} />
            <Typography variant="body2" sx={{ color: palette.textSecondary, textAlign: 'center' }}>
              Pide al invitado que escanee el código, o copia el mensaje para mandárselo.
            </Typography>
            <Box component={m.div} variants={variants.pop} initial="hidden" animate="show"
              sx={{ p: 2, backgroundColor: '#fff', borderRadius: `${radius.lg}px`, width: '100%', maxWidth: 296 }}
              role="img" aria-label={`Código QR del enlace personal de ${link.participant}`}>
              <QRCodeSVG value={link.url} size={264} level="M" style={{ width: '100%', height: 'auto', display: 'block' }} />
            </Box>
            <TextField value={link.url} size="small" label="Enlace personal" fullWidth
              slotProps={{
                htmlInput: { readOnly: true, onFocus: (e) => e.target.select() },
                input: { endAdornment: (
                  <InputAdornment position="end">
                    <Tooltip title={copied ? 'Copiado' : 'Copiar enlace'}>
                      <IconButton edge="end" size="small" onClick={copy} aria-label={copied ? 'Enlace copiado' : 'Copiar enlace'}
                        sx={{ color: copied ? palette.green : undefined }}>
                        <AnimatePresence mode="wait" initial={false}>
                          <m.span key={copied ? 'ok' : 'copy'} variants={variants.pop} initial="hidden" animate="show" exit="exit"
                            style={{ display: 'flex' }}>
                            {copied ? <CheckRoundedIcon fontSize="small" /> : <ContentCopyRoundedIcon fontSize="small" />}
                          </m.span>
                        </AnimatePresence>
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
        <DialogActions sx={{ px: 3, pb: 'calc(20px + env(safe-area-inset-bottom))' }}>
          <Button variant="ghost" onClick={copyMessage} startIcon={<ChatOutlinedIcon />} fullWidth>Copiar mensaje</Button>
          <Button variant="bone" onClick={onClose} fullWidth>Listo</Button>
        </DialogActions>
      </>
    );
  }

  const loading = state.step === 'loading';
  return (
    <>
      <DialogContent>
        <Stack spacing={2}>
          <Identity participant={participant} align="left" />
          <Typography variant="body2" sx={{ color: palette.textSecondary }}>
            Se generará un enlace personal nuevo para <Box component="b" sx={{ color: palette.text }}>{participant.full_name}</Box>
            {participant.company ? ` (${participant.company})` : ''}. Abre sus diagnósticos y resultados.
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

function Identity({ participant, align = 'center' }) {
  const initials = participant.full_name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', alignSelf: align === 'center' ? 'center' : 'stretch',
      p: 1.25, pr: 2, borderRadius: `${radius.md}px`, border: `1px solid ${palette.border}`, backgroundColor: palette.bgElevated }}>
      <Avatar sx={{ width: 36, height: 36, bgcolor: palette.surfaceSelected, color: palette.gold, fontSize: type.small, fontWeight: 600 }}>
        {initials}
      </Avatar>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>{participant.full_name}</Typography>
        <Typography variant="caption" component="div" sx={{ color: palette.textMuted }} noWrap>
          {[participant.company, participant.cube_code && `Cubo ${participant.cube_code}`].filter(Boolean).join(' · ') || 'Invitado'}
        </Typography>
      </Box>
    </Stack>
  );
}
