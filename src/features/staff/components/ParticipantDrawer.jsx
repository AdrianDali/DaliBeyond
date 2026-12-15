import { useCallback } from 'react';
import {
  Box, Button, Divider, Drawer, IconButton, Skeleton, Stack, Tooltip, Typography,
} from '@mui/material';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import QrCode2RoundedIcon from '@mui/icons-material/QrCode2Rounded';
import MailOutlineRoundedIcon from '@mui/icons-material/MailOutlineRounded';
import PhoneRoundedIcon from '@mui/icons-material/PhoneRounded';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import { Link as RouterLink } from 'react-router-dom';

import { staffApi } from '../../../api/staff';
import { bandColors, fonts, palette, radius, stationColors, tabular, type } from '../../../theme/tokens';
import { formatDateTime, formatTime } from '../../../utils/format';
import { shortTitle } from '../../guest/pulse';
import { ASSESSMENT_STATUS, INTERACTION_STATUS, LEAD_STATUS, REGISTRATION_STATUS } from '../labels';
import { useStaffData } from '../useStaffData';
import StatusBadge from './StatusBadge';

/** Detalle de un invitado: todo lo que el staff necesita para atenderlo en el módulo. */
export default function ParticipantDrawer({ participant, onClose, onAccessLink }) {
  return (
    <Drawer anchor="right" open={Boolean(participant)} onClose={onClose}
      slotProps={{ paper: { sx: { width: { xs: '100%', sm: 440 }, borderLeft: `1px solid ${palette.border}` } } }}>
      {participant && <Detail key={participant.id} participant={participant} onClose={onClose} onAccessLink={onAccessLink} />}
    </Drawer>
  );
}

