import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="bg-white border border-border-subtle rounded-card p-6 text-ink-muted"
      >
        Checking your session…
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <section
        aria-labelledby="forbidden-heading"
        className="bg-white border border-status-openBorder rounded-card p-6 max-w-lg mx-auto"
      >
        <h1 id="forbidden-heading" className="text-xl font-bold text-status-openText">
          Access denied
        </h1>
        <p className="mt-2 text-ink-muted">
          Your account role (<strong>{user.role}</strong>) does not have permission to view this
          page.
        </p>
      </section>
    );
  }

  return children;
}
