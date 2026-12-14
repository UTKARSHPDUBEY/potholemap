import { useEffect, useId, useState } from 'react';
import { ISSUE_TYPE_OPTIONS, SEVERITY_META, STATUS_META } from '../utils/issueTokens.js';

export const EMPTY_FILTERS = {
  area: '',
  issueType: '',
  status: '',
  severity: '',
};

export function ReportFilterBar({
  filters,
  onApply,
  onReset,
  heading = 'Filter reports',
  summaryPill = null,
}) {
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

  const activeCount = [filters.area, filters.issueType, filters.status, filters.severity].filter(
    (val) => Boolean(val && String(val).trim())
  ).length;

  return (
    <search className="bg-white border border-border-subtle rounded-card p-4 shadow-sm">
      <form onSubmit={handleSubmit} aria-labelledby={headingId} className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              className="w-4 h-4 text-ink-muted"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 5h14l-5.5 6.2V16l-3-1.5v-3.3L3 5Z"
              />
            </svg>
            <h2 id={headingId} className="text-sm font-bold uppercase tracking-wide text-ink-muted">
              {heading}
            </h2>
            {activeCount > 0 && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-action/10 border border-action/30 text-xs font-semibold text-action tabular-nums">
                {activeCount} active
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {summaryPill}
            {activeCount > 0 && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center min-h-[36px] px-2.5 py-1 rounded-md text-xs font-semibold text-action hover:bg-surface underline underline-offset-2"
              >
                Clear filters ({activeCount})
              </button>
            )}
          </div>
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
              className="w-full min-h-[44px] px-3 py-1.5 rounded-md border border-border-strong bg-white text-sm text-ink placeholder:text-ink-muted/70"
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
              className="flex-1 min-h-[44px] px-4 py-2 rounded-md bg-action text-white text-sm font-semibold hover:bg-action-hover transition-colors"
            >
              Apply
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="min-h-[44px] px-3 py-2 rounded-md border border-border-strong bg-white text-sm font-semibold text-ink hover:bg-surface transition-colors"
            >
              Reset
            </button>
          </div>
        </div>
      </form>
    </search>
  );
}
