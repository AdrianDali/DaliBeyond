import { useEffect, useMemo, useState } from 'react';
import {
  Avatar, Badge, BottomNavigation, BottomNavigationAction, Box, ButtonBase, Divider, Drawer, IconButton, List,
  ListItemButton, ListItemIcon, ListItemText, ListSubheader, Menu, MenuItem, Paper, Stack, Tooltip, Typography,
  useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import SpaceDashboardOutlinedIcon from '@mui/icons-material/SpaceDashboardOutlined';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import RateReviewOutlinedIcon from '@mui/icons-material/RateReviewOutlined';
import HandshakeOutlinedIcon from '@mui/icons-material/HandshakeOutlined';
import SensorsRoundedIcon from '@mui/icons-material/SensorsRounded';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import KeyboardDoubleArrowLeftRoundedIcon from '@mui/icons-material/KeyboardDoubleArrowLeftRounded';
import KeyboardDoubleArrowRightRoundedIcon from '@mui/icons-material/KeyboardDoubleArrowRightRounded';
import UnfoldMoreRoundedIcon from '@mui/icons-material/UnfoldMoreRounded';
import { motion as m, useReducedMotion } from 'motion/react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';

import { useValueChange } from '../../hooks/useValueChange';
import { duration, ease, spring } from '../../theme/motion';
import { focusRing, layout, motion, palette, radius, status, transition, type } from '../../theme/tokens';
import { shortcutLabel } from '../../utils/platform';
import CommandPalette, { Kbd } from './components/CommandPalette';
import SyncIndicator from './components/SyncIndicator';
import { useStaffAuth } from './StaffAuth';
import { StaffBadgesProvider, useStaffBadges } from './StaffBadges';

const ADMIN_URL = import.meta.env.VITE_ADMIN_URL || '/admin/';
const COLLAPSE_KEY = 'beyond.staff.sidebarCollapsed';
/** Alto de la barra inferior en móvil (sin contar el área segura del sistema). */
const BOTTOM_NAV = 64;

/** Navegación agrupada por propósito. `badge` apunta a un contador de StaffBadges y su tono. */
const NAV = [
  {
    group: 'Operación del evento',
    items: [
      { to: '/staff', label: 'Tablero', short: 'Tablero', icon: <SpaceDashboardOutlinedIcon />, end: true },
      { to: '/staff/invitados', label: 'Invitados', short: 'Invitados', icon: <BadgeOutlinedIcon /> },
    ],
  },
  {
    group: 'Participación',
    items: [
      { to: '/staff/moderacion', label: 'Moderación', short: 'Moderar', icon: <RateReviewOutlinedIcon />,
        badge: { key: 'feedbackPending', tone: 'pending', hint: 'por moderar' } },
      { to: '/staff/leads', label: 'Leads', short: 'Leads', icon: <HandshakeOutlinedIcon />,
        badge: { key: 'leadsNew', tone: 'pending', hint: 'sin contactar' } },
    ],
  },
  {
    group: 'Infraestructura',
    items: [
      { to: '/staff/equipos', label: 'Monolitos y pantallas', short: 'Equipos', icon: <SensorsRoundedIcon />,
        badge: { key: 'equipmentDown', tone: 'danger', hint: 'sin conexión' } },
    ],
  },
  {
    group: 'Administración',
    items: [
      { to: '/staff/bitacora', label: 'Bitácora', icon: <ReceiptLongOutlinedIcon />, superuser: true },
      { href: ADMIN_URL, label: 'Django Admin', icon: <AdminPanelSettingsOutlinedIcon />, external: true },
    ],
  },
];

const MODULES = NAV.flatMap((section) => section.items.filter((i) => !i.external).map((i) => ({ ...i, group: section.group })));

/** Los módulos `superuser` solo se ofrecen a superusuarios (la API también lo exige). */
const visibleTo = (user) => (item) => !item.superuser || Boolean(user?.is_superuser);

const isActive = (item, pathname) => (item.end
  ? pathname.replace(/\/$/, '') === item.to
  : pathname === item.to || pathname.startsWith(`${item.to}/`));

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
  const [paletteOpen, setPaletteOpen] = useState(false);
  // En tablet horizontal arranca colapsado para dar espacio al contenido; luego manda la preferencia.
  const [collapsed, setCollapsed] = useState(() => readCollapsed(!wide));
  const { pathname } = useLocation();
  const { user } = useStaffAuth();
  const modules = useMemo(() => MODULES.filter(visibleTo(user)), [user]);

  // Ctrl/Cmd + K abre la paleta desde cualquier lugar del panel.
  useEffect(() => {
    const onKey = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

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
  const openPalette = () => {
    setMobileOpen(false);
    setPaletteOpen(true);
  };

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
            borderTop: 0, borderBottom: 0, borderLeft: 0, transition: transition(['width'], motion.layout),
          } } }}
          // El ancho del contenedor y el del panel cambian juntos y con la misma curva: el contenido
          // principal se reacomoda en un solo movimiento, sin saltos.
          sx={{ width: desktop ? width : 0, flexShrink: 0, transition: transition(['width'], motion.layout) }}
        >
          <Sidebar collapsed={isCollapsed} pathname={pathname} onNavigate={() => setMobileOpen(false)}
            onToggle={desktop ? toggleCollapsed : null} onSearch={openPalette} />
        </Drawer>

        <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          {!desktop && (
            <Stack component="header" direction="row" spacing={1} sx={{
              alignItems: 'center', px: 1, height: layout.topbar, position: 'sticky', top: 0, zIndex: 10,
              borderBottom: `1px solid ${palette.border}`, backgroundColor: 'rgba(15,18,19,.92)', backdropFilter: 'blur(8px)',
              pt: 'env(safe-area-inset-top)',
            }}>
              <IconButton aria-label="Abrir menú" onClick={() => setMobileOpen(true)}><MenuRoundedIcon /></IconButton>
              <BrandMark />
              <Typography sx={{ fontWeight: 600, flex: 1 }} noWrap>{currentTitle(pathname)}</Typography>
              <IconButton aria-label="Buscar" onClick={openPalette}><SearchRoundedIcon /></IconButton>
              <SyncIndicator compact />
            </Stack>
          )}
          <Box component="main" id="contenido" tabIndex={-1} sx={{
            flex: 1, width: '100%', maxWidth: layout.contentMax, mx: 'auto', outline: 'none',
            px: { xs: 2, sm: 3, xl: 4 }, pt: { xs: 2.5, md: 3.5 },
            pb: desktop ? { md: 3.5 } : `calc(${BOTTOM_NAV + 24}px + env(safe-area-inset-bottom))`,
          }}>
            <PageTransition pathname={pathname}><Outlet /></PageTransition>
          </Box>
        </Box>
      </Box>

      {!desktop && <MobileNav pathname={pathname} />}
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} modules={modules} />
    </StaffBadgesProvider>
  );
}

