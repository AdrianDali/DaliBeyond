import { useState } from 'react';
import { Box, Button, Drawer, Stack, Typography } from '@mui/material';
import TuneRoundedIcon from '@mui/icons-material/TuneRounded';

import { palette, radius, status } from '../../../theme/tokens';

/**
 * Filtros en móvil: un botón con el número de filtros activos abre una hoja inferior
 * (bottom sheet) con los controles a ancho completo y objetivos táctiles de 44 px.
 * Los cambios se aplican al momento; "Ver resultados" solo cierra la hoja.
 */
export default function FilterSheet({ count = 0, results, onClear, children }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="ghost" onClick={() => setOpen(true)} startIcon={<TuneRoundedIcon />} aria-haspopup="dialog"
        sx={{ minHeight: 44, flexShrink: 0, ...(count && { borderColor: status.success.border, color: palette.text }) }}>
        Filtros{count ? ` · ${count}` : ''}
      </Button>
      <Drawer anchor="bottom" open={open} onClose={() => setOpen(false)}
        slotProps={{ paper: { 'aria-label': 'Filtros', sx: {
          borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, maxHeight: '88vh',
          borderTop: `1px solid ${palette.borderStrong}`, backgroundColor: palette.surface,
        } } }}>
        <Box aria-hidden sx={{ width: 36, height: 4, borderRadius: 2, backgroundColor: palette.borderStrong, mx: 'auto', mt: 1.25 }} />
        <Stack direction="row" sx={{ alignItems: 'center', px: 2.5, pt: 1.5, pb: 1 }}>
          <Typography component="h2" sx={{ fontWeight: 600, flex: 1 }}>Filtros</Typography>
          {count > 0 && <Button size="small" onClick={onClear} sx={{ color: palette.textSecondary }}>Limpiar</Button>}
        </Stack>
        <Stack spacing={2} sx={{ px: 2.5, py: 1, overflowY: 'auto', '& .MuiSelect-root, & .MuiInputBase-root': { width: '100%', minHeight: 44 } }}>
          {children}
        </Stack>
        <Box sx={{ p: 2.5, pb: 'calc(20px + env(safe-area-inset-bottom))' }}>
          <Button variant="bone" fullWidth size="large" onClick={() => setOpen(false)} sx={{ textTransform: 'none' }}>
            {results === undefined ? 'Listo' : `Ver ${results} ${results === 1 ? 'resultado' : 'resultados'}`}
          </Button>
        </Box>
      </Drawer>
    </>
  );
}
