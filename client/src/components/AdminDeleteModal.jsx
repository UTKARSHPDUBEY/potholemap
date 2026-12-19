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
      className="w-[min(92vw,28rem)] rounded-bento border border-white/[0.12] bg-[#0F0F16] p-6 text-ink shadow-frame"
    >
      {report && (
        <div className="space-y-4">
          <h1
            id="delete-modal-title"
            className="text-xl font-bold tracking-[-0.02em] text-rose-200"
          >
            Delete this report?
          </h1>
          <p className="text-sm text-ink-secondary">
            This permanently removes the <strong className="text-white">{issueLabel}</strong> report
            at <strong className="text-white">{report.areaName || 'Unknown area'}</strong>. Use
            delete only for spam or invalid submissions.
          </p>

          {error && (
            <div
              role="alert"
              className="p-3 rounded-card bg-rose-500/15 border border-rose-400/40 text-sm text-rose-200 font-medium"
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
              className="min-h-[44px] px-4 py-2 rounded-full btn-secondary-pill text-sm font-medium disabled:opacity-60 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              disabled={submitting}
              className="min-h-[44px] px-5 py-2 rounded-full bg-rose-600 hover:bg-rose-500 text-white border border-rose-400/40 text-sm font-semibold disabled:opacity-60 transition-colors"
            >
              {submitting ? 'Deleting…' : 'Delete Report'}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
