import { MenuItem, Select, Typography } from '@mui/material';

import { palette, type } from '../../../theme/tokens';

/**
 * Filtro compacto para barras de herramientas: "Cubo: Todos ▾". Resalta cuando no está en su
 * valor por defecto, para que se note qué filtros están activos.
 */
export default function FilterSelect({ label, value, options, onChange, defaultValue = '' }) {
  const active = value !== defaultValue;
  return (
    <Select size="small" value={value} onChange={(e) => onChange(e.target.value)} displayEmpty
      inputProps={{ 'aria-label': label }}
      renderValue={(selected) => (
        <Typography component="span" sx={{ fontSize: type.small }}>
          <Typography component="span" sx={{ fontSize: 'inherit', color: palette.textMuted }}>{label}: </Typography>
          {options.find((o) => o.value === selected)?.label}
        </Typography>
      )}
      sx={{
        minWidth: 0, height: 34, fontSize: type.small,
        backgroundColor: active ? palette.surfaceSelected : palette.bgElevated,
        '& .MuiOutlinedInput-notchedOutline': { borderColor: active ? 'rgba(232,197,131,0.4)' : palette.border },
        '& .MuiSelect-select': { py: 0.5, pl: 1.25 },
      }}>
      {options.map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
    </Select>
  );
}
