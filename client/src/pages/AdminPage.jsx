import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchReportsList, fetchReportStats } from '../api/reportApi.js';
import { AdminDeleteModal } from '../components/AdminDeleteModal.jsx';
import { AdminStatusModal } from '../components/AdminStatusModal.jsx';
import { SeverityBadge, StatusBadge } from '../components/IssueBadges.jsx';
import { LocationSourceBadge } from '../components/LocationSourceBadge.jsx';
import { EMPTY_FILTERS, ReportFilterBar } from '../components/ReportFilterBar.jsx';
import { ReportThumbnail } from '../components/ReportThumbnail.jsx';
import { ISSUE_TYPE_LABELS } from '../utils/issueTokens.js';

function StatsSkeleton() {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="space-y-4">
      <span className="sr-only">Loading dashboard statistics…</span>
      <div
        aria-hidden="true"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse motion-reduce:animate-none"
      >
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="bg-white border border-border-subtle rounded-card p-5 shadow-sm space-y-3"
          >
            <div className="h-3.5 w-24 bg-slate-200 rounded" />
            <div className="h-8 w-16 bg-slate-200 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}

function TableSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="bg-white border border-border-subtle rounded-card p-5 shadow-sm space-y-3 animate-pulse motion-reduce:animate-none"
    >
      <span className="sr-only">Loading report management queue…</span>
      {[1, 2, 3, 4].map((i) => (
        <div key={i} aria-hidden="true" className="h-12 w-full bg-slate-200 rounded" />
      ))}
    </div>
  );
}

