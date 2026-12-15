import { ButtonBase } from '@mui/material';

import { palette } from '../../../theme/tokens';

/** Opción de respuesta: tarjeta con borde; la elegida se marca en verde (mockups). */
export default function OptionButton({ label, selected, onClick, compact = false, disabled = false }) {
  return (
    <ButtonBase
      onClick={onClick}
      disabled={disabled}
      role="radio"
      aria-checked={selected}
      sx={{
        width: '100%', justifyContent: 'flex-start', textAlign: 'left',
        minHeight: compact ? 48 : 64, px: compact ? 2 : 2.5, py: compact ? 1 : 1.5,
        borderRadius: compact ? '12px' : '16px',
        fontSize: compact ? '0.98rem' : { xs: '1.1rem', sm: '1.2rem' },
        color: palette.text,
        backgroundColor: selected ? palette.surfaceSelected : palette.surface,
        border: `1.5px solid ${selected ? palette.mint : palette.border}`,
        transition: 'border-color 140ms ease, background-color 140ms ease, transform 80ms ease',
        '&:hover': { borderColor: selected ? palette.mint : palette.borderStrong },
        '&:active': { transform: 'scale(0.99)' },
        '&.Mui-focusVisible': { outline: `2px solid ${palette.mint}`, outlineOffset: 2 },
      }}
    >
      {label}
    </ButtonBase>
  );
}
