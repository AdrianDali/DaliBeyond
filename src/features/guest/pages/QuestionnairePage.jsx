import { useEffect, useMemo, useState } from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';

import { guestApi } from '../../../api/guest';
import { ErrorState, LoadingState, Overline } from '../../../components/ui';
import { useAsync } from '../../../hooks/useAsync';
import { palette } from '../../../theme/tokens';
import { pad2 } from '../../../utils/format';
import GuestLayout from '../GuestLayout';
import { useGuest } from '../GuestContext';
import OptionButton from '../components/OptionButton';
import { PulseFrame, QuestionnaireHeader, QuestionnaireTabs } from '../components/PulseFrame';
import { bandColor, buildSteps, firstPendingStep, stepQuestions } from '../pulse';

export default function QuestionnairePage() {
  const { slug } = useParams();
  const { me } = useGuest();
  const navigate = useNavigate();
  const { data, error, loading, reload } = useAsync(() => guestApi.questionnaire(slug), [slug]);

  if (error) {
    return <GuestLayout back="/b27/pulse"><ErrorState error={error} onRetry={reload} /></GuestLayout>;
  }
  // Al cambiar de pestaña, `data` todavía es el cuestionario anterior mientras carga el nuevo.
  if (loading || !data || data.slug !== slug) {
    return <GuestLayout back="/b27/pulse"><LoadingState label="Cargando preguntas…" /></GuestLayout>;
  }
  if (data.progress.status === 'COMPLETED') return <Navigate to={`/b27/pulse/${slug}/resultado`} replace />;

  return (
    <GuestLayout back="/b27/pulse">
      <Stack spacing={2.5}>
        <QuestionnaireTabs questionnaires={me.questionnaires} selected={slug}
          onSelect={(next) => next !== slug && navigate(`/b27/pulse/${next}`)} />
        <Stepper key={slug} questionnaire={data} />
      </Stack>
    </GuestLayout>
  );
}

function Stepper({ questionnaire }) {
  const { slug } = questionnaire;
  const { refresh } = useGuest();
  const navigate = useNavigate();
  const steps = useMemo(() => buildSteps(questionnaire), [questionnaire]);
  const [answers, setAnswers] = useState(() => ({ ...questionnaire.progress.answers }));
  const [index, setIndex] = useState(() => {
    if (questionnaire.progress.status === 'NOT_STARTED') return 0;
    return Math.min(firstPendingStep(steps, questionnaire.progress.answers), steps.length - 2);
  });
  const [result, setResult] = useState(null);
  const [completing, setCompleting] = useState(false);

  const step = steps[index];
  const answeredCount = Object.keys(answers).length;
  const progress = step.type === 'result' ? 100 : (answeredCount / questionnaire.questions.length) * 100;
  const pending = stepQuestions(step).some((q) => !answers[String(q.order)]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [index]);

  const choose = async (question, option) => {
    const key = String(question.order);
    const previous = answers[key];
    if (previous === option) return;
    setAnswers((a) => ({ ...a, [key]: option }));
    try {
      await guestApi.answer(slug, question.order, option);
    } catch (err) {
      setAnswers((a) => {
        const next = { ...a };
        if (previous) next[key] = previous;
        else delete next[key];
        return next;
      });
      if (err.code === 'ASSESSMENT_COMPLETED') {
        navigate(`/b27/pulse/${slug}/resultado`, { replace: true });
        return;
      }
      toast.error(err.message || 'No pudimos guardar tu respuesta. Intenta de nuevo.');
    }
  };

  const complete = async () => {
    setCompleting(true);
    try {
      const data = await guestApi.complete(slug);
      setResult(data);
      setIndex(steps.length - 1);
      refresh();
    } catch (err) {
      if (err.code === 'MISSING_ANSWERS') {
        const missing = new Set((err.details?.missing || []).map(String));
        const target = steps.findIndex((s) => stepQuestions(s).some((q) => missing.has(String(q.order))));
        if (target >= 0) setIndex(target);
        toast.error('Te faltan algunas respuestas.');
      } else {
        toast.error(err.message);
      }
    } finally {
      setCompleting(false);
    }
  };

  const next = () => {
    if (index === steps.length - 1) {
      navigate(`/b27/pulse/${slug}/resultado`);
    } else if (steps[index + 1].type === 'result') {
      complete();
    } else {
      setIndex(index + 1);
    }
  };
  const prev = () => (index === 0 ? navigate('/b27/pulse') : setIndex(index - 1));

  return (
    <PulseFrame header={<QuestionnaireHeader title={questionnaire.title} progress={progress} />}>
      <Box sx={{ minHeight: 420, display: 'flex', flexDirection: 'column' }}>
        <Box sx={{ flex: 1 }}>
          {step.type === 'cover' && <Cover questionnaire={questionnaire} onStart={() => setIndex(1)} />}
          {step.type === 'question' && (
            <QuestionStep step={step} value={answers[String(step.question.order)]} onChoose={choose} />
          )}
          {step.type === 'dimension' && (
            <DimensionStep step={step} total={questionnaire.dimensions.length} answers={answers} onChoose={choose} />
          )}
          {step.type === 'result' && result && <ResultStep result={result} />}
        </Box>

        <Stack direction="row" spacing={{ xs: 1.5, sm: 2 }} sx={{ mt: 4 }}>
          <Button variant="ghost" size="large" fullWidth onClick={prev} disabled={completing}
            sx={{ textTransform: 'none', fontWeight: 400, fontSize: { xs: '1.05rem', sm: '1.15rem' }, whiteSpace: 'nowrap', px: { xs: 1.5, sm: 3 } }}>
            ← Anterior
          </Button>
          <Button variant="bone" size="large" fullWidth onClick={next}
            disabled={pending || completing || (step.type === 'result' && !result)}
            sx={{ textTransform: 'none', fontSize: { xs: '1.05rem', sm: '1.15rem' }, whiteSpace: 'nowrap', px: { xs: 1.5, sm: 3 } }}>
            {completing ? 'Calculando…' : 'Siguiente →'}
          </Button>
        </Stack>
        <Typography variant="body2" sx={{ textAlign: 'center', mt: 2.5, color: palette.textMuted }}>
          {index + 1} / {steps.length}
        </Typography>
      </Box>
    </PulseFrame>
  );
}