export function AdminPage() {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);

  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState('');

  const [reports, setReports] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState('');

  const [editingReport, setEditingReport] = useState(null);
  const [deletingReport, setDeletingReport] = useState(null);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    document.title = 'Admin Dashboard | PotholeMap';
  }, []);

  const loadStats = useCallback(async (areaFilter) => {
    setStatsLoading(true);
    setStatsError('');
    try {
      const data = await fetchReportStats({ area: areaFilter });
      setStats(data.stats);
    } catch (err) {
      setStatsError(err.message || 'Unable to load dashboard statistics.');
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const loadReports = useCallback(async (currentPage, currentFilters) => {
    setListLoading(true);
    setListError('');
    try {
      const data = await fetchReportsList({
        page: currentPage,
        limit: 20,
        ...currentFilters,
      });
      setReports(data.reports || []);
      setPagination(data.pagination || { page: 1, limit: 20, total: 0, totalPages: 0 });
    } catch (err) {
      setListError(err.message || 'Unable to load reports queue.');
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats(filters.area);
  }, [filters.area, loadStats]);

  useEffect(() => {
    loadReports(page, filters);
  }, [page, filters, loadReports]);

  const handleApplyFilters = (nextFilters) => {
    setPage(1);
    setFilters(nextFilters);
  };

  const handleResetFilters = () => {
    setPage(1);
    setFilters(EMPTY_FILTERS);
  };

  const handleStatusSaved = (updatedReport) => {
    setReports((prev) =>
      prev.map((item) => (item._id === updatedReport._id ? updatedReport : item))
    );
    setStatusMessage(`Updated report status to ${updatedReport.status.replace('_', ' ')}.`);
    loadStats(filters.area);
  };

  const handleReportDeleted = (deletedId) => {
    const remainingOnPage = reports.filter((item) => item._id !== deletedId);
    setReports(remainingOnPage);
    setStatusMessage('Deleted report from queue.');
    loadStats(filters.area);
    if (remainingOnPage.length === 0 && page > 1) {
      setPage((prev) => prev - 1);
    } else {
      loadReports(page, filters);
    }
  };

  const maxAreaCount = stats?.topAreas?.[0]?.count || 1;

  return (
    <div className="space-y-6">
      <header className="bg-white border border-border-subtle rounded-card p-5 md:p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-ink">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Monitor road issue statistics, update repair statuses, upload completion photos, and
            remove spam.
          </p>
        </div>
        <Link
          to="/"
          className="inline-flex items-center min-h-[44px] px-4 py-2 rounded-md border border-border-strong bg-white text-sm font-semibold text-ink hover:bg-surface"
        >
          View Public Map
        </Link>
      </header>

      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className="px-4 py-3 rounded-card bg-status-resolvedBg border border-status-resolvedBorder text-sm font-semibold text-status-resolvedText flex items-center gap-2"
        >
          <span aria-hidden="true">✓</span>
          <span>{statusMessage}</span>
        </div>
      )}

      {/* KPI Stat Cards */}
      <section aria-labelledby="stats-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="stats-heading" className="text-lg font-bold text-ink">
            Report Summary {filters.area ? `· Area: "${filters.area}"` : ''}
          </h2>
        </div>

        {statsLoading && <StatsSkeleton />}

        {statsError && (
          <div
            role="alert"
            className="bg-status-openBg border border-status-openBorder rounded-card p-4 text-sm text-status-openText font-medium"
          >
            {statsError}
          </div>
        )}

        {!statsLoading && !statsError && stats && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-border-subtle border-l-4 border-l-[#B91C1C] rounded-card p-5 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-status-openText">
                    Open Issues
                  </p>
                  <span
                    aria-hidden="true"
                    className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-status-openBg text-status-openText text-xs font-bold"
                  >
                    !
                  </span>
                </div>
                <p className="mt-2 text-3xl font-bold text-ink tabular-nums">
                  {stats.countsByStatus.open}
                </p>
              </div>

              <div className="bg-white border border-border-subtle border-l-4 border-l-[#D97706] rounded-card p-5 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-navy">In Progress</p>
                  <span
                    aria-hidden="true"
                    className="inline-flex items-center justify-center w-6 h-6 rounded bg-status-progressBg text-navy text-xs font-bold"
                  >
                    ◷
                  </span>
                </div>
                <p className="mt-2 text-3xl font-bold text-ink tabular-nums">
                  {stats.countsByStatus.in_progress}
                </p>
              </div>

              <div className="bg-white border border-border-subtle border-l-4 border-l-[#15803D] rounded-card p-5 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-status-resolvedText">
                    Resolved
                  </p>
                  <span
                    aria-hidden="true"
                    className="inline-flex items-center justify-center w-6 h-6 rounded bg-status-resolvedBg text-status-resolvedText text-xs font-bold"
                  >
                    ✓
                  </span>
                </div>
                <p className="mt-2 text-3xl font-bold text-ink tabular-nums">
                  {stats.countsByStatus.resolved}
                </p>
              </div>

              <div className="bg-white border border-border-subtle border-l-4 border-l-action rounded-card p-5 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-action">
                    This Month / Total
                  </p>
                  <span
                    aria-hidden="true"
                    className="inline-flex items-center justify-center w-6 h-6 rounded bg-action/10 text-action text-xs font-bold"
                  >
                    #
                  </span>
                </div>
                <p className="mt-2 text-3xl font-bold text-ink tabular-nums">
                  {stats.thisMonth}{' '}
                  <span className="text-base font-medium text-ink-muted">/ {stats.total}</span>
                </p>
              </div>
            </div>

            <div className="bg-white border border-border-subtle rounded-card p-5 shadow-sm">
              <h3 className="text-sm font-bold text-ink">Top Reported Localities</h3>
              {stats.topAreas.length === 0 ? (
                <p className="mt-2 text-sm text-ink-muted">No localized areas recorded yet.</p>
              ) : (
                <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  {stats.topAreas.map((item) => {
                    const widthPct = Math.max(12, Math.round((item.count / maxAreaCount) * 100));
                    return (
                      <li
                        key={item.areaName}
                        className="p-3 rounded-md bg-surface border border-border-subtle space-y-2"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-xs font-semibold text-ink truncate">
                            {item.areaName}
                          </span>
                          <span className="text-xs font-bold text-navy tabular-nums">
                            {item.count}
                          </span>
                        </div>
                        <div
                          aria-hidden="true"
                          className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden"
                        >
                          <div
                            className="h-full rounded-full bg-action"
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Filters */}
      <ReportFilterBar
        filters={filters}
        onApply={handleApplyFilters}
        onReset={handleResetFilters}
        heading="Filter queue & stats"
        summaryPill={
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-surface border border-border-subtle text-xs font-semibold text-ink tabular-nums">
            {listLoading ? 'Loading…' : `${pagination.total} queued`}
          </span>
        }
      />

      {/* Manageable Report Queue */}
      <section aria-labelledby="queue-heading" className="space-y-4">
        <h2 id="queue-heading" className="text-lg font-bold text-ink">
          Report Management Queue{' '}
          <span className="text-ink-muted font-semibold tabular-nums">({pagination.total})</span>
        </h2>

        {listLoading && <TableSkeleton />}

        {listError && (
          <div
            role="alert"
            className="bg-status-openBg border border-status-openBorder rounded-card p-4 text-sm text-status-openText font-medium"
          >
            {listError}
          </div>
        )}

        {!listLoading && !listError && reports.length === 0 && (
          <div className="bg-white border border-border-subtle rounded-card p-6 text-center text-sm text-ink-muted shadow-sm">
            No reports match the selected filters.
          </div>
        )}

        {!listLoading && !listError && reports.length > 0 && (
          <>
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="admin-table-caption"
              className="overflow-x-auto bg-white border border-border-subtle rounded-card shadow-sm"
            >
              <table className="w-full text-left border-collapse text-sm">
                <caption
                  id="admin-table-caption"
                  className="text-left px-4 py-3 font-semibold text-ink border-b border-border-subtle bg-surface"
                >
                  Submitted road issue reports
                </caption>
                <thead className="bg-surface text-xs uppercase text-ink-muted border-b border-border-subtle">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Issue
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Status
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Severity
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Locality
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Photos (Before / After)
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Reporter
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {reports.map((report) => {
                    const issueLabel = ISSUE_TYPE_LABELS[report.issueType] || report.issueType;
                    const areaLabel = report.areaName || 'Unknown area';

                    return (
                      <tr key={report._id} className="hover:bg-surface/70 transition-colors">
                        <th
                          scope="row"
                          className="px-4 py-3.5 font-semibold text-ink whitespace-nowrap"
                        >
                          <Link
                            to={`/reports/${report._id}`}
                            className="text-action underline underline-offset-2"
                          >
                            {issueLabel}
                          </Link>
                        </th>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <StatusBadge status={report.status} />
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <SeverityBadge severity={report.severity} />
                        </td>
                        <td className="px-4 py-3.5 space-y-1">
                          <div className="text-ink font-medium">
                            {areaLabel}
                            {report.city ? `, ${report.city}` : ''}
                          </div>
                          <LocationSourceBadge source={report.locationSource} />
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <div className="w-16 shrink-0">
                              <ReportThumbnail
                                src={report.photoUrl}
                                alt={`${issueLabel} at ${areaLabel}`}
                                aspectClass="aspect-video"
                                className="rounded border border-border-subtle"
                              />
                            </div>
                            {report.completionPhotoUrl && (
                              <div className="w-16 shrink-0">
                                <ReportThumbnail
                                  src={report.completionPhotoUrl}
                                  alt={`Completion repair for ${issueLabel}`}
                                  aspectClass="aspect-video"
                                  className="rounded border-2 border-status-resolvedBorder"
                                />
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-ink-muted whitespace-nowrap">
                          <div className="font-medium text-ink">
                            {report.submittedBy?.name || 'Citizen'}
                          </div>
                          <div className="text-xs tabular-nums">
                            {new Date(report.createdAt).toLocaleDateString()}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingReport(report)}
                              className="min-h-[40px] px-3 py-1.5 rounded-md bg-action text-white text-xs font-semibold hover:bg-action-hover transition-colors"
                            >
                              Update Status
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingReport(report)}
                              className="min-h-[40px] px-3 py-1.5 rounded-md border border-status-openBorder bg-white text-xs font-semibold text-status-openText hover:bg-status-openBg transition-colors"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {pagination.totalPages > 1 && (
              <nav
                aria-label="Admin queue pagination"
                className="flex flex-wrap items-center justify-between gap-3 bg-white border border-border-subtle rounded-card px-4 py-3 shadow-sm"
              >
                <span className="text-sm text-ink-muted tabular-nums">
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

      <AdminStatusModal
        report={editingReport}
        onClose={() => setEditingReport(null)}
        onSaved={handleStatusSaved}
      />

      <AdminDeleteModal
        report={deletingReport}
        onClose={() => setDeletingReport(null)}
        onDeleted={handleReportDeleted}
      />
    </div>
  );
}
