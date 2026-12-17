import { Box, ButtonBase, Stack } from '@mui/material';

import { Overline } from '../../../components/ui';
import { palette } from '../../../theme/tokens';
import { pad2 } from '../../../utils/format';
import { shortTitle } from '../pulse';

/** Tarjeta grande de los mockups: encabezado con su propia franja y contenido debajo. */
export function PulseFrame({ header, children, sx }) {
  return (
    <Box sx={{ borderRadius: '30px', border: `1px solid ${palette.borderStrong}`, backgroundColor: palette.bgElevated,
      overflow: 'hidden', ...sx }}>
      {header && (
        <Box sx={{ px: { xs: 3, sm: 3.5 }, pt: 3, pb: 2.5, borderBottom: `1px solid ${palette.border}`,
          backgroundColor: palette.surface }}>
          {header}
        </Box>
      )}
      <Box sx={{ px: { xs: 3, sm: 3.5 }, py: 3 }}>{children}</Box>
    </Box>
  );
}

/** Franja superior del cuestionario: "B27 · ENVIRONMENTAL COMPLIANCE PULSE" y barra de avance. */
export function QuestionnaireHeader({ title, progress }) {
  return (
    <>
      <Overline color={palette.gold} sx={{ letterSpacing: '0.22em' }}>B27 · {title}</Overline>
      <Box sx={{ mt: 2, height: 6, borderRadius: 6, backgroundColor: palette.track, overflow: 'hidden' }}
        role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100}>
        <Box sx={{ height: '100%', width: `${progress}%`, backgroundColor: palette.gold, borderRadius: 6,
          transition: 'width 400ms ease' }} />
      </Box>
    </>
  );
}

/** Selector "01 · Environmental Compliance" / "02 · Corporate Readiness". */
export function QuestionnaireTabs({ questionnaires, selected, onSelect }) {
  return (
    <Stack spacing={1.5} role="tablist" aria-label="Diagnósticos B27 Pulse">
      {questionnaires.map((q) => {
        const active = q.slug === selected;
        return (
          <ButtonBase
            key={q.slug}
            role="tab"
            aria-selected={active}
            onClick={() => onSelect(q.slug)}
            sx={{
              width: '100%', minHeight: 58, borderRadius: '16px', px: 2, fontSize: { xs: '1.05rem', sm: '1.15rem' },
              color: active ? palette.text : palette.textSecondary,
              backgroundColor: active ? palette.surfaceSelected : palette.surface,
              border: `1.5px solid ${active ? palette.gold : palette.border}`,
              transition: 'all 160ms ease',
              '&:hover': { borderColor: active ? palette.gold : palette.borderStrong },
              '&.Mui-focusVisible': { outline: `2px solid ${palette.gold}`, outlineOffset: 2 },
            }}
          >
            {pad2(q.order)} · {shortTitle(q.title)}
          </ButtonBase>
        );
      })}
    </Stack>
  );
}
