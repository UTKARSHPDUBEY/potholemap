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
        className="glass-panel rounded-bento p-6 max-w-lg mx-auto text-sm text-ink-secondary"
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
        className="glass-panel rounded-bento p-6 max-w-lg mx-auto border-rose-400/40"
      >
        <h1 id="forbidden-heading" className="text-xl font-bold text-rose-200">
          Access denied
        </h1>
        <p className="mt-2 text-sm text-ink-secondary">
          Your account role (<strong className="text-white">{user.role}</strong>) does not have
          permission to view this page.
        </p>
      </section>
    );
  }

  return children;
}
