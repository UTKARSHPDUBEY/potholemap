import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { ShieldCheckIcon } from './Icons.jsx';

export function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="max-w-lg mx-auto bg-white border border-border-subtle rounded-panel p-6 shadow-card flex items-center gap-3 text-ink-muted"
      >
        <span
          aria-hidden="true"
          className="w-5 h-5 rounded-full border-2 border-action border-t-transparent animate-spin"
        />
        <span className="text-sm font-medium">Verifying your session…</span>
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
        className="bg-white border border-status-openBorder rounded-panel p-6 max-w-lg mx-auto shadow-card space-y-4"
      >
        <div className="flex items-center gap-2.5 text-status-openText">
          <ShieldCheckIcon className="w-6 h-6 shrink-0" />
          <h1 id="forbidden-heading" className="text-xl font-bold">
            Access denied
          </h1>
        </div>
        <p className="text-sm text-ink-muted">
          Your account role (
          <strong className="text-ink uppercase tracking-wide">{user.role}</strong>) does not have
          permission to view this page.
        </p>
        <Link
          to="/"
          className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-xl bg-action text-white text-sm font-semibold hover:bg-action-hover transition-colors"
        >
          Return to Live Map
        </Link>
      </section>
    );
  }

  return children;
}
