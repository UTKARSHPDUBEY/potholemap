import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { PlusIcon, ShieldCheckIcon } from '../components/Icons.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function AccountPage() {
  const { user } = useAuth();

  useEffect(() => {
    document.title = 'Account | PotholeMap';
  }, []);

  const initial = user?.name?.trim()?.charAt(0)?.toUpperCase() || 'U';

  return (
    <section aria-labelledby="account-heading" className="max-w-xl mx-auto py-4 sm:py-8">
      <div className="bg-white border border-border-subtle rounded-panel p-6 sm:p-8 shadow-card space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-subtle pb-5">
          <div className="flex items-center gap-3.5">
            <span
              aria-hidden="true"
              className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-action text-white text-lg font-extrabold shadow-sm"
            >
              {initial}
            </span>
            <div>
              <h1 id="account-heading" className="text-2xl font-extrabold text-ink">
                Account Session
              </h1>
              <p className="text-xs text-ink-muted">
                Active <code>HttpOnly</code> cookie session restored via{' '}
                <code>GET /api/auth/me</code>
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide ${
              user?.role === 'admin'
                ? 'bg-navy text-white'
                : 'bg-action-soft text-[#1E40AF] border border-[#BFDBFE]'
            }`}
          >
            <ShieldCheckIcon className="w-3.5 h-3.5" />
            <span>{user?.role}</span>
          </span>
        </div>

        <dl className="divide-y divide-border-subtle text-sm">
          <div className="py-3.5 flex flex-wrap justify-between gap-2">
            <dt className="font-semibold text-ink-muted">Full Name</dt>
            <dd className="text-ink font-bold">{user?.name}</dd>
          </div>
          <div className="py-3.5 flex flex-wrap justify-between gap-2">
            <dt className="font-semibold text-ink-muted">Email Address</dt>
            <dd className="text-ink font-medium">{user?.email}</dd>
          </div>
          <div className="py-3.5 flex flex-wrap justify-between gap-2">
            <dt className="font-semibold text-ink-muted">Permissions</dt>
            <dd className="text-ink-muted text-right">
              {user?.role === 'admin'
                ? 'Manage all reports, update statuses, upload repair photos, view stats'
                : 'Submit geotagged road reports and upvote community issues'}
            </dd>
          </div>
        </dl>

        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            to="/"
            className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-xl border border-border-strong bg-white text-sm font-semibold text-ink hover:bg-surface transition-colors"
          >
            Explore Live Map
          </Link>

          {user?.role === 'citizen' && (
            <Link
              to="/submit"
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-cta text-white text-sm font-semibold hover:bg-cta-hover transition-colors shadow-sm"
            >
              <PlusIcon className="w-4 h-4" />
              <span>Report an Issue</span>
            </Link>
          )}

          {user?.role === 'admin' && (
            <Link
              to="/admin"
              className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-xl bg-action text-white text-sm font-semibold hover:bg-action-hover transition-colors shadow-sm"
            >
              Open Admin Console
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