function Detail({ participant: p, onClose, onAccessLink }) {
  const load = useCallback(() => Promise.all([
    staffApi.interactions(0, { participant: p.id }),
    staffApi.leads({ participant: p.id, page_size: 20 }),
  ]).then(([feed, leads]) => ({ interactions: feed.items, leads: leads.results })), [p.id]);
  const { data, error } = useStaffData(load, [p.id]);

  return (
    <Stack sx={{ height: '100%' }} role="region" aria-label={`Detalle de ${p.full_name}`}>
      <Stack direction="row" spacing={1.5} sx={{ p: 2.5, pb: 2, alignItems: 'flex-start' }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="h6" component="h2" sx={{ fontSize: type.title, fontWeight: 600, lineHeight: 1.3 }}>
            {p.full_name}
          </Typography>
          <Typography variant="body2" sx={{ color: palette.textSecondary }}>
            {[p.job_title, p.company].filter(Boolean).join(' · ') || 'Sin empresa registrada'}
          </Typography>
          <Stack direction="row" spacing={1} useFlexGap sx={{ mt: 1.25, flexWrap: 'wrap' }}>
            <StatusBadge map={REGISTRATION_STATUS} value={p.registration_status} />
            <StatusBadge tone={p.cube_code ? 'neutral' : 'pending'}
              label={p.cube_code ? `Cubo ${p.cube_code}` : 'Sin cubo'} />
          </Stack>
        </Box>
        <IconButton onClick={onClose} aria-label="Cerrar detalle" edge="end"><CloseRoundedIcon /></IconButton>
      </Stack>

      <Box sx={{ px: 2.5, pb: 2 }}>
        <Button variant="bone" fullWidth startIcon={<QrCode2RoundedIcon />} onClick={() => onAccessLink(p)}>
          Generar acceso con QR
        </Button>
      </Box>
      <Divider />

      <Box sx={{ flex: 1, overflowY: 'auto', p: 2.5 }}>
        <Stack spacing={3}>
          <Block title="Contacto">
            <Stack spacing={0.5}>
              {p.email && <ContactLine icon={<MailOutlineRoundedIcon />} href={`mailto:${p.email}`}>{p.email}</ContactLine>}
              {p.phone && <ContactLine icon={<PhoneRoundedIcon />} href={`tel:${p.phone}`}>{p.phone}</ContactLine>}
              {!p.email && !p.phone && <Muted>Sin datos de contacto.</Muted>}
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', pt: 0.5 }}>
                <WhatsAppIcon sx={{ fontSize: 16, color: p.whatsapp_opt_in ? palette.mint : palette.textMuted }} />
                <Typography variant="caption" sx={{ color: palette.textSecondary }}>
                  {p.whatsapp_opt_in ? 'Aceptó recibir WhatsApp' : 'No aceptó WhatsApp: usa el código QR'}
                </Typography>
              </Stack>
            </Stack>
          </Block>

          <Block title="Asistencia">
            <Row label="Estado"><StatusBadge variant="text" map={REGISTRATION_STATUS} value={p.registration_status} /></Row>
            <Row label="Llegada">{p.checked_in_at ? formatDateTime(p.checked_in_at) : '—'}</Row>
            <Row label="Cubo NFC">
              {p.cube_code
                ? <Box component="span" sx={{ fontFamily: fonts.mono, letterSpacing: '0.04em' }}>{p.cube_code}</Box>
                : 'Sin asignar'}
            </Row>
          </Block>

          <Block title="B27 Pulse">
            {p.assessments.length === 0 ? <Muted>No ha iniciado ningún diagnóstico.</Muted> : (
              <Stack spacing={1}>
                {p.assessments.map((a) => (
                  <Stack key={a.slug} direction="row" spacing={1.5} sx={{ alignItems: 'center', p: 1.25,
                    borderRadius: `${radius.md}px`, backgroundColor: palette.surface, border: `1px solid ${palette.border}` }}>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>{shortTitle(a.title)}</Typography>
                      <StatusBadge variant="text" map={ASSESSMENT_STATUS} value={a.status}
                        label={a.status === 'COMPLETED' ? a.band : undefined} />
                    </Box>
                    {a.status === 'COMPLETED' && (
                      <Typography sx={{ fontSize: type.metric, fontWeight: 600, color: bandColors[a.color], ...tabular }}>
                        {a.score}
                      </Typography>
                    )}
                  </Stack>
                ))}
              </Stack>
            )}
          </Block>

          <Block title="Interés comercial" action={data?.leads.length ? <HeaderLink to="/staff/leads">Ver leads</HeaderLink> : null}>
            {!data && !error ? <Skeleton height={48} /> : !data?.leads.length ? <Muted>No ha pedido información.</Muted> : (
              <Stack spacing={1}>
                {data.leads.map((lead) => (
                  <Stack key={lead.id} direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="body2" noWrap>{lead.interest}</Typography>
                      <Typography variant="caption" sx={{ color: palette.textMuted }}>{formatDateTime(lead.created_at)}</Typography>
                    </Box>
                    <StatusBadge map={LEAD_STATUS} value={lead.status} />
                  </Stack>
                ))}
              </Stack>
            )}
          </Block>

          <Block title="Recorrido en los monolitos">
            {error && !data ? <Muted>No se pudo cargar el historial.</Muted>
              : !data ? <Stack spacing={1}><Skeleton height={32} /><Skeleton height={32} /></Stack>
                : data.interactions.length === 0 ? <Muted>Todavía no acerca su cubo a ningún monolito.</Muted> : (
                  <Box component="ol" sx={{ m: 0, p: 0, listStyle: 'none', position: 'relative' }}>
                    {data.interactions.map((i, index) => (
                      <Stack component="li" key={i.id} direction="row" spacing={1.5} sx={{ position: 'relative', pb: 1.5 }}>
                        <Box sx={{ position: 'relative', width: 10, flexShrink: 0, pt: 0.75 }} aria-hidden>
                          <Box sx={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: stationColors[i.station] || palette.textSecondary }} />
                          {index < data.interactions.length - 1 && (
                            <Box sx={{ position: 'absolute', left: '4.5px', top: 22, bottom: -4, width: '1px', backgroundColor: palette.border }} />
                          )}
                        </Box>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>{i.station}</Typography>
                            <Typography variant="caption" sx={{ color: palette.textMuted }}>
                              {i.type === 'BUTTON' ? 'botón' : 'cubo'} · {formatTime(i.created_at)}
                            </Typography>
                            <Box sx={{ flex: 1 }} />
                            <StatusBadge variant="text" map={INTERACTION_STATUS} value={i.status} />
                          </Stack>
                          {i.display?.line1 && (
                            <Typography variant="caption" sx={{ color: palette.textSecondary }}>
                              {[i.display.line1, i.display.line2].filter(Boolean).join(' · ')}
                            </Typography>
                          )}
                        </Box>
                      </Stack>
                    ))}
                  </Box>
                )}
          </Block>
        </Stack>
      </Box>
    </Stack>
  );
}

function Block({ title, action, children }) {
  return (
    <Box component="section">
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
        <Typography component="h3" sx={{ fontSize: type.caption, fontWeight: 600, color: palette.textMuted,
          letterSpacing: '0.06em', textTransform: 'uppercase' }}>
          {title}
        </Typography>
        {action}
      </Stack>
      {children}
    </Box>
  );
}

function Row({ label, children }) {
  return (
    <Stack direction="row" spacing={2} sx={{ py: 0.75, borderBottom: `1px solid ${palette.divider}`, alignItems: 'center' }}>
      <Typography variant="body2" sx={{ color: palette.textMuted, width: 96, flexShrink: 0 }}>{label}</Typography>
      <Typography variant="body2" component="div" sx={{ minWidth: 0 }}>{children}</Typography>
    </Stack>
  );
}

function ContactLine({ icon, href, children }) {
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', '& svg': { fontSize: 16, color: palette.textMuted } }}>
      {icon}
      <Tooltip title="Abrir">
        <Typography component="a" href={href} variant="body2" noWrap
          sx={{ color: palette.text, textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}>
          {children}
        </Typography>
      </Tooltip>
    </Stack>
  );
}

function HeaderLink({ to, children }) {
  return (
    <Typography component={RouterLink} to={to} variant="caption"
      sx={{ color: palette.textSecondary, textDecoration: 'none', '&:hover': { color: palette.text } }}>
      {children}
    </Typography>
  );
}

function Muted({ children }) {
  return <Typography variant="body2" sx={{ color: palette.textMuted }}>{children}</Typography>;
}
