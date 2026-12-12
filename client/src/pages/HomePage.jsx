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
    <div className="space-y-8">
      <section aria-labelledby="map-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 id="map-heading" className="text-2xl font-bold text-ink">
              Live Road Issues Map
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Browse and filter reported potholes, broken streetlights, open manholes, and
              waterlogging.
            </p>
          </div>

          {user?.role === 'citizen' && (
            <Link
              to="/submit"
              className="inline-flex items-center justify-center min-h-[48px] px-5 py-2.5 rounded-md bg-action text-white font-semibold hover:bg-action-hover"
            >
              Report an Issue
            </Link>
          )}

          {!user && (
            <Link
              to="/login"
              state={{ from: { pathname: '/submit' } }}
              className="inline-flex items-center justify-center min-h-[48px] px-5 py-2.5 rounded-md bg-action text-white font-semibold hover:bg-action-hover"
            >
              Sign In to Report
            </Link>
          )}
        </div>

        <ReportFilterBar
          filters={filters}
          onApply={handleApplyFilters}
          onReset={handleResetFilters}
          heading="Filter map & list"
        />

        <IssueMap filters={filters} />
      </section>

      <section aria-labelledby="recent-list-heading" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="recent-list-heading" className="text-xl font-bold text-ink">
            Reports List ({pagination.total})
          </h2>
          <span className="text-xs text-ink-muted">
            Keyboard &amp; screen-reader accessible view synced with filters
          </span>
        </div>

        {listLoading && (
          <div
            role="status"
            aria-live="polite"
            className="bg-white border border-border-subtle rounded-card p-6 text-sm text-ink-muted"
          >
            Loading reports…
          </div>
        )}

        {listError && (
          <div
            role="alert"
            className="bg-status-openBg border border-status-openBorder rounded-card p-4 text-sm text-status-openText font-medium"
          >
            {listError}
          </div>
        )}

        {!listLoading && !listError && reports.length === 0 && (
          <div className="bg-white border border-border-subtle rounded-card p-6 text-sm text-ink-muted">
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
                    className="bg-white border border-border-subtle rounded-card p-4 shadow-sm flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-base font-bold text-ink">{issueLabel}</h3>
                        <span className="text-xs text-ink-muted">
                          {new Date(report.createdAt).toLocaleDateString()}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <StatusBadge status={report.status} />
                        <SeverityBadge severity={report.severity} />
                      </div>

                      <p className="text-sm text-ink-muted">
                        Location: <strong className="text-ink">{areaLabel}</strong>
                        {report.city ? `, ${report.city}` : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-border-subtle">
                      <Link
                        to={`/reports/${report._id}`}
                        className="inline-flex items-center min-h-[40px] text-sm font-semibold text-action underline underline-offset-2"
                      >
                        View report details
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
                <span className="text-sm text-ink-muted">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="min-h-[44px] px-4 py-2 rounded-md border border-border-strong bg-white text-sm font-semibold text-ink hover:bg-surface disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="min-h-[44px] px-4 py-2 rounded-md border border-border-strong bg-white text-sm font-semibold text-ink hover:bg-surface disabled:opacity-50"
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
