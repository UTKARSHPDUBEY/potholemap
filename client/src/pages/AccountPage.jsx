import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

export function AccountPage() {
  const { user } = useAuth();

  useEffect(() => {
    document.title = 'Account | PotholeMap';
  }, []);

  return (
    <section aria-labelledby="account-heading" className="max-w-lg mx-auto">
      <div className="bg-white border border-border-subtle rounded-card p-6 shadow-sm">
        <h1 id="account-heading" className="text-2xl font-bold text-ink">
          Account Session
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Restored from the HttpOnly JWT cookie via <code>GET /api/auth/me</code>.
        </p>

        <dl className="mt-5 divide-y divide-border-subtle text-sm">
          <div className="py-3 flex justify-between gap-4">
            <dt className="font-semibold text-ink-muted">Name</dt>
            <dd className="text-ink font-medium">{user?.name}</dd>
          </div>
          <div className="py-3 flex justify-between gap-4">
            <dt className="font-semibold text-ink-muted">Email</dt>
            <dd className="text-ink font-medium">{user?.email}</dd>
          </div>
          <div className="py-3 flex justify-between gap-4">
            <dt className="font-semibold text-ink-muted">Role</dt>
            <dd>
              <span className="inline-block px-2 py-0.5 rounded bg-navy text-white text-xs font-semibold uppercase">
                {user?.role}
              </span>
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
