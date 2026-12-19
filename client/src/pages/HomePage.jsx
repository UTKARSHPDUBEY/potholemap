import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchReportsList } from '../api/reportApi.js';
import { SeverityBadge, StatusBadge } from '../components/IssueBadges.jsx';
import { IssueMap } from '../components/IssueMap.jsx';
import { LocationSourceBadge } from '../components/LocationSourceBadge.jsx';
import { EMPTY_FILTERS, ReportFilterBar } from '../components/ReportFilterBar.jsx';
import { ReportThumbnail } from '../components/ReportThumbnail.jsx';
import { UpvoteButton } from '../components/UpvoteButton.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { ISSUE_TYPE_LABELS } from '../utils/issueTokens.js';

function ReportFeedSkeleton() {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="space-y-3">
      <span className="sr-only">Loading road issue reports…</span>
      {[1, 2, 3].map((item) => (
        <div
          key={item}
          aria-hidden="true"
          className="bg-white border border-border-subtle rounded-card overflow-hidden shadow-sm animate-pulse motion-reduce:animate-none"
        >
          <div className="aspect-video w-full bg-slate-200" />
          <div className="p-4 space-y-3">
            <div className="flex justify-between gap-2">
              <div className="h-5 w-32 bg-slate-200 rounded" />
              <div className="h-4 w-20 bg-slate-200 rounded" />
            </div>
            <div className="flex gap-2">
              <div className="h-6 w-20 bg-slate-200 rounded-full" />
              <div className="h-6 w-20 bg-slate-200 rounded-md" />
            </div>
            <div className="h-4 w-3/4 bg-slate-200 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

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
    <div className="space-y-6">
      {/* Hero Header Card */}
      <section
        aria-labelledby="map-heading"
        className="bg-white border border-border-subtle rounded-card p-5 md:p-6 shadow-sm flex flex-wrap items-center justify-between gap-4"
      >
        <div className="max-w-2xl space-y-1">
          <h1 id="map-heading" className="text-2xl md:text-3xl font-bold tracking-tight text-ink">
            Live Road Issues Map
          </h1>
          <p className="text-sm text-ink-muted">
            Spot, filter, and upvote reported potholes, broken streetlights, open manholes, and
            waterlogging with verified completion tracking.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {user?.role === 'citizen' && (
            <Link
              to="/submit"
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-2.5 rounded-md bg-action text-white font-semibold hover:bg-action-hover shadow-sm transition-colors"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
              >
                <path strokeLinecap="round" d="M10 4v12M4 10h12" />
              </svg>
              <span>Report an Issue</span>
            </Link>
          )}

          {user?.role === 'admin' && (
            <Link
              to="/admin"
              className="inline-flex items-center justify-center min-h-[48px] px-5 py-2.5 rounded-md bg-navy text-white font-semibold hover:bg-navy/90 shadow-sm transition-colors"
            >
              Open Admin Dashboard
            </Link>
          )}

          {!user && (
            <Link
              to="/login"
              state={{ from: { pathname: '/submit' } }}
              className="inline-flex items-center justify-center min-h-[48px] px-5 py-2.5 rounded-md bg-action text-white font-semibold hover:bg-action-hover shadow-sm transition-colors"
            >
              Sign In to Report
            </Link>
          )}
        </div>
      </section>

      {/* Shared Filters */}
      <ReportFilterBar
        filters={filters}
        onApply={handleApplyFilters}
        onReset={handleResetFilters}
        heading="Filter map & feed"
        summaryPill={
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-surface border border-border-subtle text-xs font-semibold text-ink tabular-nums">
            {listLoading
              ? 'Loading…'
              : `${pagination.total} total match${pagination.total === 1 ? '' : 'es'}`}
          </span>
        }
      />

      {/* Responsive Desktop Split View: Map + Scrollable Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 lg:sticky lg:top-4">
          <IssueMap filters={filters} />
        </div>

        <section aria-labelledby="recent-list-heading" className="lg:col-span-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-border-subtle rounded-card px-4 py-3 shadow-sm">
            <h2 id="recent-list-heading" className="text-base font-bold text-ink">
              Issue Feed{' '}
              <span className="text-ink-muted font-semibold tabular-nums">
                ({pagination.total})
              </span>
            </h2>
            <span className="text-xs text-ink-muted">Accessible list synced with filters</span>
          </div>

          {listLoading && <ReportFeedSkeleton />}

          {listError && (
            <div
              role="alert"
              className="bg-status-openBg border border-status-openBorder rounded-card p-4 text-sm text-status-openText font-medium"
            >
              {listError}
            </div>
          )}

          {!listLoading && !listError && reports.length === 0 && (
            <div className="bg-white border border-border-subtle rounded-card p-6 text-center space-y-2 shadow-sm">
              <p className="text-sm font-semibold text-ink">No matching reports</p>
              <p className="text-xs text-ink-muted">
                Try clearing one or more filters to view all reported road issues.
              </p>
            </div>
          )}

          {!listLoading && !listError && reports.length > 0 && (
            <div className="space-y-4">
              <ul className="space-y-4 lg:max-h-[540px] lg:overflow-y-auto lg:pr-1">
                {reports.map((report) => {
                  const issueLabel = ISSUE_TYPE_LABELS[report.issueType] || report.issueType;
                  const areaLabel = report.areaName || 'Unknown area';

                  return (
                    <li
                      key={report._id}
                      className="bg-white border border-border-subtle rounded-card overflow-hidden shadow-sm hover:border-border-strong transition-colors"
                    >
                      <Link to={`/reports/${report._id}`} className="block">
                        <ReportThumbnail
                          src={report.photoUrl}
                          alt={`${issueLabel} reported at ${areaLabel}`}
                          aspectClass="aspect-video"
                          className="border-b border-border-subtle"
                        />
                      </Link>

                      <div className="p-4 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <h3 className="text-base font-bold text-ink">
                            <Link
                              to={`/reports/${report._id}`}
                              className="hover:text-action hover:underline underline-offset-2"
                            >
                              {issueLabel}
                            </Link>
                          </h3>
                          <time
                            dateTime={report.createdAt}
                            className="text-xs font-medium text-ink-muted tabular-nums"
                          >
                            {new Date(report.createdAt).toLocaleDateString()}
                          </time>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={report.status} />
                          <SeverityBadge severity={report.severity} />
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-sm min-w-0">
                          <p className="text-ink-muted truncate min-w-0">
                            <span className="font-semibold text-ink">{areaLabel}</span>
                            {report.city ? `, ${report.city}` : ''}
                          </p>
                          <LocationSourceBadge source={report.locationSource} />
                        </div>

                        {report.description && (
                          <p className="text-xs text-ink-muted line-clamp-2">
                            {report.description}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border-subtle">
                          <Link
                            to={`/reports/${report._id}`}
                            className="inline-flex items-center min-h-[40px] text-sm font-semibold text-action underline underline-offset-2"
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
                  className="flex flex-wrap items-center justify-between gap-3 bg-white border border-border-subtle rounded-card px-4 py-3 shadow-sm"
                >
                  <span className="text-xs font-semibold text-ink-muted tabular-nums">
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-md border border-border-strong bg-white text-xs font-semibold text-ink hover:bg-surface disabled:opacity-50"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={page >= pagination.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-md border border-border-strong bg-white text-xs font-semibold text-ink hover:bg-surface disabled:opacity-50"
                    >
                      Next
                    </button>
                  </div>
                </nav>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
