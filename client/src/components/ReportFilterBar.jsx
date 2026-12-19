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

  const controlClass =
    'w-full min-h-[42px] px-3.5 py-1.5 rounded-full bg-panel-input border border-white/[0.12] hover:border-white/[0.22] focus:border-accent-soft text-sm text-ink placeholder:text-ink-secondary/70 transition-colors';

  return (
    <search className="bento-card rounded-bento p-4 sm:p-5">
      <form onSubmit={handleSubmit} aria-labelledby={headingId} className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id={headingId}
            className="text-xs font-semibold uppercase tracking-wider text-ink-subtle"
          >
            {heading}
          </h2>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleReset}
              className="text-xs font-semibold text-accent-bright underline underline-offset-2 min-h-[32px] px-2 hover:text-white"
            >
              Clear all filters
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div>
            <label htmlFor={areaId} className="block text-xs font-medium text-ink-secondary mb-1.5">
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
              className={controlClass}
            />
          </div>

          <div>
            <label htmlFor={typeId} className="block text-xs font-medium text-ink-secondary mb-1.5">
              Issue Type
            </label>
            <select
              id={typeId}
              name="issueType"
              value={draft.issueType}
              onChange={handleSelectChange('issueType')}
              className={controlClass}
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
            <label
              htmlFor={statusId}
              className="block text-xs font-medium text-ink-secondary mb-1.5"
            >
              Status
            </label>
            <select
              id={statusId}
              name="status"
              value={draft.status}
              onChange={handleSelectChange('status')}
              className={controlClass}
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
            <label
              htmlFor={severityId}
              className="block text-xs font-medium text-ink-secondary mb-1.5"
            >
              Severity
            </label>
            <select
              id={severityId}
              name="severity"
              value={draft.severity}
              onChange={handleSelectChange('severity')}
              className={controlClass}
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
              className="flex-1 min-h-[42px] px-4 py-2 rounded-full btn-primary-pill text-sm font-semibold transition-all"
            >
              Apply
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="min-h-[42px] px-4 py-2 rounded-full btn-secondary-pill text-sm font-medium transition-colors"
            >
              Reset
            </button>
          </div>
        </div>
      </form>
    </search>
  );
}
