import { Box, Paper, Stack, Typography } from '@mui/material';

export default function SectionCard({ title, subtitle, action, children, sx, contentSx }) {
  return (
    <Paper sx={{ borderRadius: 3, p: { xs: 2, md: 2.5 }, display: 'flex', flexDirection: 'column', ...sx }}>
      {(title || action) && (
        <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-start', justifyContent: 'space-between', mb: 2 }}>
          <Box>
            {title && <Typography variant="subtitle1" fontWeight={500}>{title}</Typography>}
            {subtitle && <Typography variant="body2" color="text.secondary">{subtitle}</Typography>}
          </Box>
          {action}
        </Stack>
      )}
      <Box sx={{ flex: 1, minWidth: 0, ...contentSx }}>{children}</Box>
    </Paper>
  );
}
