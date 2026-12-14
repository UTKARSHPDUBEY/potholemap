import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createReport, fetchNearbyReports } from '../api/reportApi.js';
import { requestUploadSignature, uploadDirectToCloudinary } from '../api/uploadApi.js';
import { DuplicateWarningModal } from '../components/DuplicateWarningModal.jsx';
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
  label: meta.label,
}));

function StepHeading({ number, title, subtitle }) {
  return (
    <div className="flex items-start gap-3">
      <span
        aria-hidden="true"
        className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-navy text-white text-xs font-bold shrink-0 mt-0.5 tabular-nums"
      >
        {number}
      </span>
      <div>
        <h2 className="text-base font-bold text-ink">{title}</h2>
        {subtitle && <p className="text-xs text-ink-muted">{subtitle}</p>}
      </div>
    </div>
  );
}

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
  const [dragActive, setDragActive] = useState(false);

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
        'Device geolocation is not supported in this browser. Click the map below to drop a manual pin.'
      );
      return;
    }

    setGeoStatus('requesting');
    setGeoMessage('Requesting device location…');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords({
          lat: Number(position.coords.latitude.toFixed(6)),
          lng: Number(position.coords.longitude.toFixed(6)),
        });
        setLocationSource('device');
        setGeoStatus('granted');
        setGeoMessage('Using your current device GPS location. You can also adjust it on the map.');
        setFieldErrors((prev) => ({ ...prev, location: '' }));
      },
      () => {
        setGeoStatus('denied');
        setGeoMessage(
          'Location permission was not granted. Click anywhere on the map below to drop and confirm a manual pin.'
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
    setGeoMessage('Manual pin placed on the map.');
    setFieldErrors((prev) => ({ ...prev, location: '' }));
  }, []);

  const applySelectedFile = (file) => {
    setPhotoFile(file);
    const err = validatePhotoFile(file);
    setPhotoError(err);
  };

  const handleFileChange = (event) => {
    applySelectedFile(event.target.files?.[0] || null);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragActive(false);
    const droppedFile = event.dataTransfer?.files?.[0] || null;
    if (droppedFile) {
      applySelectedFile(droppedFile);
    }
  };

  const handleClearPhoto = () => {
    setPhotoFile(null);
    setPhotoError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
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
    <section aria-labelledby="submit-heading" className="max-w-3xl mx-auto space-y-6">
      <div className="bg-white border border-border-subtle border-t-4 border-t-navy rounded-card shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-border-subtle bg-surface/60">
          <h1 id="submit-heading" className="text-2xl font-bold text-ink">
            Report a Road Issue
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Pin the exact location, attach 1 clear photo (max 5 MB), and classify the hazard.
          </p>
        </div>

        <div className="p-6">
          {formError && (
            <div
              role="alert"
              className="mb-6 p-3.5 rounded-md bg-status-openBg border border-status-openBorder text-sm font-medium text-status-openText flex items-center gap-2"
            >
              <span aria-hidden="true" className="font-bold">
                !
              </span>
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="divide-y divide-border-subtle">
            {/* Step 1: Location Capture */}
            <div className="pb-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <StepHeading
                  number={1}
                  title="Issue Location"
                  subtitle="Use GPS or click/drag the pin on the map."
                />
                <button
                  type="button"
                  onClick={requestDeviceLocation}
                  disabled={geoStatus === 'requesting'}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-md border border-border-strong bg-white text-sm font-semibold text-ink hover:bg-surface disabled:opacity-60 transition-colors"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 16 16"
                    className="w-4 h-4 text-action"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  >
                    <circle cx="8" cy="8" r="3" />
                    <path strokeLinecap="round" d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2" />
                  </svg>
                  <span>{geoStatus === 'requesting' ? 'Detecting GPS…' : 'Use Device GPS'}</span>
                </button>
              </div>

              <div
                role="status"
                aria-live="polite"
                className="p-3.5 rounded-md bg-surface border border-border-subtle text-sm flex flex-wrap items-center justify-between gap-2"
              >
                <p className="text-ink-muted">{geoMessage || 'Select a location on the map.'}</p>
                {locationSource && Number.isFinite(coords.lat) && Number.isFinite(coords.lng) ? (
                  <div className="flex items-center gap-2">
                    <LocationSourceBadge source={locationSource} />
                    <span className="text-xs font-mono text-ink-muted tabular-nums">
                      {coords.lat}, {coords.lng}
                    </span>
                  </div>
                ) : (
                  <span className="text-xs font-medium text-ink-muted">No pin placed yet</span>
                )}
              </div>

              <LocationPickerMap
                lat={coords.lat}
                lng={coords.lng}
                onSelect={handleManualPinSelect}
              />

              {fieldErrors.location && (
                <p role="alert" className="text-sm font-medium text-status-openText">
                  ! {fieldErrors.location}
                </p>
              )}
            </div>

            {/* Step 2: Issue Type */}
            <div className="py-6">
              <fieldset className="space-y-3">
                <legend className="w-full">
                  <StepHeading
                    number={2}
                    title="Issue Type *"
                    subtitle="Choose the category that best describes the road hazard."
                  />
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
                  {ISSUE_TYPE_OPTIONS.map((option) => (
                    <label
                      key={option.value}
                      className={`flex items-center gap-2.5 min-h-[48px] px-3.5 py-2 rounded-md border cursor-pointer transition-colors ${
                        issueType === option.value
                          ? 'border-action bg-action/5 font-semibold text-ink ring-1 ring-action'
                          : 'border-border-strong bg-white text-ink hover:bg-surface/60'
                      }`}
                    >
                      <input
                        type="radio"
                        name="issueType"
                        value={option.value}
                        checked={issueType === option.value}
                        onChange={(e) => setIssueType(e.target.value)}
                        className="w-4 h-4 accent-action"
                      />
                      <span className="text-sm">{option.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>

            {/* Step 3: Severity */}
            <div className="py-6">
              <fieldset className="space-y-3">
                <legend className="w-full">
                  <StepHeading
                    number={3}
                    title="Severity *"
                    subtitle="Assess the immediate risk to commuters and pedestrians."
                  />
                </legend>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                  {SEVERITY_OPTIONS.map((option) => (
                    <label
                      key={option.value}
                      className={`flex items-center gap-2 min-h-[48px] px-3.5 py-2 rounded-md border cursor-pointer transition-colors ${
                        severity === option.value
                          ? 'border-action bg-action/5 font-semibold text-ink ring-1 ring-action'
                          : 'border-border-strong bg-white text-ink hover:bg-surface/60'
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
                      <span className="text-sm">{option.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>

            {/* Step 4: Photo Dropzone */}
            <div className="py-6 space-y-3">
              <StepHeading
                number={4}
                title="Issue Photo *"
                subtitle="Required: 1 image in JPG, PNG, or WebP format (max 5 MB)."
              />

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                className={`rounded-card border-2 border-dashed p-5 transition-colors ${
                  photoError
                    ? 'border-status-openBorder bg-status-openBg/25'
                    : dragActive
                      ? 'border-action bg-action/5'
                      : 'border-border-strong bg-surface/60 hover:bg-surface'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-white border border-border-subtle text-action shrink-0"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M12 16V4m0 0-4 4m4-4 4 4M4 17v1a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1"
                        />
                      </svg>
                    </span>
                    <div className="space-y-1">
                      <label
                        htmlFor="report-photo"
                        className="block text-sm font-semibold text-ink cursor-pointer"
                      >
                        Drop an image here or choose a file
                      </label>
                      <p id="photo-hint" className="text-xs text-ink-muted">
                        Direct upload to Cloudinary · JPG, PNG, or WebP up to 5 MB
                      </p>
                    </div>
                  </div>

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
                    className="block text-xs text-ink file:mr-3 file:min-h-[44px] file:px-4 file:py-2 file:rounded-md file:border file:border-border-strong file:bg-white file:text-xs file:font-semibold file:text-ink hover:file:bg-surface cursor-pointer"
                  />
                </div>

                {photoFile && (
                  <div className="mt-4 pt-4 border-t border-border-subtle flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-ink">
                      <span className="font-semibold">{photoFile.name}</span>{' '}
                      <span className="text-ink-muted tabular-nums">
                        ({(photoFile.size / (1024 * 1024)).toFixed(2)} MB)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleClearPhoto}
                      className="min-h-[36px] px-3 py-1 rounded-md border border-border-strong bg-white text-xs font-semibold text-ink hover:bg-surface"
                    >
                      Remove
                    </button>
                  </div>
                )}

                {photoPreviewUrl && !photoError && (
                  <div className="mt-3">
                    <img
                      src={photoPreviewUrl}
                      alt="Preview of selected road issue photo"
                      className="max-h-60 rounded-card border border-border-subtle bg-white object-contain"
                    />
                  </div>
                )}
              </div>

              {photoError && (
                <p
                  id="photo-error"
                  role="alert"
                  className="text-sm font-medium text-status-openText"
                >
                  ! {photoError}
                </p>
              )}
            </div>

            {/* Step 5: Description */}
            <div className="pt-6 space-y-3">
              <StepHeading
                number={5}
                title="Description (Optional)"
                subtitle="Add helpful landmarks or lane impact notes for repair crews."
              />

              <div className="space-y-1.5">
                <label htmlFor="report-description" className="visually-hidden">
                  Description
                </label>
                <textarea
                  id="report-description"
                  name="description"
                  rows={3}
                  maxLength={DESCRIPTION_MAX_LENGTH}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  aria-describedby="description-hint"
                  placeholder="e.g. Left turn lane near bus stop, waterlogged during rain…"
                  className="w-full p-3 rounded-md bg-white text-ink border border-border-strong placeholder:text-ink-muted/70"
                />
                <div className="flex justify-between text-xs text-ink-muted tabular-nums">
                  <span>Optional details</span>
                  <span id="description-hint">
                    {description.length}/{DESCRIPTION_MAX_LENGTH} characters
                  </span>
                </div>
                {fieldErrors.description && (
                  <p className="text-sm font-medium text-status-openText">
                    ! {fieldErrors.description}
                  </p>
                )}
              </div>
            </div>

            {/* Submit Bar */}
            <div className="pt-6 mt-6 space-y-3">
              {submitStep && (
                <p
                  role="status"
                  aria-live="polite"
                  className="p-3 rounded-md bg-action/10 border border-action/30 text-sm font-semibold text-action"
                >
                  {submitStep}
                </p>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[48px] px-5 py-3 rounded-md bg-action text-white font-semibold hover:bg-action-hover disabled:opacity-60 shadow-sm transition-colors"
              >
                {submitting ? 'Submitting Report…' : 'Check Nearby & Submit Report'}
              </button>
            </div>
          </form>
        </div>
      </div>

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
