import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import NavBar from './components/NavBar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import BookAppointmentPage from './pages/BookAppointmentPage';
import MyAppointmentsPage from './pages/MyAppointmentsPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import AdminDoctorsPage from './pages/AdminDoctorsPage';
import AdminPatientsPage from './pages/AdminPatientsPage';
import AdminAppointmentsPage from './pages/AdminAppointmentsPage';

const DoctorPanel = lazy(() => import('./pages/DoctorPanel'));

function DoctorPanelFallback() {
  return (
    <main className="container">
      <div className="loading-state" role="status" aria-live="polite">
        Loading doctor tools…
      </div>
    </main>
  );
}

function redirectNonAdmin(role) {
  return role === 'doctor' ? '/doctor' : '/book';
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <div className="app-shell">
            <NavBar />
            <Routes>
              <Route path="/" element={<LoginPage />} />
              <Route
                path="/book"
                element={
                  <ProtectedRoute>
                    <BookAppointmentPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/my-appointments"
                element={
                  <ProtectedRoute>
                    <MyAppointmentsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/doctor"
                element={
                  <ProtectedRoute requiredRole="doctor">
                    <Suspense fallback={<DoctorPanelFallback />}>
                      <DoctorPanel />
                    </Suspense>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute
                    requiredRole="admin"
                    redirectTo={redirectNonAdmin}
                  >
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/doctors"
                element={
                  <ProtectedRoute
                    requiredRole="admin"
                    redirectTo={redirectNonAdmin}
                  >
                    <AdminDoctorsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/patients"
                element={
                  <ProtectedRoute
                    requiredRole="admin"
                    redirectTo={redirectNonAdmin}
                  >
                    <AdminPatientsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/appointments"
                element={
                  <ProtectedRoute
                    requiredRole="admin"
                    redirectTo={redirectNonAdmin}
                  >
                    <AdminAppointmentsPage />
                  </ProtectedRoute>
                }
              />
            </Routes>
            <Footer />
          </div>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
