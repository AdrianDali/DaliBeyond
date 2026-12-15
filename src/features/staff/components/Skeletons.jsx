import { Box, Paper, Skeleton, Stack } from '@mui/material';

/** Esqueletos con la forma del contenido final: la página no "salta" cuando llegan los datos. */
export function TableSkeleton({ rows = 8, columns = 5 }) {
  return (
    <Box sx={{ p: 2 }} aria-busy="true" aria-label="Cargando">
      {Array.from({ length: rows }).map((_, r) => (
        <Stack key={r} direction="row" spacing={2} sx={{ py: 1.25, alignItems: 'center' }}>
          {Array.from({ length: columns }).map((__, c) => (
            <Skeleton key={c} height={18} sx={{ flex: c === 0 ? 2 : 1 }} />
          ))}
        </Stack>
      ))}
    </Box>
  );
}

export function CardGridSkeleton({ count = 6, height = 116, min = 180 }) {
  return (
    <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: `repeat(auto-fill, minmax(${min}px, 1fr))` }}
      aria-busy="true" aria-label="Cargando">
      {Array.from({ length: count }).map((_, i) => (
        <Paper key={i} sx={{ p: 2, height }}>
          <Skeleton width="45%" />
          <Skeleton width="35%" height={38} />
          <Skeleton width="60%" />
        </Paper>
      ))}
    </Box>
  );
}

export function PageSkeleton() {
  return (
    <Stack spacing={3} aria-busy="true" aria-label="Cargando">
      <Box>
        <Skeleton width={220} height={34} />
        <Skeleton width={360} />
      </Box>
      <CardGridSkeleton />
      <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' } }}>
        <Paper sx={{ height: 320 }} />
        <Paper sx={{ height: 320 }} />
      </Box>
    </Stack>
  );
}
