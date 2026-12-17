import { bandColors, palette } from '../../theme/tokens';

/** "Environmental Compliance Pulse" → "Environmental Compliance" (pestañas de los mockups). */
export const shortTitle = (title = '') => title.replace(/\s*Pulse$/i, '');

export const bandColor = (color) => bandColors[color] || palette.yellow;

/** Color del puntaje cuando todavía no hay banda (p. ej. en el listado). Umbrales provisionales (R06). */
export function scoreColor(score) {
  if (score === null || score === undefined) return palette.textSecondary;
  if (score >= 75) return palette.green;
  if (score >= 60) return palette.yellow;
  if (score >= 50) return palette.orange;
  return palette.red;
}

export const STATUS_LABEL = {
  NOT_STARTED: 'Sin iniciar',
  IN_PROGRESS: 'En curso',
  COMPLETED: 'Completado',
};

/**
 * Pasos del cuestionario, como en los mockups: portada, preguntas y resultado.
 * - Environmental (sin dimensiones): una pregunta por paso → 1 + 5 + 1 = 7 pasos.
 * - Corporate (por dimensiones): una dimensión por paso → 1 + 6 + 1 = 8 pasos.
 */
export function buildSteps(questionnaire) {
  if (!questionnaire) return [];
  const steps = [{ type: 'cover' }];
  if (questionnaire.dimensions.length) {
    for (const dimension of questionnaire.dimensions) {
      const questions = questionnaire.questions.filter((q) => q.dimension === dimension.order);
      if (questions.length) steps.push({ type: 'dimension', dimension, questions });
    }
  } else {
    questionnaire.questions.forEach((question, index) => {
      steps.push({ type: 'question', question, index, total: questionnaire.questions.length });
    });
  }
  steps.push({ type: 'result' });
  return steps;
}

/** Preguntas de un paso (para saber si ya se puede avanzar). */
export function stepQuestions(step) {
  if (step?.type === 'question') return [step.question];
  if (step?.type === 'dimension') return step.questions;
  return [];
}

/** Primer paso con preguntas sin responder; si no hay, el del resultado. */
export function firstPendingStep(steps, answers) {
  const index = steps.findIndex((step) => stepQuestions(step).some((q) => !answers[String(q.order)]));
  return index === -1 ? steps.length - 1 : index;
}
