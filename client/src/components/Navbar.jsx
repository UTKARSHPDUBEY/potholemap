import { useId, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export function Navbar() {
  const { user, loading, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const menuId = useId();
  const navigate = useNavigate();

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await logout();
      setMenuOpen(false);
      navigate('/login');
    } finally {
      setSigningOut(false);
    }
  };

  const navLinkClass = ({ isActive }) =>
    [
      'inline-flex items-center min-h-[44px] px-3 py-2 rounded-md text-sm font-medium transition-colors',
      isActive
        ? 'bg-white text-navy font-semibold underline decoration-2 underline-offset-4'
        : 'text-white/90 hover:bg-white/15 hover:text-white',
    ].join(' ');

  return (
    <header data-surface="dark" className="bg-navy text-white border-b border-white/15">
      <a
        href="#main-content"
        className="visually-hidden focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-white focus:text-navy focus:px-4 focus:py-2 focus:rounded-md focus:font-semibold focus:shadow-lg"
      >
        Skip to main content
      </a>

      <div className="max-w-5xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 min-h-[44px] text-lg font-bold tracking-tight text-white"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="w-6 h-6 shrink-0 text-amber-400"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 21s-6-5.33-6-10a6 6 0 1 1 12 0c0 4.67-6 10-6 10Z"
            />
            <circle cx="12" cy="11" r="2" fill="currentColor" />
          </svg>
          <span>PotholeMap</span>
        </Link>

        <button
          type="button"
          className="md:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-3 py-2 rounded-md border border-white/30 text-sm font-medium text-white hover:bg-white/15"
          aria-expanded={menuOpen}
          aria-controls={menuId}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? 'Close' : 'Menu'}
        </button>

        <nav
          id={menuId}
          aria-label="Primary"
          className={`${menuOpen ? 'flex' : 'hidden'} md:flex w-full md:w-auto flex-col md:flex-row md:items-center gap-2 pt-2 md:pt-0 border-t md:border-t-0 border-white/15`}
        >
          <ul className="flex flex-col md:flex-row md:items-center gap-1 md:gap-2">
            <li>
              <NavLink to="/" end className={navLinkClass} onClick={() => setMenuOpen(false)}>
                Live Map
              </NavLink>
            </li>

            {!loading && user?.role === 'citizen' && (
              <li>
                <NavLink to="/submit" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                  Report Issue
                </NavLink>
              </li>
            )}

            {!loading && !user && (
              <>
                <li>
                  <NavLink to="/login" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                    Sign In
                  </NavLink>
                </li>
                <li>
                  <NavLink
                    to="/register"
                    className={navLinkClass}
                    onClick={() => setMenuOpen(false)}
                  >
                    Register
                  </NavLink>
                </li>
              </>
            )}

            {!loading && user && (
              <>
                <li>
                  <NavLink
                    to="/account"
                    className={navLinkClass}
                    onClick={() => setMenuOpen(false)}
                  >
                    Account
                  </NavLink>
                </li>

                {user.role === 'admin' && (
                  <li>
                    <NavLink
                      to="/admin"
                      className={navLinkClass}
                      onClick={() => setMenuOpen(false)}
                    >
                      Admin
                    </NavLink>
                  </li>
                )}
              </>
            )}
          </ul>

          {!loading && user && (
            <div className="flex flex-wrap items-center gap-2 md:ml-2 md:pl-3 md:border-l md:border-white/20">
              <span className="text-sm text-white/90">
                {user.name}{' '}
                <span className="inline-block ml-1 px-2 py-0.5 rounded bg-white/15 text-xs font-semibold uppercase tracking-wide text-amber-300">
                  {user.role}
                </span>
              </span>
              <button
                type="button"
                onClick={handleLogout}
                disabled={signingOut}
                className="inline-flex items-center min-h-[44px] px-3 py-2 rounded-md border border-white/40 text-sm font-medium text-white hover:bg-white/15 disabled:opacity-60"
              >
                {signingOut ? 'Signing out…' : 'Sign Out'}
              </button>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
