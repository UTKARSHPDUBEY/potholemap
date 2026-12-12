import { useEffect, useId, useState } from 'react';
import { ISSUE_TYPE_OPTIONS, SEVERITY_META, STATUS_META } from '../utils/issueTokens.js';

export const EMPTY_FILTERS = {
  area: '',
  issueType: '',
  status: '',
  severity: '',
};

export function ReportFilterBar({ filters, onApply, onReset, heading = 'Filter reports' }) {
  const [draft, setDraft] = useState(filters);
  const headingId = useId();
  const areaId = useId();
  const typeId = useId();
  const statusId = useId();
  const severityId = useId();

  useEffect(() => {
    setDraft(filters);
  }, [filters]);

  const handleSelectChange = (field) => (event) => {
    const next = { ...draft, [field]: event.target.value };
    setDraft(next);
    onApply(next);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onApply(draft);
  };

  const handleReset = () => {
    setDraft(EMPTY_FILTERS);
    onReset();
  };

  const hasActiveFilters = Boolean(
    filters.area || filters.issueType || filters.status || filters.severity
  );

  return (
    <search className="bg-white border border-border-subtle rounded-card p-4 shadow-sm">
      <form onSubmit={handleSubmit} aria-labelledby={headingId} className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id={headingId} className="text-sm font-bold uppercase tracking-wide text-ink-muted">
            {heading}
          </h2>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleReset}
              className="text-xs font-semibold text-action underline underline-offset-2 min-h-[32px] px-2"
            >
              Clear all filters
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div>
            <label htmlFor={areaId} className="block text-xs font-semibold text-ink mb-1">
              Area / City
            </label>
            <input
              id={areaId}
              name="area"
              type="search"
              value={draft.area}
              onChange={(e) => setDraft((prev) => ({ ...prev, area: e.target.value }))}
              placeholder="e.g. Indiranagar"
              enterKeyHint="search"
              className="w-full min-h-[44px] px-3 py-1.5 rounded-md border border-border-strong bg-white text-sm text-ink"
            />
          </div>

          <div>
            <label htmlFor={typeId} className="block text-xs font-semibold text-ink mb-1">
              Issue Type
            </label>
            <select
              id={typeId}
              name="issueType"
              value={draft.issueType}
              onChange={handleSelectChange('issueType')}
              className="w-full min-h-[44px] px-3 py-1.5 rounded-md border border-border-strong bg-white text-sm text-ink"
            >
              <option value="">All types</option>
              {ISSUE_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={statusId} className="block text-xs font-semibold text-ink mb-1">
              Status
            </label>
            <select
              id={statusId}
              name="status"
              value={draft.status}
              onChange={handleSelectChange('status')}
              className="w-full min-h-[44px] px-3 py-1.5 rounded-md border border-border-strong bg-white text-sm text-ink"
            >
              <option value="">All statuses</option>
              {Object.entries(STATUS_META).map(([value, meta]) => (
                <option key={value} value={value}>
                  {meta.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={severityId} className="block text-xs font-semibold text-ink mb-1">
              Severity
            </label>
            <select
              id={severityId}
              name="severity"
              value={draft.severity}
              onChange={handleSelectChange('severity')}
              className="w-full min-h-[44px] px-3 py-1.5 rounded-md border border-border-strong bg-white text-sm text-ink"
            >
              <option value="">All severities</option>
              {Object.entries(SEVERITY_META).map(([value, meta]) => (
                <option key={value} value={value}>
                  {meta.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 min-h-[44px] px-4 py-2 rounded-md bg-action text-white text-sm font-semibold hover:bg-action-hover"
            >
              Apply
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="min-h-[44px] px-3 py-2 rounded-md border border-border-strong bg-white text-sm font-semibold text-ink hover:bg-surface"
            >
              Reset
            </button>
          </div>
        </div>
      </form>
    </search>
  );
}
