import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchReportsList } from '../api/reportApi.js';
import { SeverityBadge, StatusBadge } from '../components/IssueBadges.jsx';
import { IssueMap } from '../components/IssueMap.jsx';
import { EMPTY_FILTERS, ReportFilterBar } from '../components/ReportFilterBar.jsx';
import { UpvoteButton } from '../components/UpvoteButton.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { ISSUE_TYPE_LABELS } from '../utils/issueTokens.js';

export function HomePage() {
  const { user } = useAuth();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [reports, setReports] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState('');

  useEffect(() => {
    document.title = 'Live Issue Map | PotholeMap';
  }, []);

  useEffect(() => {
    let active = true;
    setListLoading(true);
    setListError('');

    fetchReportsList({ page, limit: 20, ...filters })
      .then((data) => {
        if (active) {
          setReports(data.reports || []);
          setPagination(data.pagination || { page: 1, limit: 20, total: 0, totalPages: 0 });
        }
      })
      .catch((err) => {
        if (active) {
          setListError(err.message || 'Unable to load report list.');
        }
      })
      .finally(() => {
        if (active) {
          setListLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [page, filters]);

  const handleApplyFilters = (nextFilters) => {
    setPage(1);
    setFilters(nextFilters);
  };

  const handleResetFilters = () => {
    setPage(1);
    setFilters(EMPTY_FILTERS);
  };

  const handleUpvoteUpdated = (reportId, nextUpvotes) => {
    setReports((prev) =>
      prev.map((item) => (item._id === reportId ? { ...item, upvotes: nextUpvotes } : item))
    );
  };

  return (
    <div className="space-y-12">
      {/* Centered Frosted Dark Hero */}
      <section aria-labelledby="hero-heading" className="pt-4 sm:pt-8 space-y-10">
        <div className="max-w-3xl mx-auto text-center space-y-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-pill text-xs font-medium text-accent-bright">
            <span aria-hidden="true" className="w-2 h-2 rounded-full bg-accent-soft" />
            <span>Crowdsourced Civic Infrastructure Tracking</span>
          </div>

          <h1
            id="hero-heading"
            className="text-4xl sm:text-5xl lg:text-6xl font-light tracking-[-0.03em] text-white leading-[1.08]"
          >
            Pin road hazards.
            <br />
            <span className="font-bold text-white">Track real repairs.</span>
          </h1>

          <p className="text-base sm:text-lg text-ink-secondary leading-relaxed max-w-2xl mx-auto">
            Photograph potholes, broken streetlights, open manholes, and waterlogging on a live
            geospatial map—and follow every report from submission to verified completion photo.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {user?.role === 'admin' ? (
              <Link
                to="/admin"
                className="inline-flex items-center justify-center min-h-[48px] px-6 py-2.5 rounded-full btn-glow text-sm font-semibold transition-all"
              >
                Open Admin Console
              </Link>
            ) : (
              <Link
                to={user?.role === 'citizen' ? '/submit' : '/login'}
                state={user ? undefined : { from: { pathname: '/submit' } }}
                className="inline-flex items-center justify-center min-h-[48px] px-6 py-2.5 rounded-full btn-glow text-sm font-semibold transition-all"
              >
                Report an Issue
              </Link>
            )}

            <a
              href="#live-map-section"
              className="inline-flex items-center justify-center min-h-[48px] px-6 py-2.5 rounded-full glass-pill text-sm font-medium transition-colors"
            >
              Explore Map
            </a>
          </div>
        </div>

        {/* Bento Capability Highlights (grounded strictly in real v1 features) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="glass-card rounded-bento p-5 space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-accent-bright">
              Geospatial Deduplication
            </p>
            <h2 className="text-base font-semibold text-white">25 m Nearby Check</h2>
            <p className="text-sm text-ink-secondary leading-relaxed">
              MongoDB <code className="text-ink-subtle">$geoNear</code> checks active issues nearby
              before upload so citizens can upvote instead of duplicating.
            </p>
          </div>

          <div className="glass-card rounded-bento p-5 space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-accent-bright">
              Direct Cloud Media
            </p>
            <h2 className="text-base font-semibold text-white">Signed 5 MB Photo Verification</h2>
            <p className="text-sm text-ink-secondary leading-relaxed">
              Photos upload directly from your browser to Cloudinary and are verified server-side
              for format, folder, and byte limits.
            </p>
          </div>

          <div className="glass-card rounded-bento p-5 space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-accent-bright">
              Public Accountability
            </p>
            <h2 className="text-base font-semibold text-white">Before &amp; After Proof</h2>
            <p className="text-sm text-ink-secondary leading-relaxed">
              Every marker pairs shape, icon, and text labels for accessibility, while resolved
              reports support admin completion photos.
            </p>
          </div>
        </div>
      </section>

      {/* Live Map + Integrated Filter Bar */}
      <section
        id="live-map-section"
        aria-labelledby="map-heading"
        className="space-y-4 scroll-mt-20"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="map-heading" className="text-2xl font-bold tracking-[-0.02em] text-white">
              Live Road Issues Map
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Pan or zoom to inspect reported issues. Filters apply to both the map and the list
              below.
            </p>
          </div>
        </div>

        <ReportFilterBar
          filters={filters}
          onApply={handleApplyFilters}
          onReset={handleResetFilters}
          heading="Filter map & list"
        />

        <IssueMap filters={filters} />
      </section>

      {/* Bento Reports List */}
      <section aria-labelledby="recent-list-heading" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="recent-list-heading" className="text-xl font-bold tracking-[-0.02em] text-white">
            Reports Feed{' '}
            <span className="text-sm font-medium text-ink-secondary">({pagination.total})</span>
          </h2>
          <span className="text-xs text-ink-secondary">
            Keyboard &amp; screen-reader accessible view synced with map filters
          </span>
        </div>

        {listLoading && (
          <div
            role="status"
            aria-live="polite"
            className="glass-panel rounded-bento p-6 text-sm text-ink-secondary"
          >
            Loading reports…
          </div>
        )}

        {listError && (
          <div
            role="alert"
            className="rounded-bento glass-panel border-rose-400/40 p-4 text-sm text-rose-200 font-medium"
          >
            {listError}
          </div>
        )}

        {!listLoading && !listError && reports.length === 0 && (
          <div className="glass-panel rounded-bento p-6 text-sm text-ink-secondary">
            No road issues match the current filters.
          </div>
        )}

        {!listLoading && !listError && reports.length > 0 && (
          <>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reports.map((report) => {
                const issueLabel = ISSUE_TYPE_LABELS[report.issueType] || report.issueType;
                const areaLabel = report.areaName || 'Unknown area';

                return (
                  <li
                    key={report._id}
                    className="glass-card rounded-bento p-5 flex flex-col justify-between gap-4 hover:border-white/[0.22] transition-colors"
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-base font-semibold text-white">{issueLabel}</h3>
                        <span className="text-xs text-ink-secondary">
                          {new Date(report.createdAt).toLocaleDateString()}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <StatusBadge status={report.status} />
                        <SeverityBadge severity={report.severity} />
                      </div>

                      <p className="text-sm text-ink-secondary">
                        Locality:{' '}
                        <strong className="text-ink-subtle font-medium">{areaLabel}</strong>
                        {report.city ? `, ${report.city}` : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/[0.08]">
                      <Link
                        to={`/reports/${report._id}`}
                        className="inline-flex items-center min-h-[40px] text-sm font-semibold text-accent-bright hover:text-white underline underline-offset-4 transition-colors"
                      >
                        View details &rarr;
                      </Link>
                      <UpvoteButton report={report} onUpdated={handleUpvoteUpdated} />
                    </div>
                  </li>
                );
              })}
            </ul>

            {pagination.totalPages > 1 && (
              <nav
                aria-label="Reports pagination"
                className="flex flex-wrap items-center justify-between gap-3 pt-2"
              >
                <span className="text-sm text-ink-secondary">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="min-h-[42px] px-4 py-2 rounded-full glass-pill text-sm font-medium disabled:opacity-45 transition-colors"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="min-h-[42px] px-4 py-2 rounded-full glass-pill text-sm font-medium disabled:opacity-45 transition-colors"
                  >
                    Next
                  </button>
                </div>
              </nav>
            )}
          </>
        )}
      </section>
    </div>
  );
}
