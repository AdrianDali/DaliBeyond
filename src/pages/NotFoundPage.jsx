import { Button, Stack, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';

import { BrandLine } from '../components/ui';

export default function NotFoundPage() {
  return (
    <Stack spacing={2.5} sx={{ alignItems: 'center', justifyContent: 'center', minHeight: '100dvh', px: 3, textAlign: 'center' }}>
      <BrandLine />
      <Typography variant="h3" component="h1">Página no encontrada</Typography>
      <Typography color="text.secondary">La dirección no existe o cambió.</Typography>
      <Button variant="ghost" component={RouterLink} to="/">Ir al inicio</Button>
    </Stack>
  );
}
