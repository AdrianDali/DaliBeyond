import { Box, Button, Stack, Typography } from '@mui/material';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import { Link as RouterLink } from 'react-router-dom';

import { BrandLine, Overline, Panel, Pill, ScoreBar, StatusDot } from '../../../components/ui';
import { palette } from '../../../theme/tokens';
import { formatDate, pad2 } from '../../../utils/format';
import GuestLayout from '../GuestLayout';
import { useGuest } from '../GuestContext';
import { scoreColor, shortTitle, STATUS_LABEL } from '../pulse';

export default function HomePage() {
  const { me } = useGuest();
  const { participant, event, questionnaires, feedback } = me;
  const completed = questionnaires.filter((q) => q.status === 'COMPLETED').length;

  return (
    <GuestLayout>
      <Stack spacing={2.5}>
        <Box sx={{ pt: 2 }}>
          <BrandLine />
          <Typography variant="h3" component="h1" sx={{ mt: 2, fontSize: { xs: '2.3rem' }, lineHeight: 1.1 }}>
            Hola, {participant.first_name}
          </Typography>
          {participant.company && (
            <Typography color="text.secondary" sx={{ mt: 0.5 }}>{participant.company}</Typography>
          )}
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', mt: 2 }} useFlexGap>
            {participant.cube_code && (
              <Pill color={palette.text}>
                <StatusDot color={palette.gold} size={7} sx={{ mr: 1 }} /> CUBE ID · {participant.cube_code}
              </Pill>
            )}
            <Pill>{event.name} · {formatDate(event.starts_at)}</Pill>
          </Stack>
        </Box>

        <Panel title="B27 Pulse" titleColor={palette.gold}>
          <Typography color="text.secondary" sx={{ mb: 2.5 }}>
            Una lectura rápida de preparación, control y cumplimiento empresarial.
          </Typography>
          <Stack divider={<Box sx={{ borderTop: `1px solid ${palette.border}` }} />} spacing={2}>
            {questionnaires.map((q) => (
              <Box key={q.slug} component={RouterLink} to={q.status === 'COMPLETED'
                ? `/b27/pulse/${q.slug}/resultado` : `/b27/pulse/${q.slug}`}
                sx={{ color: 'inherit', textDecoration: 'none', display: 'block' }}>
                <Stack direction="row" spacing={2} sx={{ alignItems: 'baseline', justifyContent: 'space-between' }}>
                  <Typography fontWeight={500}>{pad2(q.order)} · {shortTitle(q.title)}</Typography>
                  {q.status === 'COMPLETED' ? (
                    <Typography fontWeight={700} sx={{ color: scoreColor(q.score), fontSize: '1.25rem' }}>
                      {q.score}
                    </Typography>
                  ) : (
                    <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'nowrap', flexShrink: 0 }}>{STATUS_LABEL[q.status]}</Typography>
                  )}
                </Stack>
                <ScoreBar
                  value={q.status === 'COMPLETED' ? q.score : (q.answered / q.total) * 100}
                  color={q.status === 'COMPLETED' ? scoreColor(q.score) : palette.gold}
                  height={4} sx={{ mt: 1.25 }}
                />
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                  {q.status === 'COMPLETED' ? 'Ver mi resultado' : `${q.answered} de ${q.total} respondidas`}
                </Typography>
              </Box>
            ))}
          </Stack>
          <Button variant="bone" size="large" fullWidth component={RouterLink} to="/b27/pulse" sx={{ mt: 3 }}>
            {completed === questionnaires.length ? 'Ver mis diagnósticos' : completed ? 'Continuar B27 Pulse' : 'Comenzar B27 Pulse'}
          </Button>
        </Panel>

        <Panel title="Muro de compromisos">
          <Typography variant="h6" component="p" sx={{ fontWeight: 400, lineHeight: 1.35 }}>
            {feedback.prompt}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Tu respuesta aparecerá en la pantalla del evento cuando el equipo la apruebe.
            {feedback.submitted > 0 && ` Llevas ${feedback.submitted} de ${feedback.limit}.`}
          </Typography>
          <Button variant="ghost" fullWidth component={RouterLink} to="/b27/participa" sx={{ mt: 2.5 }}
            endIcon={<ArrowForwardRoundedIcon />}>
            Compartir mi compromiso
          </Button>
        </Panel>

        <Panel title="Habla con Rennueva">
          <Typography color="text.secondary">
            ¿Quieres revisar tu cumplimiento, tu gestión de residuos o tu estrategia ESG? Déjanos tus datos y te
            contactamos.
          </Typography>
          <Button variant="ghost" fullWidth component={RouterLink} to="/b27/contacto" sx={{ mt: 2.5 }}
            endIcon={<ArrowForwardRoundedIcon />}>
            Solicitar información
          </Button>
        </Panel>

        <Overline sx={{ textAlign: 'center', pt: 1 }}>{event.venue}</Overline>
      </Stack>
    </GuestLayout>
  );
}
