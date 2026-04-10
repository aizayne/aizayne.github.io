import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';

// Auth pages
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import PendingPage from './pages/auth/PendingPage';

// Commuter pages
import CommuterHome from './pages/commuter/CommuterHome';
import CommuterBooking from './pages/commuter/CommuterBooking';
import CommuterTracking from './pages/commuter/CommuterTracking';
import CommuterHistory from './pages/commuter/CommuterHistory';

// Driver pages
import DriverHome from './pages/driver/DriverHome';
import DriverTrip from './pages/driver/DriverTrip';
import DriverHistory from './pages/driver/DriverHistory';

// Admin pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminVerifications from './pages/admin/AdminVerifications';
import AdminTrips from './pages/admin/AdminTrips';
import AdminDrivers from './pages/admin/AdminDrivers';

function ProtectedRoute({ children, allowedRoles, requireVerified = true }) {
  const { user, loading } = useAuth();

  if (loading) return <div className="flex items-center justify-center h-screen">Loading...</div>;
  if (!user) return <Navigate to="/login" />;
  if (requireVerified && user.verification_status !== 'approved') return <Navigate to="/pending" />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/login" />;

  return children;
}

export default function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route
        path="/pending"
        element={
          <ProtectedRoute requireVerified={false}>
            <PendingPage />
          </ProtectedRoute>
        }
      />

      {/* Commuter */}
      <Route
        path="/commuter"
        element={
          <ProtectedRoute allowedRoles={['commuter']}>
            <CommuterHome />
          </ProtectedRoute>
        }
      />
      <Route
        path="/commuter/book"
        element={
          <ProtectedRoute allowedRoles={['commuter']}>
            <CommuterBooking />
          </ProtectedRoute>
        }
      />
      <Route
        path="/commuter/tracking"
        element={
          <ProtectedRoute allowedRoles={['commuter']}>
            <CommuterTracking />
          </ProtectedRoute>
        }
      />
      <Route
        path="/commuter/history"
        element={
          <ProtectedRoute allowedRoles={['commuter']}>
            <CommuterHistory />
          </ProtectedRoute>
        }
      />

      {/* Driver */}
      <Route
        path="/driver"
        element={
          <ProtectedRoute allowedRoles={['driver']}>
            <DriverHome />
          </ProtectedRoute>
        }
      />
      <Route
        path="/driver/trip"
        element={
          <ProtectedRoute allowedRoles={['driver']}>
            <DriverTrip />
          </ProtectedRoute>
        }
      />
      <Route
        path="/driver/history"
        element={
          <ProtectedRoute allowedRoles={['driver']}>
            <DriverHistory />
          </ProtectedRoute>
        }
      />

      {/* Admin */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/verifications"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminVerifications />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/trips"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminTrips />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/drivers"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminDrivers />
          </ProtectedRoute>
        }
      />

      {/* Default */}
      <Route path="*" element={<Navigate to="/login" />} />
    </Routes>
  );
}
