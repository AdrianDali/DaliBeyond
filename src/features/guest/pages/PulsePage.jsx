import { useState } from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';

import { BrandLine, Overline, ScoreBar } from '../../../components/ui';
import { palette } from '../../../theme/tokens';
import GuestLayout from '../GuestLayout';
import { useGuest } from '../GuestContext';
import { PulseFrame, QuestionnaireTabs } from '../components/PulseFrame';
import { scoreColor } from '../pulse';

/** Portada de B27 Pulse: elegir diagnóstico y ver el avance de cada uno (mockup "B27 PULSE"). */
export default function PulsePage() {
  const { me } = useGuest();
  const navigate = useNavigate();
  const firstPending = me.questionnaires.find((q) => q.status !== 'COMPLETED') || me.questionnaires[0];
  const [selected, setSelected] = useState(firstPending?.slug);
  const q = me.questionnaires.find((item) => item.slug === selected) || firstPending;

  if (!q) {
    return (
      <GuestLayout back="/b27">
        <Typography color="text.secondary">Por ahora no hay diagnósticos activos.</Typography>
      </GuestLayout>
    );
  }

  const done = q.status === 'COMPLETED';
  const started = q.status === 'IN_PROGRESS';
  const go = () => navigate(done ? `/b27/pulse/${q.slug}/resultado` : `/b27/pulse/${q.slug}`);

  return (
    <GuestLayout back="/b27">
      <PulseFrame
        header={(
          <>
            <BrandLine />
            <Typography variant="h3" component="h1" sx={{ mt: 2, fontSize: '2.6rem' }}>B27 PULSE</Typography>
            <Typography color="text.secondary" sx={{ mt: 1, fontSize: '1.05rem' }}>
              Una lectura rápida de preparación, control y cumplimiento empresarial.
            </Typography>
          </>
        )}
      >
        <QuestionnaireTabs questionnaires={me.questionnaires} selected={q.slug} onSelect={setSelected} />

        <Typography color="text.secondary" sx={{ mt: 3, fontSize: '1.05rem' }}>{q.subtitle}</Typography>

        <Box sx={{ mt: 3, p: 3, borderRadius: '20px', border: `1px solid ${palette.border}`,
          backgroundColor: palette.surface, textAlign: 'center' }}>
          <Overline>{q.title}</Overline>
          {done ? (
            <Typography sx={{ fontSize: '4rem', fontWeight: 700, lineHeight: 1.1, my: 1, color: scoreColor(q.score) }}>
              {q.score}
            </Typography>
          ) : (
            <Stack direction="row" spacing={1.5} sx={{ justifyContent: 'center', my: 3 }} aria-hidden>
              <Box sx={{ width: 28, height: 6, backgroundColor: palette.yellow, borderRadius: 1 }} />
              <Box sx={{ width: 28, height: 6, backgroundColor: palette.yellow, borderRadius: 1 }} />
            </Stack>
          )}
          <Typography fontWeight={700} sx={{ textTransform: 'uppercase', fontSize: '1.1rem' }}>
            {done ? 'Diagnóstico listo' : started ? `Llevas ${q.answered} de ${q.total}` : `Responde las ${q.total} preguntas`}
          </Typography>
          <ScoreBar value={done ? 100 : (q.answered / q.total) * 100} color={palette.mint} height={6}
            sx={{ my: 2.5, mx: { xs: 0, sm: 2 } }} />
          <Typography variant="body2" color="text.secondary">
            {done
              ? 'Tu resultado preliminar ya está disponible.'
              : 'Tu resultado mostrará una señal preliminar de tu nivel de preparación.'}
          </Typography>
        </Box>

        <Button variant="bone" size="large" fullWidth onClick={go} sx={{ mt: 3 }}>
          {done ? 'Ver mi resultado' : started ? 'Continuar' : 'Comenzar'}
        </Button>
      </PulseFrame>
    </GuestLayout>
  );
}
