import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';

// For authenticated routes
export function ProtectedRoute({ children }) {
  const { user, isInitialized } = useAuthStore();
  if (!isInitialized) return null; // wait for hydration
  if (!user) return <Navigate to="/login" replace />;
  return children ? children : <Outlet />;
}

// For guests only (login/register)
export function GuestRoute({ children }) {
  const { user, isInitialized } = useAuthStore();
  if (!isInitialized) return null;
  if (user) return <Navigate to="/dashboard" replace />;
  return children;
}

// For specific roles (e.g., admin only)
export function RoleRoute({ roles, children }) {
  const { user, isInitialized } = useAuthStore();
  if (!isInitialized) return null;
  if (!user) return <Navigate to="/login" replace />;
  
  if (!roles.includes(user.role)) {
    // Show toast or redirect
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
