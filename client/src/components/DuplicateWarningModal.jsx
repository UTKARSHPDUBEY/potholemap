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
      className="w-[min(92vw,34rem)] rounded-bento border border-white/[0.12] bg-[#0F0F16] p-6 text-ink shadow-frame"
    >
      <h1 id="duplicate-modal-title" className="text-xl font-bold tracking-[-0.02em] text-white">
        Similar issue reported {distanceLabel} away
      </h1>
      <p className="mt-2 text-sm text-ink-secondary">
        An active report already exists near this spot. Review it first to avoid duplicate entries,
        or submit your report if this is a separate issue.
      </p>

      <ul className="mt-4 space-y-3 max-h-60 overflow-y-auto pr-1">
        {nearbyReports.map((item) => (
          <li
            key={item._id}
            className="p-3.5 rounded-card border border-white/[0.08] bg-panel-input flex flex-wrap items-center justify-between gap-3"
          >
            <div className="space-y-1.5">
              <p className="text-sm font-semibold text-white">
                {ISSUE_TYPE_LABELS[item.issueType] || item.issueType} ·{' '}
                {Math.round(item.distanceMeters)}m away
              </p>
              <div className="flex flex-wrap gap-1.5">
                <StatusBadge status={item.status} />
                <SeverityBadge severity={item.severity} />
              </div>
              {item.areaName && <p className="text-xs text-ink-secondary">{item.areaName}</p>}
            </div>

            <Link
              to={`/reports/${item._id}`}
              onClick={onClose}
              className="inline-flex items-center min-h-[40px] px-3.5 py-1.5 rounded-full btn-secondary-pill text-xs font-semibold transition-colors"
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
          className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-full btn-secondary-pill text-sm font-medium disabled:opacity-60 transition-colors"
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={onSubmitAnyway}
          disabled={submitting}
          className="inline-flex items-center justify-center min-h-[44px] px-5 py-2 rounded-full btn-primary-pill text-sm font-semibold disabled:opacity-60 transition-all"
        >
          {submitting ? 'Submitting…' : 'Submit anyway'}
        </button>
      </div>
    </dialog>
  );
}
