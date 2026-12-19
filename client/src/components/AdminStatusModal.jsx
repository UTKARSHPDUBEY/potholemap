import { useEffect, useRef, useState } from 'react';
import { updateReportStatus } from '../api/reportApi.js';
import { requestUploadSignature, uploadDirectToCloudinary } from '../api/uploadApi.js';
import { ISSUE_TYPE_LABELS, STATUS_META } from '../utils/issueTokens.js';
import { validatePhotoFile } from '../validators/reportSchemas.js';
import { AlertCircleIcon, UploadCloudIcon } from './Icons.jsx';

export function AdminStatusModal({ report, onClose, onSaved }) {
  const dialogRef = useRef(null);
  const [status, setStatus] = useState('open');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoError, setPhotoError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [stepMessage, setStepMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (report) {
      setStatus(report.status);
      setPhotoFile(null);
      setPhotoError('');
      setError('');
      setStepMessage('');
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [report]);

  const handleFileChange = (event) => {
    const file = event.target.files?.[0] || null;
    setPhotoFile(file);
    if (!file) {
      setPhotoError('');
      return;
    }
    setPhotoError(validatePhotoFile(file));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!report) return;

    if (photoFile) {
      const fileErr = validatePhotoFile(photoFile);
      if (fileErr) {
        setPhotoError(fileErr);
        return;
      }
    }

    setSubmitting(true);
    setError('');

    try {
      let completionPhotoUrl;
      if (status === 'resolved' && photoFile) {
        setStepMessage('Requesting admin upload signature…');
        const signData = await requestUploadSignature('completion');

        setStepMessage('Uploading completion photo to Cloudinary…');
        completionPhotoUrl = await uploadDirectToCloudinary(photoFile, signData);
      }

      setStepMessage('Updating report status…');
      const data = await updateReportStatus(report._id, {
        status,
        ...(completionPhotoUrl ? { completionPhotoUrl } : {}),
      });

      onSaved(data.report);
      onClose();
    } catch (err) {
      setError(err.message || 'Unable to update report status.');
    } finally {
      setSubmitting(false);
      setStepMessage('');
    }
  };

  const issueLabel = report ? ISSUE_TYPE_LABELS[report.issueType] || report.issueType : '';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="status-modal-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!submitting) onClose();
      }}
      className="w-[min(92vw,34rem)] rounded-panel border border-border-subtle bg-white p-6 text-ink shadow-glass"
    >
      {report && (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <h1 id="status-modal-title" className="text-xl font-bold text-ink">
              Update Report Status
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              {issueLabel} · {report.areaName || 'Unknown area'}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-status-openBg border border-status-openBorder text-sm text-status-openText font-medium flex items-center gap-2"
            >
              <AlertCircleIcon className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <fieldset className="space-y-2">
            <legend className="text-sm font-bold text-ink">Select Status</legend>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {Object.entries(STATUS_META).map(([value, meta]) => (
                <label
                  key={value}
                  className={`flex items-center gap-2 min-h-[48px] px-3.5 py-2.5 rounded-xl border cursor-pointer text-sm transition-colors ${
                    status === value
                      ? 'border-action bg-action-soft font-semibold text-action'
                      : 'border-border-strong bg-white text-ink hover:bg-surface'
                  }`}
                >
                  <input
                    type="radio"
                    name="adminStatus"
                    value={value}
                    checked={status === value}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-4 h-4 accent-action"
                  />
                  <span>{meta.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {report.status === 'resolved' && status !== 'resolved' && (
            <p className="p-3 rounded-xl bg-status-progressBg border border-status-progressBorder text-xs text-status-progressText font-semibold">
              Reopening this report will clear its resolved timestamp.
            </p>
          )}

          {status === 'resolved' && (
            <div className="space-y-2 p-4 rounded-xl bg-surface border border-border-subtle">
              <label
                htmlFor="completion-photo"
                className="flex items-center gap-2 text-sm font-bold text-ink"
              >
                <UploadCloudIcon className="w-4 h-4 text-action" />
                <span>Completion (&ldquo;After&rdquo;) Photo (Optional)</span>
              </label>
              <input
                id="completion-photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="block w-full text-sm text-ink file:mr-3 file:min-h-[40px] file:px-3.5 file:py-1.5 file:rounded-lg file:border file:border-border-strong file:bg-white file:text-xs file:font-semibold file:text-ink hover:file:bg-action-soft cursor-pointer"
              />
              <p className="text-xs text-ink-muted">
                JPG, PNG, or WebP up to 5 MB. Uploaded directly to Cloudinary completions folder.
              </p>
              {photoError && (
                <p role="alert" className="text-xs font-semibold text-status-openText">
                  ! {photoError}
                </p>
              )}
            </div>
          )}

          {stepMessage && (
            <p role="status" aria-live="polite" className="text-xs font-semibold text-action">
              {stepMessage}
            </p>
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
              type="submit"
              disabled={submitting || Boolean(photoError)}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-action text-white text-sm font-semibold hover:bg-action-hover disabled:opacity-60 transition-colors shadow-sm cursor-pointer"
            >
              {submitting ? 'Saving…' : 'Save Status'}
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}
