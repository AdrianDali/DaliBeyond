import { useState } from 'react';
import {
  Avatar, Badge, Box, Divider, Drawer, IconButton, List, ListItemButton, ListItemIcon, ListItemText, Stack, Tooltip,
  Typography, useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import DashboardRoundedIcon from '@mui/icons-material/DashboardRounded';
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded';
import ForumRoundedIcon from '@mui/icons-material/ForumRounded';
import HandshakeRoundedIcon from '@mui/icons-material/HandshakeRounded';
import SensorsRoundedIcon from '@mui/icons-material/SensorsRounded';
import AdminPanelSettingsRoundedIcon from '@mui/icons-material/AdminPanelSettingsRounded';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';

import { Overline } from '../../components/ui';
import { palette } from '../../theme/tokens';
import { useStaffAuth } from './StaffAuth';
import { StaffBadgesProvider, useStaffBadges } from './StaffBadges';

const DRAWER_WIDTH = 264;
const ADMIN_URL = import.meta.env.VITE_ADMIN_URL || '/admin/';

const NAV = [
  { to: '/staff', label: 'Tablero', icon: <DashboardRoundedIcon />, end: true },
  { to: '/staff/invitados', label: 'Invitados', icon: <GroupsRoundedIcon /> },
  { to: '/staff/moderacion', label: 'Moderación', icon: <ForumRoundedIcon />, badge: 'feedbackPending' },
  { to: '/staff/leads', label: 'Leads', icon: <HandshakeRoundedIcon />, badge: 'leadsNew' },
  { to: '/staff/equipos', label: 'Monolitos y pantallas', icon: <SensorsRoundedIcon /> },
];

export default function StaffLayout() {
  const theme = useTheme();
  const desktop = useMediaQuery(theme.breakpoints.up('md'));
  const [open, setOpen] = useState(false);

  return (
    <StaffBadgesProvider>
      <Box sx={{ display: 'flex', minHeight: '100vh', backgroundColor: palette.bg }}>
        <Drawer
          variant={desktop ? 'permanent' : 'temporary'}
          open={desktop || open}
          onClose={() => setOpen(false)}
          slotProps={{ paper: { sx: { width: DRAWER_WIDTH, backgroundColor: palette.bgElevated,
            borderRight: `1px solid ${palette.border}`, borderTop: 0, borderBottom: 0, borderLeft: 0 } } }}
          sx={{ width: desktop ? DRAWER_WIDTH : 0, flexShrink: 0 }}
        >
          <Sidebar onNavigate={() => setOpen(false)} />
        </Drawer>

        <Box component="main" sx={{ flex: 1, minWidth: 0 }}>
          {!desktop && (
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', px: 2, py: 1.5,
              borderBottom: `1px solid ${palette.border}`, position: 'sticky', top: 0, zIndex: 10,
              backgroundColor: palette.bgElevated }}>
              <IconButton aria-label="Abrir menú" onClick={() => setOpen(true)}><MenuRoundedIcon /></IconButton>
              <Typography fontWeight={500}>Beyond 2027 · Staff</Typography>
            </Stack>
          )}
          <Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 1480, mx: 'auto' }}>
            <Outlet />
          </Box>
        </Box>
      </Box>
    </StaffBadgesProvider>
  );
}

function Sidebar({ onNavigate }) {
  const { user, logout } = useStaffAuth();
  const badges = useStaffBadges();
  const navigate = useNavigate();

  const exit = async () => {
    await logout();
    navigate('/staff/login', { replace: true });
  };

  return (
    <Stack sx={{ height: '100%' }}>
      <Box sx={{ px: 3, pt: 3, pb: 2.5 }}>
        <Overline color={palette.mint} sx={{ letterSpacing: '0.3em', fontSize: '0.68rem' }}>Beyond 2027</Overline>
        <Typography variant="h6" sx={{ mt: 0.5 }}>Panel de staff</Typography>
        <Typography variant="caption" color="text.secondary">Rennueva · operación del evento</Typography>
      </Box>
      <Divider />
      <List sx={{ px: 1.5, py: 2, flex: 1 }}>
        {NAV.map((item) => (
          <ListItemButton key={item.to} component={NavLink} to={item.to} end={item.end} onClick={onNavigate}
            sx={{
              borderRadius: 2.5, mb: 0.5, color: palette.textSecondary,
              '&.active': { color: palette.text, backgroundColor: palette.surfaceSelected,
                '& .MuiListItemIcon-root': { color: palette.mint } },
            }}>
            <ListItemIcon sx={{ minWidth: 40, color: 'inherit' }}>
              <Badge color="secondary" badgeContent={item.badge ? badges[item.badge] : 0} max={99}>
                {item.icon}
              </Badge>
            </ListItemIcon>
            <ListItemText primary={item.label} slotProps={{ primary: { fontSize: '0.95rem' } }} />
          </ListItemButton>
        ))}
        <ListItemButton component="a" href={ADMIN_URL} target="_blank" rel="noopener"
          sx={{ borderRadius: 2.5, color: palette.textSecondary, mt: 1 }}>
          <ListItemIcon sx={{ minWidth: 40, color: 'inherit' }}><AdminPanelSettingsRoundedIcon /></ListItemIcon>
          <ListItemText primary="Django Admin" slotProps={{ primary: { fontSize: '0.95rem' } }} />
          <OpenInNewRoundedIcon sx={{ fontSize: 16 }} />
        </ListItemButton>
      </List>
      <Divider />
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', p: 2 }}>
        <Avatar sx={{ width: 36, height: 36, bgcolor: palette.mintSoft, color: palette.mint, fontSize: '0.95rem' }}>
          {(user?.full_name || '?').charAt(0).toUpperCase()}
        </Avatar>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="body2" noWrap fontWeight={500}>{user?.full_name}</Typography>
          <Typography variant="caption" color="text.secondary" noWrap>{user?.username}</Typography>
        </Box>
        <Tooltip title="Cerrar sesión">
          <IconButton onClick={exit} size="small"><LogoutRoundedIcon fontSize="small" /></IconButton>
        </Tooltip>
      </Stack>
    </Stack>
  );
}
