// components/ProtectedRoute.jsx
// Guards pages: sends visitors to the login page, and blocks roles that are not allowed.

import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <div className="center-screen muted">Loading…</div>;
  }
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (roles && !roles.includes(user.role)) {
    return (
      <div className="card" style={{ margin: 32 }}>
        <h2>Access denied</h2>
        <p className="muted">Your role does not have permission to view this page.</p>
      </div>
    );
  }
  return children;
}