function currentTitle(pathname) {
  return MODULES.find((item) => isActive(item, pathname))?.label || 'Beyond 2027';
}

/**
 * Entrada de cada página: aparece y sube 8 px. Sin animación de salida, para que cambiar de
 * módulo nunca espere a que termine una transición.
 */
function PageTransition({ pathname, children }) {
  return (
    <m.div key={pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: duration.enter, ease: ease.out }}>
      {children}
    </m.div>
  );
}

function BrandMark({ size = 28 }) {
  return (
    <Box aria-hidden sx={{
      width: size, height: size, borderRadius: `${radius.sm}px`, flexShrink: 0, display: 'grid', placeItems: 'center',
      backgroundColor: palette.gold, color: palette.ink, fontWeight: 800, fontSize: size * 0.4, letterSpacing: '-0.04em',
    }}>
      B27
    </Box>
  );
}

function Sidebar({ collapsed, pathname, onNavigate, onToggle, onSearch }) {
  const badges = useStaffBadges();
  const { user } = useStaffAuth();

  return (
    <Stack sx={{ height: '100%' }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', px: 2.5, height: 64, flexShrink: 0 }}>
        <BrandMark />
        <Box sx={{ minWidth: 0, opacity: collapsed ? 0 : 1, transition: transition(['opacity'], motion.base) }} aria-hidden={collapsed}>
          <Typography sx={{ fontWeight: 600, fontSize: type.body, lineHeight: 1.2 }} noWrap>Beyond 2027</Typography>
          <Typography variant="caption" sx={{ color: palette.textMuted, lineHeight: 1.2 }} noWrap component="div">
            Rennueva · Operación
          </Typography>
        </Box>
      </Stack>

      <Box sx={{ px: 1.25, pb: 1 }}>
        <Tooltip title={collapsed ? `Buscar (${shortcutLabel})` : ''} placement="right">
          <ButtonBase onClick={onSearch} aria-label={`Buscar en el panel (${shortcutLabel})`} aria-keyshortcuts="Control+K Meta+K" sx={{
            width: '100%', height: 36, px: 1.25, gap: 1, justifyContent: collapsed ? 'center' : 'flex-start',
            borderRadius: `${radius.md}px`, border: `1px solid ${palette.border}`, backgroundColor: palette.surface,
            color: palette.textMuted, transition: transition(), '&:hover': { borderColor: palette.borderStrong, color: palette.textSecondary },
            '&.Mui-focusVisible': focusRing,
          }}>
            <SearchRoundedIcon sx={{ fontSize: 18 }} />
            {!collapsed && (
              <>
                <Typography variant="body2" sx={{ flex: 1, textAlign: 'left', color: 'inherit', fontSize: type.small }} noWrap>Buscar…</Typography>
                <Kbd>{shortcutLabel}</Kbd>
              </>
            )}
          </ButtonBase>
        </Tooltip>
      </Box>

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
            {section.items.filter(visibleTo(user)).map((item) => (
              <NavItem key={item.label} item={item} collapsed={collapsed} onNavigate={onNavigate}
                active={!item.external && isActive(item, pathname)}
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
            <ListItemButton onClick={onToggle} aria-label={collapsed ? 'Expandir menú' : 'Colapsar menú'} aria-expanded={!collapsed}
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

/**
 * Contador del menú. Cuando sube (llegó algo nuevo) hace un "pop" breve: llama la atención
 * una sola vez, sin parpadear de forma continua.
 */
function CountChip({ count, tone }) {
  const { delta, version } = useValueChange(count);
  const reduce = useReducedMotion();
  if (!count) return null;
  return (
    <m.span key={version} aria-hidden initial={delta > 0 && !reduce ? { scale: 1.35 } : false} animate={{ scale: 1 }}
      transition={spring.indicator}
      style={{ display: 'grid', placeItems: 'center', marginLeft: 8, padding: '0 6px', minWidth: 22, height: 20, borderRadius: radius.sm,
        fontSize: '0.6875rem', fontWeight: 700, color: tone.fg, backgroundColor: tone.bg, fontVariantNumeric: 'tabular-nums' }}>
      {count > 99 ? '99+' : count}
    </m.span>
  );
}

function NavItem({ item, collapsed, count, active, onNavigate }) {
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
        '&.active': { color: palette.text, '& .MuiListItemIcon-root': { color: palette.gold } },
      }}>
        {active && (
          // Fondo e indicador compartidos entre ítems (layoutId): al cambiar de módulo se deslizan
          // del anterior al nuevo en lugar de aparecer y desaparecer.
          <m.span layoutId="nav-active" transition={spring.indicator} aria-hidden
            style={{ position: 'absolute', inset: 0, borderRadius: radius.md, backgroundColor: palette.surfaceSelected, zIndex: 0 }}>
            <span style={{ position: 'absolute', left: -10, top: 10, bottom: 10, width: 3, borderRadius: 2, backgroundColor: palette.gold }} />
          </m.span>
        )}
        <ListItemIcon sx={{ minWidth: collapsed ? 0 : 36, color: 'inherit', position: 'relative', '& svg': { fontSize: 20 } }}>
          {collapsed && count ? (
            <Badge badgeContent={count} max={99} sx={{ '& .MuiBadge-badge': { backgroundColor: tone.fg, color: palette.ink } }}>
              {item.icon}
            </Badge>
          ) : item.icon}
        </ListItemIcon>
        {!collapsed && (
          <>
            <ListItemText primary={item.label} sx={{ position: 'relative' }}
              slotProps={{ primary: { noWrap: true, sx: { fontSize: type.body, fontWeight: 500 } } }} />
            {tone && <Box sx={{ position: 'relative' }}><CountChip count={count} tone={tone} /></Box>}
            {item.external && <OpenInNewRoundedIcon aria-hidden sx={{ fontSize: 14, ml: 1, color: palette.textMuted }} />}
          </>
        )}
      </ListItemButton>
    </Tooltip>
  );
}

/** Móvil: los cinco módulos a un toque con el pulgar. El menú lateral queda para cuenta y Admin. */
function MobileNav({ pathname }) {
  const badges = useStaffBadges();
  const navigate = useNavigate();
  // La bitácora no tiene lugar en la barra: se abre desde el menú lateral.
  const items = MODULES.filter((item) => !item.superuser);
  const current = items.find((item) => isActive(item, pathname))?.to ?? false;
  return (
    <Paper component="nav" aria-label="Módulos" square sx={{
      position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 20, borderWidth: '1px 0 0', pb: 'env(safe-area-inset-bottom)',
      backgroundColor: 'rgba(15,18,19,.96)', backdropFilter: 'blur(8px)',
    }}>
      <BottomNavigation showLabels value={current} onChange={(_, to) => navigate(to)}
        sx={{ height: BOTTOM_NAV, backgroundColor: 'transparent' }}>
        {items.map((item) => {
          const count = item.badge ? badges[item.badge.key] : 0;
          return (
            <BottomNavigationAction key={item.to} value={item.to} label={item.short}
              aria-label={`${item.label}${count ? `, ${count} ${item.badge.hint}` : ''}`}
              icon={count ? (
                <Badge badgeContent={count} max={99}
                  sx={{ '& .MuiBadge-badge': { backgroundColor: status[item.badge.tone].fg, color: palette.ink } }}>
                  {item.icon}
                </Badge>
              ) : item.icon}
              sx={{ minWidth: 0, px: 0.5, color: palette.textMuted, '&.Mui-selected': { color: palette.gold },
                '& .MuiBottomNavigationAction-label': { fontSize: '0.6875rem', mt: 0.25, '&.Mui-selected': { fontSize: '0.6875rem' } } }} />
          );
        })}
      </BottomNavigation>
    </Paper>
  );
}

function UserMenu({ collapsed }) {
  const { user, logout } = useStaffAuth();
  const navigate = useNavigate();
  const [anchor, setAnchor] = useState(null);
  const name = user?.full_name || user?.username || '';
  const initials = useMemo(() => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?', [name]);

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
          <Avatar sx={{ width: 28, height: 28, bgcolor: palette.surfaceRaised, color: palette.text, fontSize: '0.6875rem',
            fontWeight: 600 }}>
            {initials}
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
