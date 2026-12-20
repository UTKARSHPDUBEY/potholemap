import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Navbar } from './Navbar.jsx';

export function Layout({ children }) {
  const { user } = useAuth();

  return (
    <div className="relative min-h-screen flex flex-col text-ink">
      {/* Fixed ambient light field & masked grid at z-0 behind z-10 content */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        {/* Perspective/architectural grid */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255, 255, 255, 0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 255, 255, 0.06) 1px, transparent 1px)',
            backgroundSize: '52px 52px',
            maskImage: 'radial-gradient(ellipse at center, black 35%, transparent 80%)',
            WebkitMaskImage: 'radial-gradient(ellipse at center, black 35%, transparent 80%)',
          }}
        />
        {/* Hero center spotlight behind CTAs & top of map */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 60% 42% at 50% 24%, rgba(168, 85, 247, 0.42), rgba(99, 102, 241, 0.22) 40%, rgba(15, 10, 35, 0) 75%)',
          }}
        />
        {/* Left violet orb behind the 3 bento cards */}
        <div
          className="absolute top-[28%] -left-24 w-[540px] h-[540px] rounded-full blur-[120px]"
          style={{ background: 'rgba(139, 92, 246, 0.3)' }}
        />
        {/* Right indigo + cyan orb behind the map frame & lower sections */}
        <div
          className="absolute bottom-[-8%] -right-24 w-[620px] h-[620px] rounded-full blur-[130px]"
          style={{
            background:
              'radial-gradient(circle, rgba(79, 70, 229, 0.28) 0%, rgba(56, 189, 248, 0.14) 55%, transparent 80%)',
          }}
        />
      </div>

      <div className="relative z-10 flex-1 flex flex-col">
        <Navbar />

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10"
        >
          {children}
        </main>

        <footer className="border-t border-white/[0.1] bg-[#050509]/55 backdrop-blur-xl">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-3 gap-8 text-sm">
            <div className="space-y-2.5">
              <p className="font-semibold text-white tracking-[-0.02em]">
                Pothole<span className="text-accent-soft font-bold">Map</span>
              </p>
              <p className="text-ink-secondary leading-relaxed max-w-xs">
                Crowdsourced civic road issue reporting with geospatial duplicate checks, direct
                cloud photo verification, and public repair accountability.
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
    </div>
  );
}
