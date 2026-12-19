import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Navbar } from './Navbar.jsx';

export function Layout({ children }) {
  const { user } = useAuth();

  return (
    <div className="min-h-screen flex flex-col obsidian-canvas text-ink">
      <Navbar />

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10"
      >
        {children}
      </main>

      <footer className="border-t border-white/[0.08] bg-[#06060A]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-3 gap-8 text-sm">
          <div className="space-y-2.5">
            <p className="font-semibold text-white tracking-[-0.02em]">
              Pothole<span className="text-accent-soft font-bold">Map</span>
            </p>
            <p className="text-ink-secondary leading-relaxed max-w-xs">
              Crowdsourced civic road issue reporting with geospatial duplicate checks, direct cloud
              photo verification, and public repair accountability.
            </p>
          </div>

          <div className="space-y-2.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              Explore
            </h2>
            <ul className="space-y-1.5 text-ink-secondary">
              <li>
                <Link to="/" className="hover:text-white transition-colors">
                  Live Issue Map
                </Link>
              </li>
              <li>
                <Link
                  to={user?.role === 'citizen' ? '/submit' : '/login'}
                  className="hover:text-white transition-colors"
                >
                  Report a Road Issue
                </Link>
              </li>
              {!user && (
                <li>
                  <Link to="/register" className="hover:text-white transition-colors">
                    Create Citizen Account
                  </Link>
                </li>
              )}
              {user?.role === 'admin' && (
                <li>
                  <Link to="/admin" className="hover:text-white transition-colors">
                    Admin Console
                  </Link>
                </li>
              )}
            </ul>
          </div>

          <div className="space-y-2.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              Accountability Loop
            </h2>
            <ul className="space-y-1.5 text-ink-secondary">
              <li>1. Citizen pins GPS or manual location + photo</li>
              <li>2. Nearby 25 m duplicate check prevents clutter</li>
              <li>3. Admin resolves with verified completion photo</li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/[0.06] py-4 px-4 sm:px-6 text-xs text-ink-secondary">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <span>PotholeMap — City-Agnostic Road Issue Tracker</span>
            <span>Map data &copy; OpenStreetMap contributors</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
