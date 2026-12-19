import { MapPinIcon } from './Icons.jsx';
import { Navbar } from './Navbar.jsx';

export function Layout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-transparent text-ink">
      <Navbar />
      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8"
      >
        {children}
      </main>
      <footer
        data-surface="dark"
        className="border-t border-slate-800 bg-navy text-slate-300 py-6 px-4 sm:px-6 lg:px-8 text-sm"
      >
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-action text-white">
              <MapPinIcon className="w-4 h-4" />
            </span>
            <span className="font-semibold text-white">PotholeMap</span>
            <span className="text-slate-400">· Civic Road Issue Accountability</span>
          </div>
          <span className="text-xs text-slate-300">
            Map data &copy; OpenStreetMap contributors · WCAG 2.1 AA accessible interface
          </span>
        </div>
      </footer>
    </div>
  );
}
