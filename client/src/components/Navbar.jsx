import { useId, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { CloseIcon, MapPinIcon, MenuIcon, PlusIcon } from './Icons.jsx';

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
      'inline-flex items-center min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap',
      isActive
        ? 'bg-action-soft text-action border border-[#BFDBFE]'
        : 'text-ink-muted hover:text-ink hover:bg-surface',
    ].join(' ');

  return (
    <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-border-subtle/80">
      <a
        href="#main-content"
        className="visually-hidden focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-navy focus:text-white focus:px-4 focus:py-2.5 focus:rounded-xl focus:font-semibold focus:shadow-glass"
      >
        Skip to main content
      </a>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 min-h-[44px] text-lg font-extrabold tracking-tight text-ink"
        >
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-action text-white shadow-sm">
            <MapPinIcon className="w-5 h-5" />
          </span>
          <span className="flex items-baseline gap-1.5">
            <span>PotholeMap</span>
            <span className="hidden sm:inline-block text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-surface text-ink-muted border border-border-subtle">
              Civic
            </span>
          </span>
        </Link>

        <button
          type="button"
          className="md:hidden inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-3.5 py-2 rounded-xl border border-border-strong bg-white text-sm font-semibold text-ink hover:bg-surface"
          aria-expanded={menuOpen}
          aria-controls={menuId}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? <CloseIcon className="w-4 h-4" /> : <MenuIcon className="w-4 h-4" />}
          <span>{menuOpen ? 'Close' : 'Menu'}</span>
        </button>

        <nav
          id={menuId}
          aria-label="Primary"
          className={`${menuOpen ? 'flex' : 'hidden'} md:flex w-full md:w-auto flex-col md:flex-row md:items-center gap-2 pt-3 md:pt-0 border-t md:border-t-0 border-border-subtle`}
        >
          <ul className="flex flex-col md:flex-row md:items-center gap-1.5">
            <li>
              <NavLink to="/" end className={navLinkClass} onClick={() => setMenuOpen(false)}>
                Live Map
              </NavLink>
            </li>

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
                      Admin Console
                    </NavLink>
                  </li>
                )}
              </>
            )}
          </ul>

          {!loading && user?.role === 'citizen' && (
            <Link
              to="/submit"
              onClick={() => setMenuOpen(false)}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-cta text-white text-sm font-semibold shadow-sm hover:bg-cta-hover transition-colors whitespace-nowrap"
            >
              <PlusIcon className="w-4 h-4 shrink-0" />
              <span>Report Issue</span>
            </Link>
          )}

          {!loading && user && (
            <div className="flex flex-wrap items-center gap-2.5 md:ml-1 md:pl-3 md:border-l md:border-border-subtle">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-surface border border-border-subtle text-sm">
                <span className="font-semibold text-ink max-w-[140px] truncate">{user.name}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wide ${
                    user.role === 'admin'
                      ? 'bg-navy text-white'
                      : 'bg-action-soft text-[#1E40AF] border border-[#BFDBFE]'
                  }`}
                >
                  {user.role}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                disabled={signingOut}
                className="inline-flex items-center justify-center min-h-[44px] px-3.5 py-2 rounded-xl border border-border-strong bg-white text-sm font-semibold text-ink hover:bg-surface disabled:opacity-60 transition-colors cursor-pointer"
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
