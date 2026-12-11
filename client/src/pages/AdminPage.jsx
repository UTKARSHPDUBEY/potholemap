import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

export function AdminPage() {
  const { user } = useAuth();

  useEffect(() => {
    document.title = 'Admin | PotholeMap';
  }, []);

  return (
    <section aria-labelledby="admin-heading" className="max-w-lg mx-auto">
      <div className="bg-white border border-border-subtle rounded-card p-6 shadow-sm">
        <h1 id="admin-heading" className="text-2xl font-bold text-ink">
          Admin Access Verified
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          Signed in as seeded administrator <strong>{user?.email}</strong>. The full admin report
          management dashboard and statistics arrive in Phase 3.
        </p>
      </div>
    </section>
  );
}
