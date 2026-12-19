import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/useAuth';

const AppLayout = lazy(() => import('./layouts/AppLayout'));
const AuthPage = lazy(() => import('./pages/AuthPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const MonitorsPage = lazy(() => import('./pages/MonitorsPage'));
const MonitorFormPage = lazy(() => import('./pages/MonitorFormPage'));
const MonitorDetailsPage = lazy(() => import('./pages/MonitorDetailsPage'));
const IncidentsPage = lazy(() => import('./pages/IncidentsPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));

function ProtectedRoute({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Suspense fallback={<div className="min-h-screen grid place-items-center text-slate-500">Loading APIWatch...</div>}>
      <Routes>
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
          <Route index element={<DashboardPage />} />
          <Route path="monitors" element={<MonitorsPage />} />
          <Route path="monitors/new" element={<MonitorFormPage />} />
          <Route path="monitors/:id" element={<MonitorDetailsPage />} />
          <Route path="monitors/:id/edit" element={<MonitorFormPage />} />
          <Route path="incidents" element={<IncidentsPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