function Cover({ questionnaire, onStart }) {
  return (
    <Box sx={{ pt: { xs: 4, sm: 6 } }}>
      <Overline>Beyond 2027</Overline>
      <Typography variant="h3" component="h1"
        sx={{ textTransform: 'uppercase', fontSize: { xs: '2.35rem', sm: '2.8rem' }, lineHeight: 1.15, mt: 1.5 }}>
        {questionnaire.title}
      </Typography>
      <Typography color="text.secondary" sx={{ mt: 2, fontSize: '1.1rem' }}>{questionnaire.intro}</Typography>
      <Button variant="bone" size="large" fullWidth onClick={onStart} sx={{ mt: 4, fontSize: '1.15rem' }}>
        Comenzar
      </Button>
    </Box>
  );
}

function QuestionStep({ step, value, onChoose }) {
  const { question, index, total } = step;
  return (
    <Box>
      <Overline sx={{ letterSpacing: '0.18em' }}>Pregunta {pad2(index + 1)} de {pad2(total)}</Overline>
      <Typography variant="h4" component="h2"
        sx={{ fontSize: { xs: '1.85rem', sm: '2.1rem' }, lineHeight: 1.25, mt: 1.5, mb: 3 }}>
        {question.text}
      </Typography>
      <Stack spacing={1.5} role="radiogroup" aria-label={question.text}>
        {question.options.map((option) => (
          <OptionButton key={option.order} label={option.label} selected={value === option.order}
            onClick={() => onChoose(question, option.order)} />
        ))}
      </Stack>
    </Box>
  );
}

function DimensionStep({ step, total, answers, onChoose }) {
  const { dimension, questions } = step;
  const answered = questions.filter((q) => answers[String(q.order)]).length;
  return (
    <Box>
      <Overline sx={{ letterSpacing: '0.18em' }}>Dimensión {pad2(dimension.order)} de {pad2(total)}</Overline>
      <Typography variant="h4" component="h2" sx={{ fontSize: { xs: '1.9rem', sm: '2.1rem' }, mt: 1.5 }}>
        {dimension.name}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1, mb: 3 }}>
        {answered} de {questions.length} indicadores respondidos
      </Typography>
      <Stack spacing={3.5}>
        {questions.map((question) => (
          <Box key={question.order}>
            <Typography sx={{ fontSize: '1.08rem', fontWeight: 500, mb: 1.5, lineHeight: 1.4 }}>
              <Box component="span" sx={{ color: palette.textMuted, mr: 1 }}>{pad2(question.order)}</Box>
              {question.text}
            </Typography>
            <Stack spacing={1} role="radiogroup" aria-label={question.text}>
              {question.options.map((option) => (
                <OptionButton key={option.order} compact label={option.label}
                  selected={answers[String(question.order)] === option.order}
                  onClick={() => onChoose(question, option.order)} />
              ))}
            </Stack>
          </Box>
        ))}
      </Stack>
    </Box>
  );
}

function ResultStep({ result }) {
  const color = bandColor(result.band.color);
  return (
    <Box sx={{ textAlign: 'center', pt: { xs: 3, sm: 5 } }}>
      <Overline>Resultado</Overline>
      <Typography sx={{ fontSize: { xs: '6rem', sm: '7rem' }, fontWeight: 700, lineHeight: 1, color, mt: 3 }}>
        {result.score}
      </Typography>
      <Typography variant="h4" component="p" sx={{ textTransform: 'uppercase', mt: 3 }}>{result.band.label}</Typography>
      <Typography color="text.secondary" sx={{ mt: 2, fontSize: '1.1rem' }}>{result.band.description}</Typography>
    </Box>
  );
}
