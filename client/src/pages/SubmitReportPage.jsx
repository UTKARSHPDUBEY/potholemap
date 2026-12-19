import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createReport, fetchNearbyReports } from '../api/reportApi.js';
import { requestUploadSignature, uploadDirectToCloudinary } from '../api/uploadApi.js';
import { DuplicateWarningModal } from '../components/DuplicateWarningModal.jsx';
import { AlertCircleIcon, GpsIcon, UploadCloudIcon } from '../components/Icons.jsx';
import { LocationPickerMap } from '../components/LocationPickerMap.jsx';
import { LocationSourceBadge } from '../components/LocationSourceBadge.jsx';
import { ISSUE_TYPE_OPTIONS, SEVERITY_META } from '../utils/issueTokens.js';
import {
  DESCRIPTION_MAX_LENGTH,
  reportFormSchema,
  validatePhotoFile,
} from '../validators/reportSchemas.js';

const SEVERITY_OPTIONS = Object.entries(SEVERITY_META).map(([value, meta]) => ({
  value,
  ...meta,
}));

export function SubmitReportPage() {
  const navigate = useNavigate();

  const [issueType, setIssueType] = useState('pothole');
  const [severity, setSeverity] = useState('medium');
  const [description, setDescription] = useState('');
  const [coords, setCoords] = useState({ lat: null, lng: null });
  const [locationSource, setLocationSource] = useState(null);
  const [geoStatus, setGeoStatus] = useState('idle');
  const [geoMessage, setGeoMessage] = useState('');

  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState('');
  const [photoError, setPhotoError] = useState('');

  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitStep, setSubmitStep] = useState('');

  const [nearbyReports, setNearbyReports] = useState([]);
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);

  const fileInputRef = useRef(null);

  useEffect(() => {
    document.title = 'Report an Issue | PotholeMap';
  }, []);

  useEffect(() => {
    if (!photoFile) {
      setPhotoPreviewUrl('');
      return undefined;
    }
    const url = URL.createObjectURL(photoFile);
    setPhotoPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [photoFile]);

  const requestDeviceLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setGeoStatus('unavailable');
      setGeoMessage(
        'Device geolocation is not supported in this browser. Click the map to place a manual pin.'
      );
      return;
    }

    setGeoStatus('requesting');
    setGeoMessage('Requesting device GPS location…');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords({
          lat: Number(position.coords.latitude.toFixed(6)),
          lng: Number(position.coords.longitude.toFixed(6)),
        });
        setLocationSource('device');
        setGeoStatus('granted');
        setGeoMessage('Locked onto your device GPS location. Drag or click the map to refine.');
        setFieldErrors((prev) => ({ ...prev, location: '' }));
      },
      () => {
        setGeoStatus('denied');
        setGeoMessage(
          'Location permission was not granted. Click anywhere on the map to place a manual pin.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, []);

  useEffect(() => {
    requestDeviceLocation();
  }, [requestDeviceLocation]);

  const handleManualPinSelect = useCallback((lat, lng) => {
    setCoords({
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
    });
    setLocationSource('manual');
    setGeoStatus('manual');
    setGeoMessage('Manual pin selected on the map.');
    setFieldErrors((prev) => ({ ...prev, location: '' }));
  }, []);

  const handleFileChange = (event) => {
    const file = event.target.files?.[0] || null;
    setPhotoFile(file);
    const err = validatePhotoFile(file);
    setPhotoError(err);
  };

  const executeUploadAndCreate = async (validatedData) => {
    setSubmitting(true);
    setFormError('');

    try {
      setSubmitStep('Requesting secure upload signature…');
      const signData = await requestUploadSignature('report');

      setSubmitStep('Uploading photo directly to Cloudinary…');
      const photoUrl = await uploadDirectToCloudinary(photoFile, signData);

      setSubmitStep('Saving report & reverse geocoding location…');
      const created = await createReport({
        ...validatedData,
        photoUrl,
      });

      setShowDuplicateModal(false);
      navigate(`/reports/${created.report._id}`, { replace: true });
    } catch (err) {
      setShowDuplicateModal(false);
      setFormError(err.message || 'Unable to submit report. Please try again.');
    } finally {
      setSubmitting(false);
      setSubmitStep('');
    }
  };

  const getValidatedFormData = () => {
    const fileErr = validatePhotoFile(photoFile);
    setPhotoError(fileErr);

    const parsed = reportFormSchema.safeParse({
      issueType,
      severity,
      description,
      lat: coords.lat,
      lng: coords.lng,
      locationSource: locationSource || undefined,
    });

    const nextErrors = {};
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === 'lat' || key === 'lng' || key === 'locationSource') {
          nextErrors.location =
            'Please allow device location or click the map to place a manual pin.';
        } else if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
    }
    setFieldErrors(nextErrors);

    if (fileErr || !parsed.success) {
      if (fileErr) fileInputRef.current?.focus();
      return null;
    }

    return parsed.data;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    const validated = getValidatedFormData();
    if (!validated) return;

    setSubmitting(true);
    setSubmitStep('Checking for nearby existing reports…');

    try {
      const nearby = await fetchNearbyReports({
        lat: validated.lat,
        lng: validated.lng,
      });

      if (nearby.reports && nearby.reports.length > 0) {
        setNearbyReports(nearby.reports);
        setShowDuplicateModal(true);
        setSubmitting(false);
        setSubmitStep('');
        return;
      }

      await executeUploadAndCreate(validated);
    } catch (err) {
      setSubmitting(false);
      setSubmitStep('');
      setFormError(err.message || 'Could not verify nearby reports. Please try again.');
    }
  };

  const handleSubmitAnyway = async () => {
    const validated = getValidatedFormData();
    if (!validated) return;
    await executeUploadAndCreate(validated);
  };

  return (
    <section aria-labelledby="submit-heading" className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/"
            className="inline-flex items-center text-sm font-semibold text-action hover:text-action-hover underline underline-offset-2"
          >
            &larr; Back to Live Map
          </Link>
          <h1 id="submit-heading" className="mt-2 text-2xl sm:text-3xl font-extrabold text-ink">
            Report a Road Issue
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Confirm the location pin, select severity, and attach one clear photo (max 5 MB).
          </p>
        </div>
      </div>

      {formError && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-status-openBg border border-status-openBorder text-sm font-semibold text-status-openText flex items-center gap-2.5"
        >
          <AlertCircleIcon className="w-5 h-5 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left column: Location Picker */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-border-subtle rounded-panel p-5 shadow-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-ink">1. Issue Location</h2>
              <button
                type="button"
                onClick={requestDeviceLocation}
                disabled={geoStatus === 'requesting'}
                className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-1.5 rounded-xl border border-border-strong bg-white text-xs font-semibold text-ink hover:bg-surface disabled:opacity-60 transition-colors cursor-pointer"
              >
                <GpsIcon className="w-4 h-4 text-action" />
                <span>{geoStatus === 'requesting' ? 'Detecting GPS…' : 'Use Device GPS'}</span>
              </button>
            </div>

            <div
              role="status"
              aria-live="polite"
              className="p-3.5 rounded-xl bg-surface border border-border-subtle text-sm space-y-2"
            >
              <p className="text-xs text-ink-muted">{geoMessage || 'Select a pin on the map.'}</p>
              {locationSource && Number.isFinite(coords.lat) && Number.isFinite(coords.lng) ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <LocationSourceBadge source={locationSource} />
                  <span className="text-xs font-semibold text-ink tabular-nums">
                    {coords.lat}, {coords.lng}
                  </span>
                </div>
              ) : (
                <p className="text-xs font-semibold text-ink">
                  No pin placed yet — click the map below.
                </p>
              )}
            </div>

            <LocationPickerMap lat={coords.lat} lng={coords.lng} onSelect={handleManualPinSelect} />

            {fieldErrors.location && (
              <p
                role="alert"
                className="text-sm font-medium text-status-openText flex items-center gap-1.5"
              >
                <AlertCircleIcon className="w-4 h-4 shrink-0" />
                <span>{fieldErrors.location}</span>
              </p>
            )}
          </div>
        </div>

        {/* Right column: Issue Details & Photo */}
        <div className="lg:col-span-7">
          <div className="bg-white border border-border-subtle rounded-panel p-5 sm:p-6 shadow-card space-y-6">
            {/* Issue Type */}
            <fieldset className="space-y-2.5">
              <legend className="text-base font-bold text-ink">
                2. Issue Type <span aria-hidden="true">*</span>
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {ISSUE_TYPE_OPTIONS.map((option) => (
                  <label
                    key={option.value}
                    className={`flex items-start gap-3 min-h-[54px] p-3.5 rounded-xl border cursor-pointer transition-colors ${
                      issueType === option.value
                        ? 'border-action bg-action-soft text-ink shadow-sm'
                        : 'border-border-subtle bg-white text-ink hover:bg-surface/60'
                    }`}
                  >
                    <input
                      type="radio"
                      name="issueType"
                      value={option.value}
                      checked={issueType === option.value}
                      onChange={(e) => setIssueType(e.target.value)}
                      className="mt-1 w-4 h-4 accent-action"
                    />
                    <span className="flex flex-col">
                      <span className="text-sm font-bold">{option.label}</span>
                      <span className="text-xs text-ink-muted">{option.hint}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            {/* Severity */}
            <fieldset className="space-y-2.5">
              <legend className="text-base font-bold text-ink">
                3. Severity Level <span aria-hidden="true">*</span>
              </legend>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {SEVERITY_OPTIONS.map((option) => (
                  <label
                    key={option.value}
                    className={`flex items-center justify-center gap-2 min-h-[48px] px-3 py-2 rounded-xl border cursor-pointer text-sm transition-colors ${
                      severity === option.value
                        ? `${option.bgClass} ${option.borderClass} ${option.textClass} font-bold shadow-sm`
                        : 'border-border-subtle bg-white text-ink hover:bg-surface/60 font-medium'
                    }`}
                  >
                    <input
                      type="radio"
                      name="severity"
                      value={option.value}
                      checked={severity === option.value}
                      onChange={(e) => setSeverity(e.target.value)}
                      className="w-4 h-4 accent-action"
                    />
                    <span>{option.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            {/* Photo Dropzone */}
            <div className="space-y-2">
              <label htmlFor="report-photo" className="block text-base font-bold text-ink">
                4. Evidence Photo <span aria-hidden="true">*</span>
              </label>
              <div
                className={`rounded-xl border-2 border-dashed p-4 transition-colors ${
                  photoError
                    ? 'border-status-openAccent bg-status-openBg/30'
                    : 'border-border-strong bg-surface/50 hover:border-action'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white border border-border-subtle text-action shrink-0">
                    <UploadCloudIcon className="w-5 h-5" />
                  </span>
                  <div className="flex-1 min-w-0">
                    <input
                      ref={fileInputRef}
                      id="report-photo"
                      name="photo"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      required
                      onChange={handleFileChange}
                      aria-invalid={photoError ? 'true' : 'false'}
                      aria-describedby="photo-hint photo-error"
                      className="block w-full text-sm text-ink file:mr-3 file:min-h-[42px] file:px-4 file:py-2 file:rounded-xl file:border file:border-border-strong file:bg-white file:text-xs file:font-semibold file:text-ink hover:file:bg-action-soft cursor-pointer"
                    />
                  </div>
                </div>
                <p id="photo-hint" className="mt-2 text-xs text-ink-muted">
                  Required: 1 photo in JPG, PNG, or WebP format, maximum 5 MB. Uploaded directly to
                  Cloudinary.
                </p>
              </div>

              {photoError && (
                <p
                  id="photo-error"
                  role="alert"
                  className="text-sm font-medium text-status-openText flex items-center gap-1.5"
                >
                  <AlertCircleIcon className="w-4 h-4 shrink-0" />
                  <span>{photoError}</span>
                </p>
              )}

              {photoPreviewUrl && !photoError && (
                <div className="mt-3 rounded-xl border border-border-subtle bg-surface p-2">
                  <img
                    src={photoPreviewUrl}
                    alt="Preview of selected road issue photo"
                    className="max-h-60 w-full rounded-lg object-contain"
                  />
                </div>
              )}
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <label htmlFor="report-description" className="block text-base font-bold text-ink">
                5. Description (Optional)
              </label>
              <textarea
                id="report-description"
                name="description"
                rows={3}
                maxLength={DESCRIPTION_MAX_LENGTH}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                aria-describedby="description-hint"
                placeholder="Nearest landmark, lane affected, or safety hazard details…"
                className="w-full p-3.5 rounded-xl bg-white text-ink border border-border-strong hover:border-ink-muted transition-colors"
              />
              <p id="description-hint" className="text-xs text-ink-muted tabular-nums">
                {description.length}/{DESCRIPTION_MAX_LENGTH} characters
              </p>
              {fieldErrors.description && (
                <p className="text-sm font-medium text-status-openText">
                  ! {fieldErrors.description}
                </p>
              )}
            </div>

            <div className="pt-2 space-y-3">
              {submitStep && (
                <div
                  role="status"
                  aria-live="polite"
                  className="px-4 py-2.5 rounded-xl bg-action-soft border border-[#BFDBFE] text-xs font-semibold text-action flex items-center gap-2"
                >
                  <span
                    aria-hidden="true"
                    className="w-3.5 h-3.5 rounded-full border-2 border-action border-t-transparent animate-spin"
                  />
                  <span>{submitStep}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-cta text-white text-base font-semibold hover:bg-cta-hover disabled:opacity-60 transition-colors shadow-sm cursor-pointer"
              >
                {submitting ? 'Submitting Report…' : 'Check Nearby & Submit Report'}
              </button>
            </div>
          </div>
        </div>
      </form>

      <DuplicateWarningModal
        open={showDuplicateModal}
        nearbyReports={nearbyReports}
        onClose={() => setShowDuplicateModal(false)}
        onSubmitAnyway={handleSubmitAnyway}
        submitting={submitting}
      />
    </section>
  );
}
