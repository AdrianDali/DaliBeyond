import { createContext, useCallback, useContext, useMemo, useState } from 'react';

import { staffApi } from '../../api/staff';
import { usePolling } from '../../hooks/usePolling';
import { useStaffAuth } from './StaffAuth';

const EMPTY = { feedbackPending: 0, leadsNew: 0, equipmentDown: 0 };
const StaffBadgesContext = createContext({ ...EMPTY, refreshBadges: () => {} });

export const useStaffBadges = () => useContext(StaffBadgesContext);

/**
 * Contadores del menú lateral, actualizados cada 20 s:
 * comentarios por moderar, leads nuevos y equipos activos que no están en línea.
 * Si una de las tres consultas falla, las otras se muestran igual.
 */
export function StaffBadgesProvider({ children }) {
  const { handleAuthError } = useStaffAuth();
  const [counts, setCounts] = useState(EMPTY);

  const refreshBadges = useCallback(async () => {
    const [feedback, leads, equipment] = await Promise.allSettled([
      staffApi.feedback({ status: 'PENDING', page_size: 1 }),
      staffApi.leads({ status: 'NEW', page_size: 1 }),
      staffApi.equipment(),
    ]);
    const failed = [feedback, leads, equipment].find((r) => r.status === 'rejected');
    if (failed) handleAuthError(failed.reason);

    setCounts((current) => ({
      feedbackPending: feedback.status === 'fulfilled' ? feedback.value.count : current.feedbackPending,
      leadsNew: leads.status === 'fulfilled' ? leads.value.count : current.leadsNew,
      equipmentDown: equipment.status === 'fulfilled' ? countDown(equipment.value) : current.equipmentDown,
    }));
    if (failed) throw failed.reason;
  }, [handleAuthError]);

  usePolling(refreshBadges, 20000);

  const value = useMemo(() => ({ ...counts, refreshBadges }), [counts, refreshBadges]);
  return <StaffBadgesContext.Provider value={value}>{children}</StaffBadgesContext.Provider>;
}

function countDown({ stations, screens }) {
  const devices = stations.filter((s) => s.is_active).flatMap((s) => s.devices).filter((d) => d.is_active);
  return devices.filter((d) => !d.online).length + screens.filter((s) => s.is_active && !s.online).length;
}
