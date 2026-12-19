import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ISSUE_TYPE_LABELS } from '../utils/issueTokens.js';
import { AlertCircleIcon } from './Icons.jsx';
import { SeverityBadge, StatusBadge } from './IssueBadges.jsx';

export function DuplicateWarningModal({
  open,
  nearbyReports,
  onClose,
  onSubmitAnyway,
  submitting,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const nearest = nearbyReports[0];
  const distanceLabel = nearest ? `${Math.round(nearest.distanceMeters)}m` : 'nearby';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="duplicate-modal-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="w-[min(92vw,34rem)] rounded-panel border border-border-subtle bg-white p-6 text-ink shadow-glass"
    >
      <div className="flex items-start gap-3">
        <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-status-progressBg text-status-progressText border border-status-progressBorder shrink-0">
          <AlertCircleIcon className="w-5 h-5" />
        </span>
        <div>
          <h1 id="duplicate-modal-title" className="text-xl font-bold text-ink">
            Similar issue reported {distanceLabel} away
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            An active report already exists near this spot. Review it first to avoid duplicates, or
            submit your report if this is a separate hazard.
          </p>
        </div>
      </div>

      <ul className="mt-4 space-y-2.5 max-h-60 overflow-y-auto pr-1">
        {nearbyReports.map((item) => (
          <li
            key={item._id}
            className="p-3.5 rounded-xl border border-border-subtle bg-surface/60 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="space-y-1.5">
              <p className="text-sm font-bold text-ink">
                {ISSUE_TYPE_LABELS[item.issueType] || item.issueType} ·{' '}
                <span className="tabular-nums">{Math.round(item.distanceMeters)}m away</span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                <StatusBadge status={item.status} />
                <SeverityBadge severity={item.severity} />
              </div>
              {item.areaName && <p className="text-xs text-ink-muted">{item.areaName}</p>}
            </div>

            <Link
              to={`/reports/${item._id}`}
              onClick={onClose}
              className="inline-flex items-center min-h-[44px] px-3.5 py-2 rounded-xl border border-action bg-white text-sm font-semibold text-action hover:bg-action hover:text-white transition-colors"
            >
              View existing
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-6 flex flex-wrap justify-end gap-3 pt-4 border-t border-border-subtle">
        <button
          type="button"
          autoFocus
          onClick={onClose}
          disabled={submitting}
          className="inline-flex items-center justify-center min-h-[48px] px-4 py-2 rounded-xl border border-border-strong bg-white text-sm font-semibold text-ink hover:bg-surface disabled:opacity-60 transition-colors cursor-pointer"
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={onSubmitAnyway}
          disabled={submitting}
          className="inline-flex items-center justify-center min-h-[48px] px-5 py-2 rounded-xl bg-action text-sm font-semibold text-white hover:bg-action-hover disabled:opacity-60 transition-colors shadow-sm cursor-pointer"
        >
          {submitting ? 'Submitting…' : 'Submit anyway'}
        </button>
      </div>
    </dialog>
  );
}
