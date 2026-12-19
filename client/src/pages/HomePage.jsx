import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchReportsList } from '../api/reportApi.js';
import { MapPinIcon, PlusIcon } from '../components/Icons.jsx';
import { SeverityBadge, StatusBadge } from '../components/IssueBadges.jsx';
import { IssueMap } from '../components/IssueMap.jsx';
import { LocationSourceBadge } from '../components/LocationSourceBadge.jsx';
import { EMPTY_FILTERS, ReportFilterBar } from '../components/ReportFilterBar.jsx';
import { ReportThumbnail } from '../components/ReportThumbnail.jsx';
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
    document.title = 'Issue Map | PotholeMap';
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
    <div className="space-y-6 sm:space-y-8">
      {/* Compact Civic Hero Banner */}
      <section
        aria-labelledby="map-heading"
        className="bg-white/90 backdrop-blur-sm border border-border-subtle rounded-panel p-5 sm:p-6 shadow-card"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-action-soft border border-[#BFDBFE] text-xs font-bold text-[#1E40AF]">
              <MapPinIcon className="w-3.5 h-3.5" />
              <span>Public Infrastructure Tracker</span>
              <span className="text-ink-subtle">·</span>
              <span className="tabular-nums">{pagination.total} reports logged</span>
            </div>
            <h1
              id="map-heading"
              className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink"
            >
              Live Road Issues Map
            </h1>
            <p className="text-sm sm:text-base text-ink-muted">
              Track potholes, broken streetlights, open manholes, and waterlogging from citizen
              report to verified repair.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {user?.role === 'citizen' && (
              <Link
                to="/submit"
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-2.5 rounded-xl bg-cta text-white text-sm font-semibold hover:bg-cta-hover transition-colors shadow-sm"
              >
                <PlusIcon className="w-4 h-4 shrink-0" />
                <span>Report an Issue</span>
              </Link>
            )}

            {user?.role === 'admin' && (
              <Link
                to="/admin"
                className="inline-flex items-center justify-center min-h-[48px] px-5 py-2.5 rounded-xl bg-action text-white text-sm font-semibold hover:bg-action-hover transition-colors shadow-sm"
              >
                Open Admin Console
              </Link>
            )}

            {!user && (
              <Link
                to="/login"
                state={{ from: { pathname: '/submit' } }}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-2.5 rounded-xl bg-action text-white text-sm font-semibold hover:bg-action-hover transition-colors shadow-sm"
              >
                <PlusIcon className="w-4 h-4 shrink-0" />
                <span>Sign In to Report</span>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Shared Map + List Filter Bar */}
      <ReportFilterBar
        filters={filters}
        onApply={handleApplyFilters}
        onReset={handleResetFilters}
        heading="Filter map & feed"
      />

      {/* Responsive Split View: Interactive Map + Accessible Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 lg:sticky lg:top-24">
          <IssueMap filters={filters} />
        </div>

        <section aria-labelledby="recent-list-heading" className="lg:col-span-5 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
            <h2 id="recent-list-heading" className="text-lg font-extrabold text-ink">
              Issue Feed{' '}
              <span className="text-sm font-semibold text-ink-muted tabular-nums">
                ({pagination.total})
              </span>
            </h2>
            <span className="text-xs text-ink-muted">Accessible list synced with filters</span>
          </div>

          {listLoading && (
            <div
              role="status"
              aria-live="polite"
              className="bg-white border border-border-subtle rounded-panel p-6 text-sm text-ink-muted shadow-card flex items-center gap-3"
            >
              <span
                aria-hidden="true"
                className="w-4 h-4 rounded-full border-2 border-action border-t-transparent animate-spin"
              />
              <span>Loading road issue reports…</span>
            </div>
          )}

          {listError && (
            <div
              role="alert"
              className="bg-status-openBg border border-status-openBorder rounded-panel p-4 text-sm text-status-openText font-medium"
            >
              {listError}
            </div>
          )}

          {!listLoading && !listError && reports.length === 0 && (
            <div className="bg-white border border-border-subtle rounded-panel p-8 text-center space-y-2 shadow-card">
              <p className="text-base font-bold text-ink">No matching reports</p>
              <p className="text-sm text-ink-muted">
                No road issues match your active filters. Try clearing a filter or zooming out on
                the map.
              </p>
            </div>
          )}

          {!listLoading && !listError && reports.length > 0 && (
            <>
              <ul className="space-y-4">
                {reports.map((report) => {
                  const issueLabel = ISSUE_TYPE_LABELS[report.issueType] || report.issueType;
                  const areaLabel = report.areaName || 'Unknown area';

                  return (
                    <li
                      key={report._id}
                      className="group bg-white border border-border-subtle rounded-panel overflow-hidden shadow-card hover:border-[#BFDBFE] transition-all flex flex-col"
                    >
                      <Link
                        to={`/reports/${report._id}`}
                        className="block focus-visible:outline-offset-[-3px]"
                      >
                        <ReportThumbnail
                          src={report.photoUrl}
                          alt={`${issueLabel} at ${areaLabel}`}
                          aspectClass="aspect-[16/9]"
                        />
                      </Link>

                      <div className="p-4 sm:p-5 space-y-3 flex-1 flex flex-col justify-between">
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-base font-bold text-ink">
                              <Link
                                to={`/reports/${report._id}`}
                                className="hover:text-action transition-colors"
                              >
                                {issueLabel}
                              </Link>
                            </h3>
                            <span className="text-xs font-medium text-ink-muted tabular-nums">
                              {new Date(report.createdAt).toLocaleDateString()}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <StatusBadge status={report.status} />
                            <SeverityBadge severity={report.severity} />
                            <LocationSourceBadge source={report.locationSource} />
                          </div>

                          <p className="text-sm text-ink-muted">
                            <strong className="text-ink font-semibold">{areaLabel}</strong>
                            {report.city ? `, ${report.city}` : ''}
                          </p>

                          {report.description && (
                            <p className="text-sm text-ink-muted line-clamp-2">
                              {report.description}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border-subtle">
                          <Link
                            to={`/reports/${report._id}`}
                            className="inline-flex items-center min-h-[40px] text-sm font-semibold text-action hover:text-action-hover underline underline-offset-2"
                          >
                            View details &rarr;
                          </Link>
                          <UpvoteButton report={report} onUpdated={handleUpvoteUpdated} />
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {pagination.totalPages > 1 && (
                <nav
                  aria-label="Reports pagination"
                  className="flex flex-wrap items-center justify-between gap-3 pt-2 bg-white border border-border-subtle rounded-card px-4 py-3 shadow-sm"
                >
                  <span className="text-sm font-medium text-ink-muted tabular-nums">
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="min-h-[44px] px-4 py-2 rounded-xl border border-border-strong bg-white text-sm font-semibold text-ink hover:bg-surface disabled:opacity-50 cursor-pointer"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={page >= pagination.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                      className="min-h-[44px] px-4 py-2 rounded-xl border border-border-strong bg-white text-sm font-semibold text-ink hover:bg-surface disabled:opacity-50 cursor-pointer"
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
    </div>
  );
}
