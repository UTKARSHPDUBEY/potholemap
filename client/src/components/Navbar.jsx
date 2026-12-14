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
      'inline-flex items-center min-h-[44px] px-3.5 py-2 rounded-md text-sm font-medium transition-colors',
      isActive
        ? 'bg-white text-navy font-semibold shadow-sm underline decoration-2 underline-offset-4'
        : 'text-white/90 hover:bg-white/15 hover:text-white',
    ].join(' ');

  return (
    <header data-surface="dark" className="bg-navy text-white border-b border-white/15 shadow-sm">
      <a
        href="#main-content"
        className="visually-hidden focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-white focus:text-navy focus:px-4 focus:py-2 focus:rounded-md focus:font-semibold focus:shadow-lg"
      >
        Skip to main content
      </a>

      <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <Link to="/" className="inline-flex items-center gap-2.5 min-h-[44px] text-white group">
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-white/10 border border-white/20 shrink-0 group-hover:bg-white/15 transition-colors">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="w-5 h-5 text-amber-300"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 20s-5.5-4.8-5.5-9a5.5 5.5 0 1 1 11 0c0 4.2-5.5 9-5.5 9Z"
              />
              <circle cx="12" cy="11" r="1.8" fill="currentColor" />
              <path strokeLinecap="round" d="M4 21h16" />
            </svg>
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-lg font-bold tracking-tight">PotholeMap</span>
            <span className="hidden sm:block text-[11px] font-medium text-white/75">
              Civic Road Accountability
            </span>
          </span>
        </Link>

        <button
          type="button"
          className="md:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-3.5 py-2 rounded-md border border-white/30 text-sm font-semibold text-white hover:bg-white/15"
          aria-expanded={menuOpen}
          aria-controls={menuId}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? 'Close' : 'Menu'}
        </button>

        <nav
          id={menuId}
          aria-label="Primary"
          className={`${menuOpen ? 'flex' : 'hidden'} md:flex w-full md:w-auto flex-col md:flex-row md:items-center gap-2 pt-3 md:pt-0 border-t md:border-t-0 border-white/15`}
        >
          <ul className="flex flex-col md:flex-row md:items-center gap-1 md:gap-1.5">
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
            <div className="flex flex-wrap items-center gap-2.5 md:ml-2 md:pl-3 md:border-l md:border-white/20">
              <div className="inline-flex items-center gap-2 text-sm text-white/95">
                <span className="font-medium truncate max-w-[140px]">{user.name}</span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 border border-white/25 text-xs font-semibold uppercase tracking-wide text-amber-300">
                  <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-amber-300" />
                  {user.role}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                disabled={signingOut}
                className="inline-flex items-center min-h-[44px] px-3.5 py-2 rounded-md border border-white/40 text-sm font-semibold text-white hover:bg-white/15 disabled:opacity-60 transition-colors"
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
