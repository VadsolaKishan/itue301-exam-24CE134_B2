import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, requiredRole, redirectTo }) {
  const { token, role } = useAuth();

  if (!token) {
    return <Navigate to="/" replace />;
  }

  if (requiredRole && role !== requiredRole) {
    const fallbackPath =
      typeof redirectTo === 'function'
        ? redirectTo(role)
        : redirectTo || '/my-appointments';
    return <Navigate to={fallbackPath} replace />;
  }

  return children;
}
