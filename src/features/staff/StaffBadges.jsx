import { createContext, useCallback, useContext, useMemo, useState } from 'react';

import { staffApi } from '../../api/staff';
import { usePolling } from '../../hooks/usePolling';
import { useStaffAuth } from './StaffAuth';

const StaffBadgesContext = createContext({ feedbackPending: 0, leadsNew: 0, refreshBadges: () => {} });

export const useStaffBadges = () => useContext(StaffBadgesContext);

/** Contadores del menú lateral (comentarios por moderar y leads nuevos), actualizados cada 20 s. */
export function StaffBadgesProvider({ children }) {
  const { handleAuthError } = useStaffAuth();
  const [counts, setCounts] = useState({ feedbackPending: 0, leadsNew: 0 });

  const refreshBadges = useCallback(async () => {
    try {
      const [feedback, leads] = await Promise.all([
        staffApi.feedback({ status: 'PENDING', page_size: 1 }),
        staffApi.leads({ status: 'NEW', page_size: 1 }),
      ]);
      setCounts({ feedbackPending: feedback.count, leadsNew: leads.count });
    } catch (error) {
      handleAuthError(error);
      throw error;
    }
  }, [handleAuthError]);

  usePolling(refreshBadges, 20000);

  const value = useMemo(() => ({ ...counts, refreshBadges }), [counts, refreshBadges]);
  return <StaffBadgesContext.Provider value={value}>{children}</StaffBadgesContext.Provider>;
}
