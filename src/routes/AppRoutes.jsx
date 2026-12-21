import { lazy, Suspense } from 'react';
import { Navigate, Outlet, Route, Routes } from 'react-router-dom';

import { LoadingState } from '../components/ui';
import { GuestProvider } from '../features/guest/GuestContext';
import CubePage from '../features/guest/pages/CubePage';
import FeedbackPage from '../features/guest/pages/FeedbackPage';
import HomePage from '../features/guest/pages/HomePage';
import InterestPage from '../features/guest/pages/InterestPage';
import InvalidLinkPage from '../features/guest/pages/InvalidLinkPage';
import PulsePage from '../features/guest/pages/PulsePage';
import QuestionnairePage from '../features/guest/pages/QuestionnairePage';
import ResultPage from '../features/guest/pages/ResultPage';
import TokenEntry from '../features/guest/pages/TokenEntry';
import LandingPage from '../pages/LandingPage';
import NotFoundPage from '../pages/NotFoundPage';

// Las pantallas y el panel de staff se cargan aparte: el invitado en su teléfono no los descarga.
const ScreenPage = lazy(() => import('../features/screens/pages/ScreenPage'));
const StaffRoot = lazy(() => import('../features/staff/StaffRoot'));

/**
 * Rutas (Documento Maestro §06):
 * - Enlaces de WhatsApp: /welcome/:token, /assessment/:token, /results/:slug/:token, /feedback/:token…
 *   guardan el token y llevan a /b27/… (sin token en la URL).
 * - Pantallas: /screen/:code
 * - Staff: /staff/…
 * - Cubo: /:code (enlace público grabado en el cubo; bienvenida y registro)
 */
export default function AppRoutes() {
  return (
    <Suspense fallback={<LoadingState minHeight="100vh" />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />

        <Route path="/welcome/:token" element={<TokenEntry entry="welcome" />} />
        <Route path="/assessment/:token" element={<TokenEntry entry="assessment" />} />
        <Route path="/results/:slug/:token" element={<TokenEntry entry="results" />} />
        <Route path="/results/:token" element={<TokenEntry entry="results" />} />
        <Route path="/feedback/:token" element={<TokenEntry entry="feedback" />} />
        <Route path="/interest/:token" element={<TokenEntry entry="interest" />} />
        <Route path="/challenge/:token" element={<TokenEntry entry="challenge" />} />
        <Route path="/enlace-invalido" element={<InvalidLinkPage />} />

        <Route path="/b27" element={<GuestProvider><Outlet /></GuestProvider>}>
          <Route index element={<HomePage />} />
          <Route path="pulse" element={<PulsePage />} />
          <Route path="pulse/:slug" element={<QuestionnairePage />} />
          <Route path="pulse/:slug/resultado" element={<ResultPage />} />
          <Route path="contacto" element={<InterestPage />} />
          <Route path="participa" element={<FeedbackPage />} />
          <Route path="*" element={<Navigate to="/b27" replace />} />
        </Route>

        <Route path="/screen/:code" element={<ScreenPage />} />
        <Route path="/staff/*" element={<StaffRoot />} />

        <Route path="/:code" element={<CubePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
