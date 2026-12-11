import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export function HomePage() {
  const { user, loading } = useAuth();

  useEffect(() => {
    document.title = 'Home | PotholeMap';
  }, []);

  return (
    <section aria-labelledby="home-heading" className="max-w-2xl mx-auto">
      <div className="bg-white border border-border-subtle rounded-card p-6 shadow-sm">
        <h1 id="home-heading" className="text-2xl font-bold text-ink">
          PotholeMap
        </h1>
        <p className="mt-2 text-ink-muted">
          Crowdsourced civic road issue reporter. Phase 1 establishes authentication, role-based
          access control, and Vercel serverless deployment.
        </p>

        <div className="mt-6 p-4 rounded-md bg-surface border border-border-subtle">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">
            Current Session
          </h2>
          {loading ? (
            <p role="status" aria-live="polite" className="mt-2 text-sm text-ink-muted">
              Restoring session…
            </p>
          ) : user ? (
            <div className="mt-2 space-y-1 text-sm">
              <p>
                Signed in as <strong>{user.name}</strong> ({user.email})
              </p>
              <p>
                Role:{' '}
                <span className="inline-block px-2 py-0.5 rounded bg-navy text-white text-xs font-semibold uppercase">
                  {user.role}
                </span>
              </p>
            </div>
          ) : (
            <p className="mt-2 text-sm text-ink-muted">
              You are browsing as a visitor. Sign in or create a citizen account to continue.
            </p>
          )}
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          {!loading && !user && (
            <>
              <Link
                to="/login"
                className="inline-flex items-center justify-center min-h-[48px] px-5 py-2.5 rounded-md bg-action text-white font-semibold hover:bg-action-hover"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center justify-center min-h-[48px] px-5 py-2.5 rounded-md border border-border-strong bg-white text-ink font-semibold hover:bg-surface"
              >
                Create Citizen Account
              </Link>
            </>
          )}

          {!loading && user && (
            <>
              <Link
                to="/account"
                className="inline-flex items-center justify-center min-h-[48px] px-5 py-2.5 rounded-md bg-action text-white font-semibold hover:bg-action-hover"
              >
                View Account
              </Link>
              {user.role === 'admin' && (
                <Link
                  to="/admin"
                  className="inline-flex items-center justify-center min-h-[48px] px-5 py-2.5 rounded-md border border-border-strong bg-white text-ink font-semibold hover:bg-surface"
                >
                  Admin Console
                </Link>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
