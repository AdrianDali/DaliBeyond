import { useState } from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import { Link as RouterLink, Navigate, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';

import { guestApi } from '../../../api/guest';
import { ErrorState, LoadingState, Overline, Panel, StatusDot } from '../../../components/ui';
import { useAsync } from '../../../hooks/useAsync';
import { palette } from '../../../theme/tokens';
import GuestLayout from '../GuestLayout';
import { useGuest } from '../GuestContext';
import { PulseFrame } from '../components/PulseFrame';
import {
  DimensionPriorities, ExecutiveReading, MaturityMap, NextLevel, NumberedPriorities, SegmentedGauge, Signals, Strengths,
} from '../components/ResultSections';
import { bandColor, shortTitle } from '../pulse';

/** Resultado detallado (mockups "Resultados"). Se pinta solo con el resultado congelado del backend. */
export default function ResultPage() {
  const { slug } = useParams();
  const { me } = useGuest();
  const navigate = useNavigate();
  const { data: result, error, loading, reload } = useAsync(() => guestApi.result(slug), [slug]);
  const [sending, setSending] = useState(false);

  if (error?.code === 'RESULT_NOT_AVAILABLE') return <Navigate to={`/b27/pulse/${slug}`} replace />;
  if (error) return <GuestLayout back="/b27"><ErrorState error={error} onRetry={reload} /></GuestLayout>;
  if (loading || !result) return <GuestLayout back="/b27"><LoadingState label="Cargando tu resultado…" /></GuestLayout>;

  const color = bandColor(result.band.color);
  const byDimension = result.dimensions.length > 0;
  const nextPending = me.questionnaires.find((q) => q.slug !== slug && q.status !== 'COMPLETED');

  const save = async () => {
    setSending(true);
    try {
      const { delivery } = await guestApi.sendResult(slug);
      if (delivery === 'whatsapp') toast.success('Te enviamos el enlace a tu resultado por WhatsApp.');
      else toast('No tenemos tu WhatsApp autorizado. Guarda esta página en tus favoritos.', { icon: 'ℹ️' });
    } catch (err) {
      toast.error(err.code === 'RATE_LIMITED' ? 'Espera unos segundos e intenta de nuevo.' : err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <GuestLayout back="/b27">
      <PulseFrame
        header={(
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
            <Overline color={palette.mint} sx={{ letterSpacing: '0.32em' }}>Beyond / B27</Overline>
            {result.cube_code && (
              <Typography variant="caption" sx={{ color: palette.textSecondary, letterSpacing: '0.04em' }}>
                CUBE ID · {result.cube_code}
              </Typography>
            )}
          </Stack>
        )}
      >
        <Box sx={{ textAlign: 'center', pt: 1 }}>
          <Overline>{result.questionnaire.title}</Overline>
          <Typography component="p" sx={{ fontSize: { xs: '6.2rem', sm: '7rem' }, fontWeight: 700, lineHeight: 1.05,
            color, mt: 1.5 }}>
            {result.score}
          </Typography>
          <Typography variant="body2" sx={{ color: palette.textSecondary, letterSpacing: '0.04em', mt: 1 }}>
            {byDimension ? 'ÍNDICE DE MADUREZ / 100' : 'ÍNDICE PRELIMINAR / 100'}
          </Typography>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', justifyContent: 'center', mt: 2 }}>
            <StatusDot color={color} size={13} />
            <Typography sx={{ fontSize: '1.65rem', fontWeight: 700, letterSpacing: '0.06em' }}>
              {result.band.label}
            </Typography>
          </Stack>
          {!byDimension && <SegmentedGauge score={result.score} />}
          <Typography sx={{ mt: byDimension ? 2.5 : 0, color: palette.text, opacity: 0.82, fontSize: '1.1rem',
            lineHeight: 1.6 }}>
            {result.band.description}
          </Typography>
        </Box>

        <Stack spacing={2.5} sx={{ mt: 4 }}>
          {byDimension && <MaturityMap dimensions={result.dimensions} />}
          {result.strengths.length > 0 && <Strengths strengths={result.strengths} />}
          {!byDimension && result.signals.length > 0 && <Signals signals={result.signals} />}
          {result.priorities.length > 0 && (byDimension
            ? <DimensionPriorities priorities={result.priorities} />
            : <NumberedPriorities priorities={result.priorities} />)}
          {result.band.executive_reading && <ExecutiveReading text={result.band.executive_reading} />}
          {!byDimension && result.band.next_level_text && <NextLevel text={result.band.next_level_text} />}

          <Button variant="bone" size="large" fullWidth component={RouterLink}
            to={`/b27/contacto?diagnostico=${slug}`} sx={{ py: 2, lineHeight: 1.3 }}>
            {result.cta_label}
          </Button>
          <Button variant="ghost" size="large" fullWidth onClick={save} disabled={sending}
            sx={{ textTransform: 'uppercase', color: palette.textSecondary }}>
            {sending ? 'Enviando…' : 'Guardar resultado'}
          </Button>
          <Button variant="ghost" size="large" fullWidth onClick={() => navigate('/b27')}
            sx={{ textTransform: 'uppercase' }}>
            ✓ Listo
          </Button>

          <Typography variant="caption" sx={{ display: 'block', textAlign: 'center', color: palette.textMuted, px: 1 }}>
            {result.disclaimer}
          </Typography>
        </Stack>
      </PulseFrame>

      {nextPending && (
        <Panel sx={{ mt: 2.5 }} title="Siguiente diagnóstico" titleColor={palette.mint}>
          <Typography fontWeight={500}>{shortTitle(nextPending.title)}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{nextPending.subtitle}</Typography>
          <Button variant="ghost" fullWidth component={RouterLink} to={`/b27/pulse/${nextPending.slug}`} sx={{ mt: 2 }}>
            {nextPending.status === 'IN_PROGRESS' ? 'Continuar' : 'Comenzar'}
          </Button>
        </Panel>
      )}
    </GuestLayout>
  );
}
