import { useEffect, useRef, useState } from 'react';
import { deleteReport } from '../api/reportApi.js';
import { ISSUE_TYPE_LABELS } from '../utils/issueTokens.js';
import { AlertCircleIcon } from './Icons.jsx';

export function AdminDeleteModal({ report, onClose, onDeleted }) {
  const dialogRef = useRef(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (report) {
      setError('');
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [report]);

  const handleConfirmDelete = async () => {
    if (!report) return;
    setSubmitting(true);
    setError('');
    try {
      await deleteReport(report._id);
      onDeleted(report._id);
      onClose();
    } catch (err) {
      setError(err.message || 'Unable to delete report.');
    } finally {
      setSubmitting(false);
    }
  };

  const issueLabel = report ? ISSUE_TYPE_LABELS[report.issueType] || report.issueType : '';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="delete-modal-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!submitting) onClose();
      }}
      className="w-[min(92vw,29rem)] rounded-panel border border-border-subtle bg-white p-6 text-ink shadow-glass"
    >
      {report && (
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-status-openBg text-status-openText border border-status-openBorder shrink-0">
              <AlertCircleIcon className="w-5 h-5" />
            </span>
            <div>
              <h1 id="delete-modal-title" className="text-xl font-bold text-status-openText">
                Delete this report?
              </h1>
              <p className="mt-1 text-sm text-ink-muted">
                This permanently removes the <strong className="text-ink">{issueLabel}</strong>{' '}
                report at <strong className="text-ink">{report.areaName || 'Unknown area'}</strong>.
                Use delete only for spam or invalid submissions.
              </p>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-status-openBg border border-status-openBorder text-sm text-status-openText font-medium"
            >
              {error}
            </div>
          )}

          <div className="pt-4 border-t border-border-subtle flex flex-wrap justify-end gap-3">
            <button
              type="button"
              autoFocus
              onClick={onClose}
              disabled={submitting}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-border-strong bg-white text-sm font-semibold text-ink hover:bg-surface disabled:opacity-60 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              disabled={submitting}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-status-openAccent text-white text-sm font-semibold hover:bg-[#B91C1C] disabled:opacity-60 transition-colors shadow-sm cursor-pointer"
            >
              {submitting ? 'Deleting…' : 'Delete Report'}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
