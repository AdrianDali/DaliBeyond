import { useState } from 'react';
import { Box, Button, Paper, Stack, Tab, Tabs, Typography } from '@mui/material';
import ForumRoundedIcon from '@mui/icons-material/ForumRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import toast from 'react-hot-toast';

import { staffApi } from '../../../api/staff';
import { ErrorState, LoadingState } from '../../../components/ui';
import { palette } from '../../../theme/tokens';
import { formatTime, timeAgo } from '../../../utils/format';
import StaffHeader from '../components/StaffHeader';
import StatusChip from '../components/StatusChip';
import { DISPLAY_MODE, FEEDBACK_STATUS } from '../labels';
import { useStaffBadges } from '../StaffBadges';
import { useStaffData } from '../useStaffData';

/** Moderación del muro (M04): solo los comentarios aprobados llegan a la pantalla colectiva. */
export default function ModerationPage() {
  const [status, setStatus] = useState('PENDING');
  const [busy, setBusy] = useState(null);
  const { refreshBadges } = useStaffBadges();
  const { data, error, loading, reload, setData } = useStaffData(
    () => staffApi.feedback({ status, page_size: 60 }), [status], { interval: status === 'PENDING' ? 8000 : 30000 },
  );

  const moderate = async (item, next) => {
    setBusy(item.id);
    try {
      await staffApi.moderate(item.id, next);
      setData((d) => ({
        ...d,
        results: d.results.filter((r) => r.id !== item.id),
        count: d.count - 1,
        counts: { ...d.counts, [item.status]: (d.counts[item.status] || 1) - 1, [next]: (d.counts[next] || 0) + 1 },
      }));
      toast.success(next === 'APPROVED' ? 'Aprobado: ya aparece en el muro' : 'Comentario rechazado');
      refreshBadges();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(null);
    }
  };

  const counts = data?.counts || {};
  return (
    <>
      <StaffHeader icon={<ForumRoundedIcon />} title="Moderación del muro"
        description="Revisa los compromisos antes de que aparezcan en la pantalla colectiva." live={status === 'PENDING'}>
        <Tabs value={status} onChange={(_, v) => setStatus(v)} sx={{ px: { xs: 1, md: 2 },
          borderTop: `1px solid ${palette.border}` }}>
          {Object.entries(FEEDBACK_STATUS).map(([key, meta]) => (
            <Tab key={key} value={key} label={`${meta.label} (${counts[key] || 0})`} sx={{ textTransform: 'none' }} />
          ))}
        </Tabs>
      </StaffHeader>

      {error && !data ? <ErrorState error={error} onRetry={reload} /> : !data || (loading && data.results === undefined)
        ? <LoadingState /> : data.results.length === 0 ? (
          <Paper sx={{ borderRadius: 3, py: 8, textAlign: 'center' }}>
            <Typography color="text.secondary">
              {status === 'PENDING' ? 'No hay comentarios por moderar. 🎉' : 'Sin comentarios en esta lista.'}
            </Typography>
          </Paper>
        ) : (
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
            opacity: loading ? 0.6 : 1 }}>
            {data.results.map((item) => (
              <Paper key={item.id} sx={{ borderRadius: 3, p: 2.5, display: 'flex', flexDirection: 'column' }}>
                <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                  <StatusChip map={FEEDBACK_STATUS} value={item.status} />
                  <Typography variant="caption" color="text.secondary" title={formatTime(item.created_at)}>
                    {timeAgo(item.created_at)}
                  </Typography>
                </Stack>
                <Typography sx={{ fontSize: '1.08rem', lineHeight: 1.5, flex: 1 }}>“{item.body}”</Typography>
                <Box sx={{ mt: 2, pt: 1.5, borderTop: `1px solid ${palette.border}` }}>
                  <Typography variant="body2">
                    En el muro: <b style={{ color: palette.mint }}>{item.author}</b>
                    <Typography component="span" variant="caption" color="text.secondary">
                      {' '}({DISPLAY_MODE[item.display_mode]})
                    </Typography>
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {[item.participant, item.company].filter(Boolean).join(' · ')}
                    {item.moderated_by && ` · moderó ${item.moderated_by} ${formatTime(item.moderated_at)}`}
                  </Typography>
                </Box>
                <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
                  {item.status !== 'APPROVED' && (
                    <Button variant="bone" fullWidth startIcon={<CheckRoundedIcon />} disabled={busy === item.id || loading}
                      onClick={() => moderate(item, 'APPROVED')} sx={{ textTransform: 'none' }}>
                      Aprobar
                    </Button>
                  )}
                  {item.status !== 'REJECTED' && (
                    <Button variant="ghost" fullWidth startIcon={<CloseRoundedIcon />} disabled={busy === item.id || loading}
                      onClick={() => moderate(item, 'REJECTED')}>
                      {item.status === 'APPROVED' ? 'Retirar del muro' : 'Rechazar'}
                    </Button>
                  )}
                </Stack>
              </Paper>
            ))}
          </Box>
        )}
    </>
  );
}
