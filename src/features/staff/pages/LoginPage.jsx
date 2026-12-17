import { useState } from 'react';
import {
  Alert, Box, Button, CircularProgress, IconButton, InputAdornment, Paper, Stack, TextField, Typography,
} from '@mui/material';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';

import { palette, radius, type } from '../../../theme/tokens';
import { useStaffAuth } from '../StaffAuth';

const MESSAGES = {
  CSRF_FAILED: 'La sesión de seguridad expiró. Recarga la página e intenta de nuevo.',
  RATE_LIMITED: 'Demasiados intentos. Espera un minuto antes de volver a intentar.',
  NETWORK_ERROR: 'No hay conexión con el servidor. Revisa la red del módulo.',
};

export default function LoginPage() {
  const { user, checked, login } = useStaffAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get('next')?.startsWith('/staff') ? params.get('next') : '/staff';
  const [form, setForm] = useState({ username: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);

  if (checked && user) return <Navigate to={next} replace />;

  const submit = async (event) => {
    event.preventDefault();
    if (!form.username.trim() || !form.password) {
      setError({ message: 'Escribe tu usuario y contraseña.' });
      return;
    }
    setSending(true);
    setError(null);
    try {
      await login(form.username.trim(), form.password);
      navigate(next, { replace: true });
    } catch (err) {
      setError(err);
    } finally {
      setSending(false);
    }
  };

  return (
    <Box component="main" sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', px: 2, py: 6, backgroundColor: palette.bg,
      backgroundImage: `radial-gradient(48rem 24rem at 50% -8rem, ${palette.goldGlow}, transparent 70%)` }}>
      <Box sx={{ width: '100%', maxWidth: 400 }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: 4 }}>
          <Box aria-hidden sx={{ width: 36, height: 36, borderRadius: `${radius.md}px`, display: 'grid', placeItems: 'center',
            backgroundColor: palette.gold, color: palette.ink, fontWeight: 800, fontSize: '0.85rem', letterSpacing: '-0.04em' }}>
            B27
          </Box>
          <Box>
            <Typography sx={{ fontWeight: 600, lineHeight: 1.2 }}>Beyond 2027</Typography>
            <Typography variant="caption" sx={{ color: palette.textMuted }}>Rennueva · Operación del evento</Typography>
          </Box>
        </Stack>

        <Typography variant="h5" component="h1" sx={{ fontWeight: 600, fontSize: type.heading }}>Inicia sesión</Typography>
        <Typography variant="body2" sx={{ color: palette.textSecondary, mt: 0.5, mb: 3 }}>
          Usa tu usuario de Django Admin. Necesitas permiso de staff.
        </Typography>

        <Paper component="form" onSubmit={submit} noValidate sx={{ p: 3 }}>
          <Stack spacing={2}>
            {error && (
              <Alert severity="error" variant="outlined" role="alert">
                {MESSAGES[error.code] || error.message}
              </Alert>
            )}
            <TextField label="Usuario" value={form.username} autoFocus autoComplete="username" name="username"
              onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))} />
            <TextField label="Contraseña" type={showPassword ? 'text' : 'password'} value={form.password} name="password"
              autoComplete="current-password" onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              slotProps={{ input: { endAdornment: (
                <InputAdornment position="end">
                  <IconButton edge="end" size="small" onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
                    {showPassword ? <VisibilityOffOutlinedIcon fontSize="small" /> : <VisibilityOutlinedIcon fontSize="small" />}
                  </IconButton>
                </InputAdornment>
              ) } }} />
            <Button type="submit" variant="bone" disabled={sending} sx={{ minHeight: 44 }}
              startIcon={sending ? <CircularProgress size={16} sx={{ color: 'inherit' }} /> : null}>
              {sending ? 'Entrando…' : 'Entrar'}
            </Button>
          </Stack>
        </Paper>
      </Box>
    </Box>
  );
}
