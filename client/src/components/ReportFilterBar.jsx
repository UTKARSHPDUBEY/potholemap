import { useEffect, useId, useState } from 'react';
import { ISSUE_TYPE_OPTIONS, SEVERITY_META, STATUS_META } from '../utils/issueTokens.js';
import { FilterIcon } from './Icons.jsx';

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

  const activeCount = [filters.area, filters.issueType, filters.status, filters.severity].filter(
    Boolean
  ).length;

  return (
    <search className="bg-white/90 backdrop-blur-sm border border-border-subtle rounded-panel p-4 sm:p-5 shadow-card">
      <form onSubmit={handleSubmit} aria-labelledby={headingId} className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-action-soft text-action">
              <FilterIcon className="w-4 h-4" />
            </span>
            <h2 id={headingId} className="text-sm font-bold text-ink">
              {heading}
            </h2>
            {activeCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-action text-white text-xs font-bold tabular-nums">
                {activeCount} active
              </span>
            )}
          </div>

          {activeCount > 0 && (
            <button
              type="button"
              onClick={handleReset}
              className="text-xs font-semibold text-action hover:text-action-hover underline underline-offset-2 min-h-[36px] px-2 cursor-pointer"
            >
              Clear all filters
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div>
            <label htmlFor={areaId} className="block text-xs font-semibold text-ink-muted mb-1">
              Area / Locality / City
            </label>
            <input
              id={areaId}
              name="area"
              type="search"
              value={draft.area}
              onChange={(e) => setDraft((prev) => ({ ...prev, area: e.target.value }))}
              placeholder="e.g. Indiranagar"
              enterKeyHint="search"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-border-strong bg-white text-sm text-ink hover:border-ink-muted transition-colors"
            />
          </div>

          <div>
            <label htmlFor={typeId} className="block text-xs font-semibold text-ink-muted mb-1">
              Issue Type
            </label>
            <select
              id={typeId}
              name="issueType"
              value={draft.issueType}
              onChange={handleSelectChange('issueType')}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-border-strong bg-white text-sm text-ink hover:border-ink-muted transition-colors cursor-pointer"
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
            <label htmlFor={statusId} className="block text-xs font-semibold text-ink-muted mb-1">
              Status
            </label>
            <select
              id={statusId}
              name="status"
              value={draft.status}
              onChange={handleSelectChange('status')}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-border-strong bg-white text-sm text-ink hover:border-ink-muted transition-colors cursor-pointer"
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
            <label htmlFor={severityId} className="block text-xs font-semibold text-ink-muted mb-1">
              Severity
            </label>
            <select
              id={severityId}
              name="severity"
              value={draft.severity}
              onChange={handleSelectChange('severity')}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-border-strong bg-white text-sm text-ink hover:border-ink-muted transition-colors cursor-pointer"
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
              className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-action text-white text-sm font-semibold hover:bg-action-hover transition-colors shadow-sm cursor-pointer"
            >
              Apply
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-border-strong bg-white text-sm font-semibold text-ink hover:bg-surface transition-colors cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>
      </form>
    </search>
  );
}
