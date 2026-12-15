import { useState } from 'react';
import { Alert, Box, Button, Stack, TextField, Typography } from '@mui/material';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';

import { BrandLine, Panel } from '../../../components/ui';
import { palette } from '../../../theme/tokens';
import { useStaffAuth } from '../StaffAuth';

export default function LoginPage() {
  const { user, checked, login } = useStaffAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get('next')?.startsWith('/staff') ? params.get('next') : '/staff';
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);

  if (checked && user) return <Navigate to={next} replace />;

  const submit = async (event) => {
    event.preventDefault();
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
    <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', px: 2,
      background: `radial-gradient(60% 50% at 50% 0%, ${palette.mintSoft}, transparent 70%), ${palette.bg}` }}>
      <Box sx={{ width: '100%', maxWidth: 420 }}>
        <BrandLine />
        <Typography variant="h4" component="h1" sx={{ mt: 2, mb: 1 }}>Panel de staff</Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          Entra con tu usuario de Django Admin. Necesitas permiso de staff.
        </Typography>
        <Panel component="form" onSubmit={submit} noValidate>
          <Stack spacing={2.25}>
            {error && (
              <Alert severity="error" variant="outlined">
                {error.code === 'CSRF_FAILED' ? 'La sesión expiró. Recarga la página e intenta de nuevo.' : error.message}
              </Alert>
            )}
            <TextField label="Usuario" value={form.username} autoFocus autoComplete="username"
              onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))} />
            <TextField label="Contraseña" type="password" value={form.password} autoComplete="current-password"
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} />
            <Button type="submit" variant="bone" size="large" disabled={sending || !form.username || !form.password}>
              {sending ? 'Entrando…' : 'Entrar'}
            </Button>
          </Stack>
        </Panel>
      </Box>
    </Box>
  );
}
