import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export function AccountPage() {
  const { user } = useAuth();

  useEffect(() => {
    document.title = 'Account | PotholeMap';
  }, []);

  return (
    <section aria-labelledby="account-heading" className="max-w-lg mx-auto py-4 sm:py-8">
      <div className="bento-card rounded-bento p-6 sm:p-8 space-y-6">
        <div>
          <h1 id="account-heading" className="text-2xl font-bold tracking-[-0.02em] text-white">
            Account Session
          </h1>
          <p className="mt-1.5 text-sm text-ink-secondary">
            Authenticated via 1-hour <code className="text-accent-bright">HttpOnly</code> JWT
            cookie.
          </p>
        </div>

        <dl className="divide-y divide-white/[0.08] text-sm">
          <div className="py-3.5 flex justify-between gap-4">
            <dt className="font-medium text-ink-secondary">Name</dt>
            <dd className="text-white font-semibold">{user?.name}</dd>
          </div>
          <div className="py-3.5 flex justify-between gap-4">
            <dt className="font-medium text-ink-secondary">Email</dt>
            <dd className="text-white font-medium">{user?.email}</dd>
          </div>
          <div className="py-3.5 flex justify-between gap-4 items-center">
            <dt className="font-medium text-ink-secondary">Role</dt>
            <dd>
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-accent-violet/20 border border-accent-soft/40 text-xs font-semibold uppercase tracking-wider text-accent-bright">
                {user?.role}
              </span>
            </dd>
          </div>
        </dl>

        <div className="flex flex-wrap gap-3 pt-2">
          {user?.role === 'citizen' && (
            <Link
              to="/submit"
              className="inline-flex items-center justify-center min-h-[44px] px-5 py-2 rounded-full btn-primary-pill text-sm font-semibold transition-all"
            >
              Report an Issue
            </Link>
          )}
          {user?.role === 'admin' && (
            <Link
              to="/admin"
              className="inline-flex items-center justify-center min-h-[44px] px-5 py-2 rounded-full btn-primary-pill text-sm font-semibold transition-all"
            >
              Open Admin Console
            </Link>
          )}
          <Link
            to="/"
            className="inline-flex items-center justify-center min-h-[44px] px-5 py-2 rounded-full btn-secondary-pill text-sm font-medium transition-colors"
          >
            Explore Live Map
          </Link>
        </div>
      </div>
    </section>
  );
}
