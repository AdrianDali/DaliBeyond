import { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Dialog, InputBase, Stack, Typography } from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import KeyboardReturnRoundedIcon from '@mui/icons-material/KeyboardReturnRounded';
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded';
import MemoryRoundedIcon from '@mui/icons-material/MemoryRounded';
import TvRoundedIcon from '@mui/icons-material/TvRounded';
import { useNavigate } from 'react-router-dom';

import { staffApi } from '../../../api/staff';
import { useDebounced } from '../../../hooks/useDebounced';
import { fonts, palette, radius, stationColors, transition, type } from '../../../theme/tokens';
import { CONNECTION, connectionState } from '../labels';
import StatusBadge from './StatusBadge';


const normalize = (text) => (text || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/**
 * Paleta de comandos (Ctrl/Cmd + K): salta a un módulo o localiza a un invitado o equipo sin usar
 * el ratón. Solo usa endpoints existentes: búsqueda de invitados y estado de equipos.
 * Patrón ARIA combobox + listbox: las flechas mueven la selección y Enter abre.
 */
export default function CommandPalette({ open, onClose, modules }) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm"
      slotProps={{
        paper: { sx: { alignSelf: 'flex-start', mt: { xs: 2, sm: '12vh' }, mx: { xs: 1.5, sm: 4 }, width: { xs: 'calc(100% - 24px)' },
          overflow: 'hidden', border: `1px solid ${palette.borderStrong}`, boxShadow: '0 24px 64px rgba(0,0,0,.55)' } },
        backdrop: { sx: { backgroundColor: 'rgba(5,7,7,.6)', backdropFilter: 'blur(2px)' } },
      }}>
      {open && <Palette onClose={onClose} modules={modules} />}
    </Dialog>
  );
}

