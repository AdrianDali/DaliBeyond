import { useCallback } from 'react';
import { Button, Stack, Typography } from '@mui/material';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import { Link as RouterLink, useParams } from 'react-router-dom';

import { guestApi } from '../../../api/guest';
import { BrandLine, ErrorState, LoadingState, Panel } from '../../../components/ui';
import { useAsync } from '../../../hooks/useAsync';
import NotFoundPage from '../../../pages/NotFoundPage';
import { palette } from '../../../theme/tokens';
import { formatDate } from '../../../utils/format';
import { getGuestToken } from '../../../utils/storage';
import CubeRegistration from '../components/CubeRegistration';
import GuestLayout from '../GuestLayout';

/**
 * Enlace grabado en el cubo (/JgrK7M2QXA). Es público: da la bienvenida y, antes del
 * evento, permite registrarse una sola vez.
 * Los diagnósticos se abren con el enlace privado de cada invitado (/welcome/:token).
 */
export default function CubePage() {
  const { code } = useParams();
  // Cualquier otra ruta de un solo segmento también llega aquí: no se consulta a la API.
  return /^[A-Za-z0-9]{8,16}$/.test(code) ? <CubeWelcome key={code} code={code} /> : <NotFoundPage />;
}

function CubeWelcome({ code }) {
  const load = useCallback(() => guestApi.cube(code), [code]);
  const { data, error, reload, setData } = useAsync(load, [code]);

  if (error?.code === 'NOT_FOUND') return <NotFoundPage />;
  if (error) return <ErrorState error={error} onRetry={reload} minHeight="100dvh" />;
  if (!data) return <LoadingState label="Leyendo tu cubo…" minHeight="100dvh" />;
  return (
    <GuestLayout>
      <meta name="robots" content="noindex" />
      <Stack spacing={3} sx={{ pt: 6 }}>
        <BrandLine />
        <Typography variant="h3" component="h1" sx={{ lineHeight: 1.15, overflowWrap: 'anywhere' }}>
          Te damos la bienvenida, <span style={{ color: palette.gold }}>{data.first_name}</span>
        </Typography>
        {/* Con el registro abierto, estos datos ya van en el formulario. */}
        {data.registration !== 'OPEN' && (
          <Panel>
            <Typography sx={{ fontWeight: 500 }}>{data.full_name}</Typography>
            {data.company && <Typography color="text.secondary">{data.company}</Typography>}
          </Panel>
        )}
        {data.event && data.registration !== 'CLOSED' && (
          <Typography color="text.secondary">
            {data.event.name} · {formatDate(data.event.starts_at)}{data.event.venue && ` · ${data.event.venue}`}
          </Typography>
        )}
        {data.registration === 'OPEN' ? <CubeRegistration code={code} cube={data} onDone={setData} /> : (
          <>
            {data.registration === 'DONE' && (
              <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                <CheckCircleRoundedIcon sx={{ color: palette.green }} />
                <Typography sx={{ fontWeight: 500 }}>Tu asistencia está confirmada</Typography>
              </Stack>
            )}
            <Typography color="text.secondary">
              Este cubo es tu llave en Beyond 2027. Llévalo contigo al evento y acércalo a los monolitos para vivir
              cada experiencia.
            </Typography>
            {getGuestToken() && (
              <Button variant="bone" size="large" component={RouterLink} to="/b27">Ir a mi experiencia</Button>
            )}
          </>
        )}
      </Stack>
    </GuestLayout>
  );
}
