import { Navigate, Route, Routes } from 'react-router-dom';

import { RequireStaff, StaffAuthProvider } from './StaffAuth';
import StaffLayout from './StaffLayout';
import DashboardPage from './pages/DashboardPage';
import EquipmentPage from './pages/EquipmentPage';
import LeadsPage from './pages/LeadsPage';
import LoginPage from './pages/LoginPage';
import LogsPage from './pages/LogsPage';
import ModerationPage from './pages/ModerationPage';
import ParticipantsPage from './pages/ParticipantsPage';

/** Panel de staff (/staff/…). Se carga en su propio chunk. */
export default function StaffRoot() {
  return (
    <StaffAuthProvider>
      <Routes>
        <Route path="login" element={<LoginPage />} />
        <Route element={<RequireStaff><StaffLayout /></RequireStaff>}>
          <Route index element={<DashboardPage />} />
          <Route path="invitados" element={<ParticipantsPage />} />
          <Route path="moderacion" element={<ModerationPage />} />
          <Route path="leads" element={<LeadsPage />} />
          <Route path="equipos" element={<EquipmentPage />} />
          <Route path="bitacora" element={<LogsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/staff" replace />} />
      </Routes>
    </StaffAuthProvider>
  );
}
