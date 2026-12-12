import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ISSUE_TYPE_LABELS } from '../utils/issueTokens.js';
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
      className="w-[min(92vw,34rem)] rounded-card border border-border-subtle bg-white p-6 text-ink shadow-xl"
    >
      <h1 id="duplicate-modal-title" className="text-xl font-bold text-ink">
        Similar issue reported {distanceLabel} away
      </h1>
      <p className="mt-2 text-sm text-ink-muted">
        An active report already exists near this spot. Review it first to avoid duplicate entries,
        or submit your report if this is a separate issue.
      </p>

      <ul className="mt-4 space-y-3 max-h-60 overflow-y-auto">
        {nearbyReports.map((item) => (
          <li
            key={item._id}
            className="p-3 rounded-md border border-border-subtle bg-surface flex flex-wrap items-center justify-between gap-3"
          >
            <div className="space-y-1">
              <p className="text-sm font-semibold text-ink">
                {ISSUE_TYPE_LABELS[item.issueType] || item.issueType} ·{' '}
                {Math.round(item.distanceMeters)}m away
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
              className="inline-flex items-center min-h-[44px] px-3 py-2 rounded-md border border-action text-sm font-semibold text-action hover:bg-action hover:text-white"
            >
              View existing
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button
          type="button"
          autoFocus
          onClick={onClose}
          disabled={submitting}
          className="inline-flex items-center justify-center min-h-[48px] px-4 py-2 rounded-md border border-border-strong bg-white text-sm font-semibold text-ink hover:bg-surface disabled:opacity-60"
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={onSubmitAnyway}
          disabled={submitting}
          className="inline-flex items-center justify-center min-h-[48px] px-5 py-2 rounded-md bg-action text-sm font-semibold text-white hover:bg-action-hover disabled:opacity-60"
        >
          {submitting ? 'Submitting…' : 'Submit anyway'}
        </button>
      </div>
    </dialog>
  );
}
