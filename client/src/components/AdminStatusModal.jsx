import { useEffect, useRef, useState } from 'react';
import { updateReportStatus } from '../api/reportApi.js';
import { requestUploadSignature, uploadDirectToCloudinary } from '../api/uploadApi.js';
import { ISSUE_TYPE_LABELS, STATUS_META } from '../utils/issueTokens.js';
import { validatePhotoFile } from '../validators/reportSchemas.js';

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
      className="w-[min(92vw,32rem)] rounded-card border border-border-subtle bg-white p-6 text-ink shadow-xl"
    >
      {report && (
        <form onSubmit={handleSubmit} className="space-y-4">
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
              className="p-3 rounded-md bg-status-openBg border border-status-openBorder text-sm text-status-openText font-medium"
            >
              {error}
            </div>
          )}

          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold text-ink">New Status</legend>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {Object.entries(STATUS_META).map(([value, meta]) => (
                <label
                  key={value}
                  className={`flex items-center gap-2 min-h-[44px] px-3 py-2 rounded-md border cursor-pointer text-sm ${
                    status === value
                      ? 'border-action bg-action/5 font-semibold text-ink'
                      : 'border-border-strong bg-white text-ink'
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
            <p className="p-2.5 rounded-md bg-status-progressBg border border-status-progressBorder text-xs text-navy font-medium">
              Reopening this report will clear its resolved timestamp.
            </p>
          )}

          {status === 'resolved' && (
            <div className="space-y-1.5">
              <label htmlFor="completion-photo" className="block text-sm font-semibold text-ink">
                Completion (&ldquo;After&rdquo;) Photo (Optional)
              </label>
              <input
                id="completion-photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="block w-full text-sm text-ink file:mr-3 file:min-h-[40px] file:px-3 file:py-1.5 file:rounded-md file:border file:border-border-strong file:bg-surface file:text-xs file:font-semibold file:text-ink"
              />
              <p className="text-xs text-ink-muted">
                JPG, PNG, or WebP up to 5 MB. Uploaded directly to Cloudinary completions folder.
              </p>
              {photoError && (
                <p role="alert" className="text-xs font-medium text-status-openText">
                  ! {photoError}
                </p>
              )}
            </div>
          )}

          {stepMessage && (
            <p role="status" aria-live="polite" className="text-xs font-medium text-action">
              {stepMessage}
            </p>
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
              type="submit"
              disabled={submitting || Boolean(photoError)}
              className="min-h-[44px] px-5 py-2 rounded-md bg-action text-white text-sm font-semibold hover:bg-action-hover disabled:opacity-60"
            >
              {submitting ? 'Saving…' : 'Save Status'}
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}
