import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchReportsList, fetchReportStats } from '../api/reportApi.js';
import { AdminDeleteModal } from '../components/AdminDeleteModal.jsx';
import { AdminStatusModal } from '../components/AdminStatusModal.jsx';
import { SeverityBadge, StatusBadge } from '../components/IssueBadges.jsx';
import { EMPTY_FILTERS, ReportFilterBar } from '../components/ReportFilterBar.jsx';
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

  return (
    <div className="space-y-8">
      <header className="space-y-1.5">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent-violet/15 border border-accent-soft/35 text-xs font-semibold text-accent-bright">
          <span>Admin Accountability Console</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-white">
          Operations &amp; Repair Queue
        </h1>
        <p className="text-sm text-ink-secondary">
          Monitor aggregated issue metrics, update repair lifecycles, attach verified completion
          photos, and remove spam.
        </p>
      </header>

      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className="px-4 py-3 rounded-card bg-emerald-500/15 border border-emerald-400/40 text-sm font-semibold text-emerald-200"
        >
          {statusMessage}
        </div>
      )}

      {/* Bento Metric Cards */}
      <section aria-labelledby="stats-heading" className="space-y-4">
        <h2 id="stats-heading" className="text-lg font-bold tracking-[-0.01em] text-white">
          Report Summary{' '}
          {filters.area ? <span className="text-accent-bright">(Area: {filters.area})</span> : ''}
        </h2>

        {statsLoading && (
          <div
            role="status"
            aria-live="polite"
            className="bento-card rounded-bento p-6 text-sm text-ink-secondary"
          >
            Loading summary statistics…
          </div>
        )}

        {statsError && (
          <div
            role="alert"
            className="rounded-bento bg-rose-500/15 border border-rose-400/40 p-4 text-sm text-rose-200 font-medium"
          >
            {statsError}
          </div>
        )}

        {!statsLoading && !statsError && stats && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bento-card rounded-bento p-5 border-rose-400/30">
                <p className="text-xs font-semibold uppercase tracking-wider text-rose-200">
                  Open Issues
                </p>
                <p className="mt-2 text-3xl font-bold text-white">{stats.countsByStatus.open}</p>
              </div>

              <div className="bento-card rounded-bento p-5 border-amber-400/30">
                <p className="text-xs font-semibold uppercase tracking-wider text-amber-200">
                  In Progress
                </p>
                <p className="mt-2 text-3xl font-bold text-white">
                  {stats.countsByStatus.in_progress}
                </p>
              </div>

              <div className="bento-card rounded-bento p-5 border-emerald-400/30">
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
                  Resolved
                </p>
                <p className="mt-2 text-3xl font-bold text-white">
                  {stats.countsByStatus.resolved}
                </p>
              </div>

              <div className="bento-card rounded-bento p-5 border-accent-soft/35">
                <p className="text-xs font-semibold uppercase tracking-wider text-accent-bright">
                  This Month / Total
                </p>
                <p className="mt-2 text-3xl font-bold text-white">
                  {stats.thisMonth}{' '}
                  <span className="text-base font-medium text-ink-secondary">/ {stats.total}</span>
                </p>
              </div>
            </div>

            <div className="bento-card rounded-bento p-5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Top Reported Localities
              </h3>
              {stats.topAreas.length === 0 ? (
                <p className="mt-2 text-sm text-ink-secondary">No localized areas recorded yet.</p>
              ) : (
                <ul className="mt-3 flex flex-wrap gap-2">
                  {stats.topAreas.map((item) => (
                    <li
                      key={item.areaName}
                      className="px-3.5 py-1.5 rounded-full bg-white/[0.05] border border-white/[0.1] text-xs font-semibold text-ink-subtle"
                    >
                      {item.areaName}: <span className="text-white">{item.count}</span>
                    </li>
                  ))}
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
          <h2 id="queue-heading" className="text-lg font-bold tracking-[-0.01em] text-white">
            Report Management Queue{' '}
            <span className="text-sm font-medium text-ink-secondary">({pagination.total})</span>
          </h2>
        </div>

        {listLoading && (
          <div
            role="status"
            aria-live="polite"
            className="bento-card rounded-bento p-6 text-sm text-ink-secondary"
          >
            Loading reports queue…
          </div>
        )}

        {listError && (
          <div
            role="alert"
            className="rounded-bento bg-rose-500/15 border border-rose-400/40 p-4 text-sm text-rose-200 font-medium"
          >
            {listError}
          </div>
        )}

        {!listLoading && !listError && reports.length === 0 && (
          <div className="bento-card rounded-bento p-6 text-sm text-ink-secondary">
            No reports match the selected filters.
          </div>
        )}

        {!listLoading && !listError && reports.length > 0 && (
          <>
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="admin-table-caption"
              className="overflow-x-auto bento-card rounded-bento"
            >
              <table className="w-full text-left border-collapse text-sm">
                <caption
                  id="admin-table-caption"
                  className="text-left px-5 py-3.5 font-semibold text-white border-b border-white/[0.08] bg-white/[0.02]"
                >
                  Submitted road issue reports
                </caption>
                <thead className="bg-white/[0.03] text-xs uppercase tracking-wider text-ink-secondary border-b border-white/[0.08]">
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
                      Photos
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Reporter
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {reports.map((report) => {
                    const issueLabel = ISSUE_TYPE_LABELS[report.issueType] || report.issueType;
                    const areaLabel = report.areaName || 'Unknown area';

                    return (
                      <tr key={report._id} className="hover:bg-white/[0.03] transition-colors">
                        <th
                          scope="row"
                          className="px-4 py-3.5 font-semibold text-white whitespace-nowrap"
                        >
                          <Link
                            to={`/reports/${report._id}`}
                            className="text-accent-bright underline underline-offset-4 hover:text-white"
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
                        <td className="px-4 py-3.5 text-ink-secondary">
                          {areaLabel}
                          {report.city ? `, ${report.city}` : ''}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <img
                              src={report.photoUrl}
                              alt={`${issueLabel} at ${areaLabel}`}
                              className="w-12 h-12 object-cover rounded-lg border border-white/[0.12] bg-obsidian"
                            />
                            {report.completionPhotoUrl && (
                              <img
                                src={report.completionPhotoUrl}
                                alt={`Completion repair for ${issueLabel}`}
                                className="w-12 h-12 object-cover rounded-lg border border-emerald-400/50 bg-obsidian"
                              />
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-ink-secondary whitespace-nowrap">
                          <span className="text-ink-subtle font-medium">
                            {report.submittedBy?.name || 'Citizen'}
                          </span>
                          <div className="text-xs">
                            {new Date(report.createdAt).toLocaleDateString()}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingReport(report)}
                              className="min-h-[38px] px-3.5 py-1.5 rounded-full btn-primary-pill text-xs font-semibold transition-all"
                            >
                              Update Status
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingReport(report)}
                              className="min-h-[38px] px-3.5 py-1.5 rounded-full border border-rose-400/45 bg-rose-500/15 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 transition-colors"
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
                    className="min-h-[42px] px-4 py-2 rounded-full btn-secondary-pill text-sm font-medium disabled:opacity-45 transition-colors"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="min-h-[42px] px-4 py-2 rounded-full btn-secondary-pill text-sm font-medium disabled:opacity-45 transition-colors"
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
