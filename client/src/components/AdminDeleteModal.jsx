import { useEffect, useRef, useState } from 'react';
import { deleteReport } from '../api/reportApi.js';
import { ISSUE_TYPE_LABELS } from '../utils/issueTokens.js';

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
      className="w-[min(92vw,28rem)] rounded-card border border-border-subtle bg-white p-6 text-ink shadow-xl"
    >
      {report && (
        <div className="space-y-4">
          <h1 id="delete-modal-title" className="text-xl font-bold text-status-openText">
            Delete this report?
          </h1>
          <p className="text-sm text-ink-muted">
            This permanently removes the <strong>{issueLabel}</strong> report at{' '}
            <strong>{report.areaName || 'Unknown area'}</strong>. Use delete only for spam or
            invalid submissions.
          </p>

          {error && (
            <div
              role="alert"
              className="p-3 rounded-md bg-status-openBg border border-status-openBorder text-sm text-status-openText font-medium"
            >
              {error}
            </div>
          )}

          <div className="pt-2 flex flex-wrap justify-end gap-3">
            <button
              type="button"
              autoFocus
              onClick={onClose}
              disabled={submitting}
              className="min-h-[44px] px-4 py-2 rounded-md border border-border-strong bg-white text-sm font-semibold text-ink hover:bg-surface disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              disabled={submitting}
              className="min-h-[44px] px-5 py-2 rounded-md bg-[#B91C1C] text-white text-sm font-semibold hover:bg-[#991B1B] disabled:opacity-60"
            >
              {submitting ? 'Deleting…' : 'Delete Report'}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
