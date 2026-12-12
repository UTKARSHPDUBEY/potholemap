import { Navbar } from './Navbar.jsx';

export function Layout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-surface text-ink">
      <Navbar />
      <main id="main-content" tabIndex={-1} className="flex-1 max-w-5xl w-full mx-auto px-4 py-8">
        {children}
      </main>
      <footer className="border-t border-border-subtle bg-white/70 py-4 px-4 text-sm text-ink-muted">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <span>PotholeMap — Civic Road Issue Tracker</span>
          <span>Phase 3: Admin Dashboard, Filters &amp; Upvotes</span>
        </div>
      </footer>
    </div>
  );
}
