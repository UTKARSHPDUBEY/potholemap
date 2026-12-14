import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Navbar } from './Navbar.jsx';

export function Layout({ children }) {
  const { user } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-surface text-ink">
      <Navbar />
      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 max-w-6xl w-full mx-auto px-4 py-6 md:py-8"
      >
        {children}
      </main>
      <footer className="border-t border-border-subtle bg-white py-5 px-4 text-sm text-ink-muted">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-ink">PotholeMap</span>
            <span aria-hidden="true">·</span>
            <span>Crowdsourced Civic Road Issue Tracker</span>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
            <Link to="/" className="text-action hover:underline underline-offset-2">
              Live Map
            </Link>
            {user?.role === 'citizen' ? (
              <Link to="/submit" className="text-action hover:underline underline-offset-2">
                Report an Issue
              </Link>
            ) : !user ? (
              <Link to="/login" className="text-action hover:underline underline-offset-2">
                Sign In
              </Link>
            ) : null}
            <span>Map data &copy; OpenStreetMap contributors</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