function Palette({ onClose, modules }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const debounced = useDebounced(query.trim(), 220);
  const [people, setPeople] = useState({ query: '', results: [], loading: false });
  const [equipment, setEquipment] = useState(null);
  const listRef = useRef(null);

  // Los equipos se cargan una vez al abrir: son pocos y se filtran en el navegador.
  useEffect(() => {
    let alive = true;
    staffApi.equipment().then((data) => alive && setEquipment(data)).catch(() => alive && setEquipment({ stations: [], screens: [] }));
    return () => {
      alive = false;
    };
  }, []);

  // Invitados: búsqueda en el servidor a partir de 2 caracteres.
  const searching = debounced.length >= 2;
  useEffect(() => {
    if (!searching) return undefined;
    let alive = true;
    staffApi.participants({ search: debounced, page_size: 6 })
      .then((data) => alive && setPeople({ query: debounced, results: data.results, loading: false }))
      .catch(() => alive && setPeople({ query: debounced, results: [], loading: false }));
    return () => {
      alive = false;
    };
  }, [debounced, searching]);

  const groups = useMemo(() => {
    const q = normalize(query.trim());
    const moduleItems = modules
      .filter((m) => !q || normalize(`${m.label} ${m.group}`).includes(q))
      .map((m) => ({ id: `m-${m.to}`, icon: m.icon, label: m.label, hint: m.group, run: () => navigate(m.to) }));

    const now = equipment?.server_time ? new Date(equipment.server_time).getTime() : 0;
    const devices = !q || !equipment ? [] : equipment.stations.flatMap((s) => s.devices.map((d) => ({ ...d, station: s })))
      .filter((d) => normalize(`${d.code} ${d.station.code} ${d.station.name}`).includes(q))
      .slice(0, 5)
      .map((d) => {
        const state = connectionState({ online: d.online, lastSeenAt: d.last_seen_at, isActive: d.is_active && d.station.is_active, serverNow: now });
        return {
          id: `d-${d.code}`, icon: <MemoryRoundedIcon />, label: d.code, mono: true,
          hint: `${d.station.code} · ${d.station.name}`, accent: stationColors[d.station.code],
          badge: <StatusBadge variant="text" map={CONNECTION} value={state} />,
          run: () => navigate(`/staff/equipos#${d.station.code}`),
        };
      });
    const screens = !q || !equipment ? [] : equipment.screens
      .filter((sc) => normalize(`${sc.name} ${sc.code} ${sc.station || ''}`).includes(q))
      .slice(0, 3)
      .map((sc) => ({
        id: `s-${sc.code}`, icon: <TvRoundedIcon />, label: sc.name, hint: sc.station ? `Pantalla · ${sc.station}` : 'Pantalla',
        badge: <StatusBadge variant="text" map={CONNECTION}
          value={connectionState({ online: sc.online, lastSeenAt: sc.last_seen_at, isActive: sc.is_active, serverNow: now, kind: 'screen' })} />,
        run: () => navigate('/staff/equipos#pantallas'),
      }));
    const guests = searching && people.query === debounced ? people.results.map((p) => ({
      id: `p-${p.id}`, icon: <PersonOutlineRoundedIcon />, label: p.full_name,
      hint: [p.company, p.cube_code && `Cubo ${p.cube_code}`].filter(Boolean).join(' · ') || 'Invitado',
      // La búsqueda del servidor compara campo por campo: el correo (único) siempre encuentra a la persona.
      run: () => navigate(`/staff/invitados?q=${encodeURIComponent(p.email || p.cube_code || p.last_name || p.full_name)}`,
        { state: { openParticipant: p } }),
    })) : [];

    return [
      { title: 'Invitados', items: guests, pending: searching && people.query !== debounced },
      { title: 'Módulos', items: moduleItems },
      { title: 'Monolitos', items: devices },
      { title: 'Pantallas', items: screens },
    ].filter((g) => g.items.length || g.pending);
  }, [query, modules, equipment, people, debounced, searching, navigate]);

  const flat = groups.flatMap((g) => g.items);
  const current = Math.min(active, Math.max(0, flat.length - 1));

  const run = (item) => {
    if (!item) return;
    onClose();
    item.run();
  };

  const onKeyDown = (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!flat.length) return;
      const next = (current + (event.key === 'ArrowDown' ? 1 : -1) + flat.length) % flat.length;
      setActive(next);
      listRef.current?.querySelector(`[data-index="${next}"]`)?.scrollIntoView({ block: 'nearest' });
    } else if (event.key === 'Enter') {
      event.preventDefault();
      run(flat[current]);
    }
  };

  let index = -1;
  return (
    <Box onKeyDown={onKeyDown}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', px: 2, height: 56, borderBottom: `1px solid ${palette.border}` }}>
        <SearchRoundedIcon sx={{ color: palette.textMuted }} />
        <InputBase autoFocus fullWidth placeholder="Busca un módulo, invitado, cubo o monolito…" value={query}
          onChange={(e) => { setQuery(e.target.value); setActive(0); }}
          inputProps={{
            role: 'combobox', 'aria-expanded': true, 'aria-controls': 'palette-list', 'aria-label': 'Buscar en el panel',
            'aria-activedescendant': flat[current] ? `palette-${flat[current].id}` : undefined, autoComplete: 'off',
          }}
          sx={{ fontSize: type.bodyLg }} />
        <Kbd>Esc</Kbd>
      </Stack>

      <Box ref={listRef} id="palette-list" role="listbox" aria-label="Resultados" sx={{ maxHeight: '52vh', overflowY: 'auto', py: 1 }}>
        {groups.length === 0 && (
          <Typography variant="body2" sx={{ color: palette.textMuted, px: 2.5, py: 3, textAlign: 'center' }}>
            Sin resultados para “{query}”.
          </Typography>
        )}
        {groups.map((group) => (
          <Box key={group.title} role="group" aria-label={group.title} sx={{ px: 1, pb: 0.5 }}>
            <Typography sx={{ px: 1.5, pt: 1, pb: 0.5, fontSize: '0.6875rem', fontWeight: 600, letterSpacing: '0.08em',
              textTransform: 'uppercase', color: palette.textMuted }}>
              {group.title}{group.pending ? ' · buscando…' : ''}
            </Typography>
            {group.items.map((item) => {
              index += 1;
              const i = index;
              const selected = i === current;
              return (
                <Stack key={item.id} id={`palette-${item.id}`} role="option" aria-selected={selected} data-index={i}
                  direction="row" spacing={1.5} onMouseMove={() => active !== i && setActive(i)} onClick={() => run(item)}
                  sx={{
                    alignItems: 'center', px: 1.5, minHeight: 44, borderRadius: `${radius.md}px`, cursor: 'pointer',
                    backgroundColor: selected ? palette.surfaceAlt : 'transparent', transition: transition(['background-color']),
                  }}>
                  <Box aria-hidden sx={{ display: 'flex', color: item.accent || (selected ? palette.gold : palette.textMuted), '& svg': { fontSize: 18 } }}>
                    {item.icon}
                  </Box>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="body2" noWrap sx={{ fontWeight: 500, fontFamily: item.mono ? fonts.mono : undefined }}>
                      {item.label}
                    </Typography>
                    {item.hint && <Typography variant="caption" noWrap component="div" sx={{ color: palette.textMuted }}>{item.hint}</Typography>}
                  </Box>
                  {item.badge}
                  {selected && <KeyboardReturnRoundedIcon aria-hidden sx={{ fontSize: 16, color: palette.textMuted }} />}
                </Stack>
              );
            })}
          </Box>
        ))}
      </Box>

      <Stack direction="row" spacing={2} sx={{ px: 2, py: 1, borderTop: `1px solid ${palette.border}`, color: palette.textMuted,
        display: { xs: 'none', sm: 'flex' } }}>
        <Typography variant="caption"><Kbd>↑</Kbd> <Kbd>↓</Kbd> moverse</Typography>
        <Typography variant="caption"><Kbd>Enter</Kbd> abrir</Typography>
        <Typography variant="caption" sx={{ ml: 'auto !important' }}>Busca invitados desde 2 letras</Typography>
      </Stack>
    </Box>
  );
}

export function Kbd({ children }) {
  return (
    <Box component="kbd" sx={{ fontFamily: fonts.mono, fontSize: '0.6875rem', lineHeight: 1, px: 0.6, py: 0.3,
      borderRadius: `${radius.xs}px`, border: `1px solid ${palette.borderStrong}`, color: palette.textSecondary,
      backgroundColor: palette.surfaceRaised, whiteSpace: 'nowrap' }}>
      {children}
    </Box>
  );
}
