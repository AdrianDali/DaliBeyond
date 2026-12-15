import { useState } from 'react';
import {
  Avatar, Badge, Box, Divider, Drawer, IconButton, List, ListItemButton, ListItemIcon, ListItemText, ListSubheader, Menu,
  MenuItem, Stack, Tooltip, Typography, useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import SpaceDashboardOutlinedIcon from '@mui/icons-material/SpaceDashboardOutlined';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import RateReviewOutlinedIcon from '@mui/icons-material/RateReviewOutlined';
import HandshakeOutlinedIcon from '@mui/icons-material/HandshakeOutlined';
import SensorsRoundedIcon from '@mui/icons-material/SensorsRounded';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import KeyboardDoubleArrowLeftRoundedIcon from '@mui/icons-material/KeyboardDoubleArrowLeftRounded';
import KeyboardDoubleArrowRightRoundedIcon from '@mui/icons-material/KeyboardDoubleArrowRightRounded';
import UnfoldMoreRoundedIcon from '@mui/icons-material/UnfoldMoreRounded';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';

import { focusRing, layout, motion, palette, radius, status, tabular, transition, type } from '../../theme/tokens';
import SyncIndicator from './components/SyncIndicator';
import { useStaffAuth } from './StaffAuth';
import { StaffBadgesProvider, useStaffBadges } from './StaffBadges';

const ADMIN_URL = import.meta.env.VITE_ADMIN_URL || '/admin/';
const COLLAPSE_KEY = 'beyond.staff.sidebarCollapsed';

/** Navegación agrupada por propósito. `badge` apunta a un contador de StaffBadges y su tono. */
const NAV = [
  {
    group: 'Operación del evento',
    items: [
      { to: '/staff', label: 'Tablero', icon: <SpaceDashboardOutlinedIcon />, end: true },
      { to: '/staff/invitados', label: 'Invitados', icon: <BadgeOutlinedIcon /> },
    ],
  },
  {
    group: 'Participación',
    items: [
      { to: '/staff/moderacion', label: 'Moderación', icon: <RateReviewOutlinedIcon />,
        badge: { key: 'feedbackPending', tone: 'pending', hint: 'por moderar' } },
      { to: '/staff/leads', label: 'Leads', icon: <HandshakeOutlinedIcon />,
        badge: { key: 'leadsNew', tone: 'pending', hint: 'sin contactar' } },
    ],
  },
  {
    group: 'Infraestructura',
    items: [
      { to: '/staff/equipos', label: 'Monolitos y pantallas', icon: <SensorsRoundedIcon />,
        badge: { key: 'equipmentDown', tone: 'danger', hint: 'sin conexión' } },
    ],
  },
  {
    group: 'Administración',
    items: [
      { href: ADMIN_URL, label: 'Django Admin', icon: <AdminPanelSettingsOutlinedIcon />, external: true },
    ],
  },
];

function readCollapsed(fallback) {
  try {
    const stored = window.localStorage.getItem(COLLAPSE_KEY);
    return stored === null ? fallback : stored === '1';
  } catch {
    return fallback;
  }
}

export default function StaffLayout() {
  const theme = useTheme();
  const desktop = useMediaQuery(theme.breakpoints.up('md'), { noSsr: true });
  const wide = useMediaQuery(theme.breakpoints.up('lg'), { noSsr: true });
  const [mobileOpen, setMobileOpen] = useState(false);
  // En tablet horizontal arranca colapsado para dar espacio al contenido; luego manda la preferencia.
  const [collapsed, setCollapsed] = useState(() => readCollapsed(!wide));

  const toggleCollapsed = () => {
    setCollapsed((value) => {
      try {
        window.localStorage.setItem(COLLAPSE_KEY, value ? '0' : '1');
      } catch {
        /* sin almacenamiento: solo dura la sesión */
      }
      return !value;
    });
  };

  const isCollapsed = desktop && collapsed;
  const width = isCollapsed ? layout.sidebarCollapsed : layout.sidebar;

  return (
    <StaffBadgesProvider>
      <Box component="a" href="#contenido" sx={{
        position: 'absolute', left: 8, top: -48, zIndex: 2000, px: 2, py: 1, borderRadius: 1, backgroundColor: palette.bone,
        color: palette.ink, fontWeight: 600, '&:focus': { top: 8 },
      }}>
        Saltar al contenido
      </Box>

      <Box sx={{ display: 'flex', minHeight: '100vh', backgroundColor: palette.bg }}>
        <Drawer
          variant={desktop ? 'permanent' : 'temporary'}
          open={desktop || mobileOpen}
          onClose={() => setMobileOpen(false)}
          slotProps={{ paper: { component: 'nav', 'aria-label': 'Navegación del panel', sx: {
            width: desktop ? width : layout.sidebar, overflowX: 'hidden', borderRight: `1px solid ${palette.border}`,
            borderTop: 0, borderBottom: 0, borderLeft: 0, transition: transition(['width'], motion.slow),
          } } }}
          sx={{ width: desktop ? width : 0, flexShrink: 0, transition: transition(['width'], motion.slow) }}
        >
          <Sidebar collapsed={isCollapsed} onNavigate={() => setMobileOpen(false)}
            onToggle={desktop ? toggleCollapsed : null} />
        </Drawer>

        <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          {!desktop && (
            <Stack component="header" direction="row" spacing={1} sx={{
              alignItems: 'center', px: 1, height: layout.topbar, position: 'sticky', top: 0, zIndex: 10,
              borderBottom: `1px solid ${palette.border}`, backgroundColor: palette.bgElevated,
            }}>
              <IconButton aria-label="Abrir menú" onClick={() => setMobileOpen(true)}><MenuRoundedIcon /></IconButton>
              <BrandMark />
              <Typography sx={{ fontWeight: 600, flex: 1 }}>Beyond 2027</Typography>
              <SyncIndicator compact />
            </Stack>
          )}
          <Box component="main" id="contenido" tabIndex={-1} sx={{
            flex: 1, width: '100%', maxWidth: layout.contentMax, mx: 'auto', outline: 'none',
            px: { xs: 2, sm: 3, xl: 4 }, py: { xs: 2.5, md: 3.5 },
          }}>
            <Outlet />
          </Box>
        </Box>
      </Box>
    </StaffBadgesProvider>
  );
}

function BrandMark({ size = 28 }) {
  return (
    <Box aria-hidden sx={{
      width: size, height: size, borderRadius: `${radius.sm}px`, flexShrink: 0, display: 'grid', placeItems: 'center',
      backgroundColor: palette.mint, color: palette.ink, fontWeight: 800, fontSize: size * 0.4, letterSpacing: '-0.04em',
    }}>
      B27
    </Box>
  );
}

function Sidebar({ collapsed, onNavigate, onToggle }) {
  const badges = useStaffBadges();

  return (
    <Stack sx={{ height: '100%' }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', px: collapsed ? 2.5 : 2.5, height: 64, flexShrink: 0 }}>
        <BrandMark />
        {!collapsed && (
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontWeight: 600, fontSize: type.body, lineHeight: 1.2 }} noWrap>Beyond 2027</Typography>
            <Typography variant="caption" sx={{ color: palette.textMuted, lineHeight: 1.2 }} noWrap component="div">
              Rennueva · Operación
            </Typography>
          </Box>
        )}
      </Stack>

      <Box sx={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', px: 1.25, pb: 2 }}>
        {NAV.map((section, index) => (
          <List key={section.group} dense disablePadding sx={{ mt: index === 0 ? 0.5 : 1.5 }}
            subheader={collapsed ? (index > 0 ? <Divider sx={{ mx: 1, mb: 1.5 }} /> : null) : (
              <ListSubheader disableSticky sx={{ backgroundColor: 'transparent', lineHeight: '28px', px: 1.5,
                fontSize: '0.6875rem', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase',
                color: palette.textMuted }}>
                {section.group}
              </ListSubheader>
            )}>
            {section.items.map((item) => (
              <NavItem key={item.label} item={item} collapsed={collapsed} onNavigate={onNavigate}
                count={item.badge ? badges[item.badge.key] : 0} />
            ))}
          </List>
        ))}
      </Box>

      <Box sx={{ borderTop: `1px solid ${palette.border}`, p: 1.25 }}>
        {!collapsed && <Box sx={{ px: 0.5, pb: 1 }}><SyncIndicator /></Box>}
        {collapsed && <Box sx={{ display: 'grid', placeItems: 'center', pb: 1 }}><SyncIndicator compact /></Box>}
        <UserMenu collapsed={collapsed} />
        {onToggle && (
          <Tooltip title={collapsed ? 'Expandir menú' : ''} placement="right">
            <ListItemButton onClick={onToggle} aria-label={collapsed ? 'Expandir menú' : 'Colapsar menú'}
              sx={{ mt: 0.5, borderRadius: `${radius.md}px`, minHeight: 36, color: palette.textMuted,
                justifyContent: collapsed ? 'center' : 'flex-start', px: 1.5 }}>
              {collapsed ? <KeyboardDoubleArrowRightRoundedIcon fontSize="small" /> : (
                <>
                  <KeyboardDoubleArrowLeftRoundedIcon fontSize="small" sx={{ mr: 1.5 }} />
                  <Typography variant="caption" sx={{ color: 'inherit' }}>Colapsar</Typography>
                </>
              )}
            </ListItemButton>
          </Tooltip>
        )}
      </Box>
    </Stack>
  );
}

function NavItem({ item, collapsed, count, onNavigate }) {
  const tone = item.badge ? status[item.badge.tone] : null;
  const linkProps = item.external
    ? { component: 'a', href: item.href, target: '_blank', rel: 'noopener' }
    : { component: NavLink, to: item.to, end: item.end, onClick: onNavigate };
  const tooltip = collapsed ? `${item.label}${count ? ` · ${count} ${item.badge.hint}` : ''}` : '';
  const accessibleLabel = `${item.label}${count ? `, ${count} ${item.badge.hint}` : ''}${item.external ? ' (se abre en otra pestaña)' : ''}`;

  return (
    <Tooltip title={tooltip} placement="right">
      <ListItemButton {...linkProps} aria-label={accessibleLabel} sx={{
        position: 'relative', borderRadius: `${radius.md}px`, mb: 0.25, minHeight: 40, px: 1.5,
        justifyContent: collapsed ? 'center' : 'flex-start', color: palette.textSecondary,
        transition: transition(), '&:hover': { backgroundColor: palette.surfaceAlt, color: palette.text },
        '&.Mui-focusVisible': { ...focusRing, outlineOffset: -2 },
        '&.active': {
          color: palette.text, backgroundColor: palette.surfaceSelected,
          '& .MuiListItemIcon-root': { color: palette.mint },
          '&::before': { content: '""', position: 'absolute', left: -10, top: 10, bottom: 10, width: 3,
            borderRadius: 2, backgroundColor: palette.mint },
        },
      }}>
        <ListItemIcon sx={{ minWidth: collapsed ? 0 : 36, color: 'inherit', '& svg': { fontSize: 20 } }}>
          {collapsed && count ? (
            <Badge badgeContent={count} max={99} sx={{ '& .MuiBadge-badge': { backgroundColor: tone.fg, color: palette.ink } }}>
              {item.icon}
            </Badge>
          ) : item.icon}
        </ListItemIcon>
        {!collapsed && (
          <>
            <ListItemText primary={item.label} slotProps={{ primary: { noWrap: true, sx: { fontSize: type.body, fontWeight: 500 } } }} />
            {count > 0 && (
              <Box component="span" aria-hidden sx={{ ml: 1, px: 0.75, minWidth: 22, height: 20, borderRadius: `${radius.sm}px`,
                display: 'grid', placeItems: 'center', fontSize: '0.6875rem', fontWeight: 700, color: tone.fg,
                backgroundColor: tone.bg, ...tabular }}>
                {count > 99 ? '99+' : count}
              </Box>
            )}
            {item.external && <OpenInNewRoundedIcon aria-hidden sx={{ fontSize: 14, ml: 1, color: palette.textMuted }} />}
          </>
        )}
      </ListItemButton>
    </Tooltip>
  );
}

function UserMenu({ collapsed }) {
  const { user, logout } = useStaffAuth();
  const navigate = useNavigate();
  const [anchor, setAnchor] = useState(null);
  const name = user?.full_name || user?.username || '';

  const exit = async () => {
    setAnchor(null);
    await logout();
    navigate('/staff/login', { replace: true });
  };

  return (
    <>
      <Tooltip title={collapsed ? name : ''} placement="right">
        <ListItemButton onClick={(e) => setAnchor(e.currentTarget)} aria-haspopup="menu"
          aria-expanded={Boolean(anchor)} aria-label={`Cuenta de ${name}`}
          sx={{ borderRadius: `${radius.md}px`, px: 1, py: 0.75, gap: 1.25, justifyContent: collapsed ? 'center' : 'flex-start' }}>
          <Avatar sx={{ width: 28, height: 28, bgcolor: palette.surfaceRaised, color: palette.text, fontSize: type.small,
            fontWeight: 600 }}>
            {name.charAt(0).toUpperCase() || '?'}
          </Avatar>
          {!collapsed && (
            <>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="body2" noWrap sx={{ fontWeight: 500, fontSize: type.small }}>{name}</Typography>
                <Typography variant="caption" noWrap component="div" sx={{ color: palette.textMuted, lineHeight: 1.3 }}>
                  {user?.is_superuser ? 'Administrador' : 'Staff'}
                </Typography>
              </Box>
              <UnfoldMoreRoundedIcon sx={{ fontSize: 16, color: palette.textMuted }} />
            </>
          )}
        </ListItemButton>
      </Tooltip>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }} transformOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{ paper: { sx: { minWidth: 220 } } }}>
        <Box sx={{ px: 2, py: 1 }}>
          <Typography variant="body2" sx={{ fontWeight: 500 }}>{name}</Typography>
          <Typography variant="caption" sx={{ color: palette.textMuted }}>{user?.username}</Typography>
        </Box>
        <Divider sx={{ my: 0.5 }} />
        <MenuItem component="a" href={ADMIN_URL} target="_blank" rel="noopener" onClick={() => setAnchor(null)}>
          <AdminPanelSettingsOutlinedIcon fontSize="small" sx={{ mr: 1.5, color: palette.textSecondary }} />
          Django Admin
        </MenuItem>
        <MenuItem onClick={exit}>
          <LogoutRoundedIcon fontSize="small" sx={{ mr: 1.5, color: palette.textSecondary }} />
          Cerrar sesión
        </MenuItem>
      </Menu>
    </>
  );
}
