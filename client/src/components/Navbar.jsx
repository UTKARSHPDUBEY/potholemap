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
      'inline-flex items-center min-h-[40px] px-3.5 py-1.5 rounded-full text-sm font-medium transition-colors',
      isActive
        ? 'bg-white/[0.11] text-white border border-white/[0.14] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
        : 'text-ink-secondary hover:text-white hover:bg-white/[0.06]',
    ].join(' ');

  return (
    <header className="sticky top-0 z-40 bg-obsidian/75 backdrop-blur-xl border-b border-white/[0.08]">
      <a
        href="#main-content"
        className="visually-hidden focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:px-4 focus:py-2 focus:text-sm focus:font-semibold btn-primary-pill"
      >
        Skip to main content
      </a>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 min-h-[44px] text-base font-semibold tracking-tight text-white"
        >
          <span
            aria-hidden="true"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-accent-violet to-accent-indigo shadow-glow border border-white/20"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 text-white" fill="none">
              <path
                d="M12 21s-6-5.33-6-10a6 6 0 1 1 12 0c0 4.67-6 10-6 10Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="12" cy="11" r="2" fill="currentColor" />
            </svg>
          </span>
          <span className="tracking-[-0.02em]">
            Pothole<span className="text-accent-soft font-bold">Map</span>
          </span>
        </Link>

        <button
          type="button"
          className="md:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-4 py-2 rounded-full btn-secondary-pill text-sm font-medium"
          aria-expanded={menuOpen}
          aria-controls={menuId}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? 'Close' : 'Menu'}
        </button>

        <nav
          id={menuId}
          aria-label="Primary"
          className={`${menuOpen ? 'flex' : 'hidden'} md:flex w-full md:w-auto flex-col md:flex-row md:items-center gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-white/[0.08]`}
        >
          <ul className="flex flex-col md:flex-row md:items-center gap-1.5">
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

            {!loading && user && (
              <li>
                <NavLink to="/account" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                  Account
                </NavLink>
              </li>
            )}

            {!loading && user?.role === 'admin' && (
              <li>
                <NavLink to="/admin" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                  Admin Console
                </NavLink>
              </li>
            )}
          </ul>

          {!loading && !user && (
            <div className="flex flex-wrap items-center gap-2 md:ml-2">
              <NavLink
                to="/login"
                onClick={() => setMenuOpen(false)}
                className="inline-flex items-center justify-center min-h-[40px] px-4 py-1.5 rounded-full text-sm font-medium btn-secondary-pill transition-colors"
              >
                Sign In
              </NavLink>
              <NavLink
                to="/register"
                onClick={() => setMenuOpen(false)}
                className="inline-flex items-center justify-center min-h-[40px] px-4 py-1.5 rounded-full text-sm font-semibold btn-primary-pill transition-all"
              >
                Sign Up
              </NavLink>
            </div>
          )}

          {!loading && user && (
            <div className="flex flex-wrap items-center gap-2.5 md:ml-2 md:pl-3 md:border-l md:border-white/[0.1]">
              <span className="text-sm text-ink-subtle flex items-center gap-2">
                <span className="truncate max-w-[140px]">{user.name}</span>
                <span className="inline-block px-2 py-0.5 rounded-full bg-accent-violet/20 border border-accent-soft/35 text-[11px] font-semibold uppercase tracking-wider text-accent-bright">
                  {user.role}
                </span>
              </span>
              <button
                type="button"
                onClick={handleLogout}
                disabled={signingOut}
                className="inline-flex items-center min-h-[40px] px-4 py-1.5 rounded-full btn-secondary-pill text-sm font-medium disabled:opacity-60 transition-colors"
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
