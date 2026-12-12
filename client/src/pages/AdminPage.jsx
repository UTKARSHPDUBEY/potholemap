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
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Admin Dashboard</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Monitor road issue statistics, update repair statuses, upload completion photos, and
            remove spam.
          </p>
        </div>
      </header>

      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className="px-4 py-3 rounded-md bg-status-resolvedBg border border-status-resolvedBorder text-sm font-semibold text-status-resolvedText"
        >
          {statusMessage}
        </div>
      )}

      {/* Stat Cards Section */}
      <section aria-labelledby="stats-heading" className="space-y-4">
        <h2 id="stats-heading" className="text-lg font-bold text-ink">
          Report Summary {filters.area ? `(Area: ${filters.area})` : ''}
        </h2>

        {statsLoading && (
          <div
            role="status"
            aria-live="polite"
            className="bg-white border border-border-subtle rounded-card p-6 text-sm text-ink-muted"
          >
            Loading summary statistics…
          </div>
        )}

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
              <div className="bg-white border border-status-openBorder rounded-card p-4 shadow-sm">
                <p className="text-xs font-bold uppercase tracking-wide text-status-openText">
                  Open Issues
                </p>
                <p className="mt-2 text-3xl font-bold text-ink">{stats.countsByStatus.open}</p>
              </div>

              <div className="bg-white border border-status-progressBorder rounded-card p-4 shadow-sm">
                <p className="text-xs font-bold uppercase tracking-wide text-navy">In Progress</p>
                <p className="mt-2 text-3xl font-bold text-ink">
                  {stats.countsByStatus.in_progress}
                </p>
              </div>

              <div className="bg-white border border-status-resolvedBorder rounded-card p-4 shadow-sm">
                <p className="text-xs font-bold uppercase tracking-wide text-status-resolvedText">
                  Resolved
                </p>
                <p className="mt-2 text-3xl font-bold text-ink">{stats.countsByStatus.resolved}</p>
              </div>

              <div className="bg-white border border-border-subtle rounded-card p-4 shadow-sm">
                <p className="text-xs font-bold uppercase tracking-wide text-ink-muted">
                  This Month / Total
                </p>
                <p className="mt-2 text-3xl font-bold text-ink">
                  {stats.thisMonth}{' '}
                  <span className="text-base font-medium text-ink-muted">/ {stats.total}</span>
                </p>
              </div>
            </div>

            <div className="bg-white border border-border-subtle rounded-card p-4 shadow-sm">
              <h3 className="text-sm font-bold text-ink">Top Reported Localities</h3>
              {stats.topAreas.length === 0 ? (
                <p className="mt-2 text-sm text-ink-muted">No localized areas recorded yet.</p>
              ) : (
                <ul className="mt-2 flex flex-wrap gap-2">
                  {stats.topAreas.map((item) => (
                    <li
                      key={item.areaName}
                      className="px-3 py-1 rounded-full bg-surface border border-border-subtle text-xs font-semibold text-ink"
                    >
                      {item.areaName}: {item.count}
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
          <h2 id="queue-heading" className="text-lg font-bold text-ink">
            Report Management Queue ({pagination.total})
          </h2>
        </div>

        {listLoading && (
          <div
            role="status"
            aria-live="polite"
            className="bg-white border border-border-subtle rounded-card p-6 text-sm text-ink-muted"
          >
            Loading reports queue…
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
                <tbody className="divide-y divide-border-subtle">
                  {reports.map((report) => {
                    const issueLabel = ISSUE_TYPE_LABELS[report.issueType] || report.issueType;
                    const areaLabel = report.areaName || 'Unknown area';

                    return (
                      <tr key={report._id} className="hover:bg-surface/60">
                        <th
                          scope="row"
                          className="px-4 py-3 font-semibold text-ink whitespace-nowrap"
                        >
                          <Link
                            to={`/reports/${report._id}`}
                            className="text-action underline underline-offset-2"
                          >
                            {issueLabel}
                          </Link>
                        </th>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <StatusBadge status={report.status} />
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <SeverityBadge severity={report.severity} />
                        </td>
                        <td className="px-4 py-3 text-ink-muted">
                          {areaLabel}
                          {report.city ? `, ${report.city}` : ''}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <img
                              src={report.photoUrl}
                              alt={`${issueLabel} at ${areaLabel}`}
                              className="w-12 h-12 object-cover rounded border border-border-subtle"
                            />
                            {report.completionPhotoUrl && (
                              <img
                                src={report.completionPhotoUrl}
                                alt={`Completion repair for ${issueLabel}`}
                                className="w-12 h-12 object-cover rounded border border-status-resolvedBorder"
                              />
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-ink-muted whitespace-nowrap">
                          {report.submittedBy?.name || 'Citizen'}
                          <div className="text-xs">
                            {new Date(report.createdAt).toLocaleDateString()}
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingReport(report)}
                              className="min-h-[40px] px-3 py-1.5 rounded-md bg-action text-white text-xs font-semibold hover:bg-action-hover"
                            >
                              Update Status
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingReport(report)}
                              className="min-h-[40px] px-3 py-1.5 rounded-md border border-status-openBorder bg-white text-xs font-semibold text-status-openText hover:bg-status-openBg"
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
