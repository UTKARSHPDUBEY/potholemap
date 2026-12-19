import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchReportsList, fetchReportStats } from '../api/reportApi.js';
import { AdminDeleteModal } from '../components/AdminDeleteModal.jsx';
import { AdminStatusModal } from '../components/AdminStatusModal.jsx';
import { AlertCircleIcon, CheckCircleIcon, ClockIcon, LayersIcon } from '../components/Icons.jsx';
import { SeverityBadge, StatusBadge } from '../components/IssueBadges.jsx';
import { EMPTY_FILTERS, ReportFilterBar } from '../components/ReportFilterBar.jsx';
import { ReportThumbnail } from '../components/ReportThumbnail.jsx';
import { ISSUE_TYPE_LABELS } from '../utils/issueTokens.js';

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
    document.title = 'Admin Console | PotholeMap';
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

  const topAreaMax = stats?.topAreas?.[0]?.count || 1;

  return (
    <div className="space-y-8">
      <header className="bg-white/90 backdrop-blur-sm border border-border-subtle rounded-panel p-5 sm:p-6 shadow-card flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-navy text-white text-[11px] font-bold uppercase tracking-wider mb-2">
            Admin Console
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">Road Issue Operations</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Monitor area metrics, transition repair statuses, attach completion photos, and remove
            spam.
          </p>
        </div>

        <Link
          to="/"
          className="inline-flex items-center min-h-[44px] px-4 py-2 rounded-xl border border-border-strong bg-white text-sm font-semibold text-ink hover:bg-surface transition-colors"
        >
          View Public Map
        </Link>
      </header>

      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className="px-4 py-3 rounded-xl bg-status-resolvedBg border border-status-resolvedBorder text-sm font-semibold text-status-resolvedText flex items-center gap-2"
        >
          <CheckCircleIcon className="w-4 h-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* KPI Stat Cards */}
      <section aria-labelledby="stats-heading" className="space-y-4">
        <h2 id="stats-heading" className="text-lg font-extrabold text-ink">
          Summary Metrics{' '}
          {filters.area && (
            <span className="text-sm font-semibold text-action">(Area: {filters.area})</span>
          )}
        </h2>

        {statsLoading && (
          <div
            role="status"
            aria-live="polite"
            className="bg-white border border-border-subtle rounded-panel p-6 text-sm text-ink-muted shadow-card"
          >
            Loading summary statistics…
          </div>
        )}

        {statsError && (
          <div
            role="alert"
            className="bg-status-openBg border border-status-openBorder rounded-panel p-4 text-sm text-status-openText font-medium"
          >
            {statsError}
          </div>
        )}

        {!statsLoading && !statsError && stats && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-border-subtle rounded-panel p-5 shadow-card flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-status-openText">
                    Open Issues
                  </p>
                  <p className="mt-2 text-3xl font-extrabold text-ink tabular-nums">
                    {stats.countsByStatus.open}
                  </p>
                </div>
                <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-status-openBg text-status-openText border border-status-openBorder">
                  <AlertCircleIcon className="w-5 h-5" />
                </span>
              </div>

              <div className="bg-white border border-border-subtle rounded-panel p-5 shadow-card flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-status-progressText">
                    In Progress
                  </p>
                  <p className="mt-2 text-3xl font-extrabold text-ink tabular-nums">
                    {stats.countsByStatus.in_progress}
                  </p>
                </div>
                <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-status-progressBg text-status-progressText border border-status-progressBorder">
                  <ClockIcon className="w-5 h-5" />
                </span>
              </div>

              <div className="bg-white border border-border-subtle rounded-panel p-5 shadow-card flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-status-resolvedText">
                    Resolved
                  </p>
                  <p className="mt-2 text-3xl font-extrabold text-ink tabular-nums">
                    {stats.countsByStatus.resolved}
                  </p>
                </div>
                <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-status-resolvedBg text-status-resolvedText border border-status-resolvedBorder">
                  <CheckCircleIcon className="w-5 h-5" />
                </span>
              </div>

              <div className="bg-white border border-border-subtle rounded-panel p-5 shadow-card flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-ink-muted">
                    This Month / Total
                  </p>
                  <p className="mt-2 text-3xl font-extrabold text-ink tabular-nums">
                    {stats.thisMonth}{' '}
                    <span className="text-base font-semibold text-ink-muted">/ {stats.total}</span>
                  </p>
                </div>
                <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-action-soft text-action border border-[#BFDBFE]">
                  <LayersIcon className="w-5 h-5" />
                </span>
              </div>
            </div>

            <div className="bg-white border border-border-subtle rounded-panel p-5 shadow-card">
              <h3 className="text-sm font-bold text-ink">Top Reported Localities</h3>
              {stats.topAreas.length === 0 ? (
                <p className="mt-2 text-sm text-ink-muted">No localized areas recorded yet.</p>
              ) : (
                <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {stats.topAreas.map((item) => {
                    const widthPct = Math.max(12, Math.round((item.count / topAreaMax) * 100));
                    return (
                      <li
                        key={item.areaName}
                        className="p-3 rounded-xl bg-surface/70 border border-border-subtle space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-bold text-ink">
                          <span className="truncate">{item.areaName}</span>
                          <span className="tabular-nums text-action">{item.count}</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-border-subtle overflow-hidden">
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
      />

      {/* Manageable Report Queue */}
      <section aria-labelledby="queue-heading" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="queue-heading" className="text-lg font-extrabold text-ink">
            Report Management Queue{' '}
            <span className="text-sm font-semibold text-ink-muted tabular-nums">
              ({pagination.total})
            </span>
          </h2>
        </div>

        {listLoading && (
          <div
            role="status"
            aria-live="polite"
            className="bg-white border border-border-subtle rounded-panel p-6 text-sm text-ink-muted shadow-card"
          >
            Loading reports queue…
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
          <div className="bg-white border border-border-subtle rounded-panel p-8 text-center text-sm text-ink-muted shadow-card">
            No reports match the selected filters.
          </div>
        )}

        {!listLoading && !listError && reports.length > 0 && (
          <>
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="admin-table-caption"
              className="overflow-x-auto bg-white border border-border-subtle rounded-panel shadow-card"
            >
              <table className="w-full text-left border-collapse text-sm">
                <caption
                  id="admin-table-caption"
                  className="text-left px-5 py-3.5 font-bold text-ink border-b border-border-subtle bg-surface/70"
                >
                  Submitted road issue reports
                </caption>
                <thead className="bg-surface text-xs uppercase tracking-wider text-ink-muted border-b border-border-subtle">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-bold">
                      Issue
                    </th>
                    <th scope="col" className="px-4 py-3 font-bold">
                      Status
                    </th>
                    <th scope="col" className="px-4 py-3 font-bold">
                      Severity
                    </th>
                    <th scope="col" className="px-4 py-3 font-bold">
                      Locality
                    </th>
                    <th scope="col" className="px-4 py-3 font-bold">
                      Photos
                    </th>
                    <th scope="col" className="px-4 py-3 font-bold">
                      Reporter
                    </th>
                    <th scope="col" className="px-4 py-3 font-bold">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {reports.map((report) => {
                    const issueLabel = ISSUE_TYPE_LABELS[report.issueType] || report.issueType;
                    const areaLabel = report.areaName || 'Unknown area';

                    return (
                      <tr key={report._id} className="hover:bg-action-soft/30 transition-colors">
                        <th
                          scope="row"
                          className="px-4 py-3.5 font-bold text-ink whitespace-nowrap"
                        >
                          <Link
                            to={`/reports/${report._id}`}
                            className="text-action hover:text-action-hover underline underline-offset-2"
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
                        <td className="px-4 py-3.5 text-ink-muted">
                          <span className="font-medium text-ink">{areaLabel}</span>
                          {report.city ? `, ${report.city}` : ''}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <div className="w-12 h-12 rounded-lg overflow-hidden border border-border-subtle shrink-0">
                              <ReportThumbnail
                                src={report.photoUrl}
                                alt={`${issueLabel} at ${areaLabel}`}
                                aspectClass="h-full w-full"
                              />
                            </div>
                            {report.completionPhotoUrl && (
                              <div className="w-12 h-12 rounded-lg overflow-hidden border border-status-resolvedBorder shrink-0">
                                <ReportThumbnail
                                  src={report.completionPhotoUrl}
                                  alt={`Completion repair for ${issueLabel}`}
                                  aspectClass="h-full w-full"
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
                              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-action text-white text-xs font-semibold hover:bg-action-hover transition-colors shadow-sm cursor-pointer"
                            >
                              Update Status
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingReport(report)}
                              className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-status-openBorder bg-white text-xs font-semibold text-status-openText hover:bg-status-openBg transition-colors cursor-pointer"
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
