import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createReport, fetchNearbyReports } from '../api/reportApi.js';
import { requestUploadSignature, uploadDirectToCloudinary } from '../api/uploadApi.js';
import { DuplicateWarningModal } from '../components/DuplicateWarningModal.jsx';
import { LocationPickerMap } from '../components/LocationPickerMap.jsx';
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
    <section aria-labelledby="submit-heading" className="max-w-3xl mx-auto space-y-6">
      <div className="bento-card rounded-bento p-6 sm:p-8">
        <div className="space-y-1.5">
          <h1
            id="submit-heading"
            className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-white"
          >
            Report a Road Issue
          </h1>
          <p className="text-sm text-ink-secondary">
            Pin the exact location, attach 1 photo (max 5 MB), and classify the hazard severity.
          </p>
        </div>

        {formError && (
          <div
            role="alert"
            className="mt-5 p-3.5 rounded-card bg-rose-500/15 border border-rose-400/40 text-sm font-medium text-rose-200"
          >
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-7">
          {/* Step 1: Location Capture */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-white">1. Issue Location</h2>
              <button
                type="button"
                onClick={requestDeviceLocation}
                disabled={geoStatus === 'requesting'}
                className="inline-flex items-center min-h-[40px] px-4 py-1.5 rounded-full btn-secondary-pill text-xs font-semibold disabled:opacity-60 transition-colors"
              >
                {geoStatus === 'requesting' ? 'Detecting GPS…' : 'Use Device GPS'}
              </button>
            </div>

            <div
              role="status"
              aria-live="polite"
              className="p-3.5 rounded-card bg-panel-input border border-white/[0.08] text-sm space-y-1.5"
            >
              <p className="text-ink-secondary">{geoMessage || 'Select a location on the map.'}</p>
              {locationSource && Number.isFinite(coords.lat) && Number.isFinite(coords.lng) ? (
                <p className="font-semibold text-white flex flex-wrap items-center gap-2">
                  <span className="text-ink-secondary font-medium">Source:</span>
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-accent-violet/20 border border-accent-soft/40 text-xs font-semibold uppercase tracking-wider text-accent-bright">
                    {locationSource === 'device' ? 'Device GPS' : 'Manual pin'}
                  </span>
                  <span className="text-xs font-mono text-ink-subtle">
                    ({coords.lat}, {coords.lng})
                  </span>
                </p>
              ) : (
                <p className="text-xs text-ink-secondary">
                  No pin placed yet. Click on the map below to place a pin.
                </p>
              )}
            </div>

            <LocationPickerMap lat={coords.lat} lng={coords.lng} onSelect={handleManualPinSelect} />

            {fieldErrors.location && (
              <p role="alert" className="text-sm font-medium text-rose-200">
                ! {fieldErrors.location}
              </p>
            )}
          </div>

          {/* Step 2: Issue Type */}
          <fieldset className="space-y-2.5">
            <legend className="text-base font-semibold text-white">
              2. Issue Type{' '}
              <span aria-hidden="true" className="text-rose-300">
                *
              </span>
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {ISSUE_TYPE_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className={`flex items-center gap-3 min-h-[48px] px-4 py-2.5 rounded-xl border cursor-pointer transition-colors ${
                    issueType === option.value
                      ? 'border-accent-soft bg-accent-violet/15 font-semibold text-white'
                      : 'border-white/[0.12] bg-panel-input text-ink-secondary hover:border-white/[0.22]'
                  }`}
                >
                  <input
                    type="radio"
                    name="issueType"
                    value={option.value}
                    checked={issueType === option.value}
                    onChange={(e) => setIssueType(e.target.value)}
                    className="w-4 h-4 accent-accent-violet"
                  />
                  <span className="text-sm">{option.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {/* Step 3: Severity */}
          <fieldset className="space-y-2.5">
            <legend className="text-base font-semibold text-white">
              3. Severity{' '}
              <span aria-hidden="true" className="text-rose-300">
                *
              </span>
            </legend>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
              {SEVERITY_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className={`flex items-center gap-2.5 min-h-[48px] px-4 py-2.5 rounded-full border cursor-pointer transition-colors ${
                    severity === option.value
                      ? 'border-accent-soft bg-accent-violet/15 font-semibold text-white'
                      : 'border-white/[0.12] bg-panel-input text-ink-secondary hover:border-white/[0.22]'
                  }`}
                >
                  <input
                    type="radio"
                    name="severity"
                    value={option.value}
                    checked={severity === option.value}
                    onChange={(e) => setSeverity(e.target.value)}
                    className="w-4 h-4 accent-accent-violet"
                  />
                  <span className="text-sm">{option.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {/* Step 4: Photo Dropzone */}
          <div className="space-y-2.5">
            <label htmlFor="report-photo" className="block text-base font-semibold text-white">
              4. Issue Photo{' '}
              <span aria-hidden="true" className="text-rose-300">
                *
              </span>
            </label>
            <div className="p-4 rounded-bento border border-dashed border-white/[0.18] bg-panel-input space-y-3">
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
                className="block w-full text-sm text-ink-secondary file:mr-4 file:min-h-[42px] file:px-4 file:py-2 file:rounded-full file:border file:border-white/[0.14] file:bg-white/[0.06] file:text-xs file:font-semibold file:text-white hover:file:bg-white/[0.12]"
              />
              <p id="photo-hint" className="text-xs text-ink-secondary">
                Required: 1 photo in JPG, PNG, or WebP format, maximum 5 MB. Uploaded directly to
                Cloudinary.
              </p>
              {photoError && (
                <p id="photo-error" role="alert" className="text-sm font-medium text-rose-200">
                  ! {photoError}
                </p>
              )}
              {photoPreviewUrl && !photoError && (
                <div className="pt-1">
                  <img
                    src={photoPreviewUrl}
                    alt="Preview of selected road issue photo"
                    className="max-h-60 rounded-card border border-white/[0.12] object-contain bg-obsidian"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Step 5: Description */}
          <div className="space-y-1.5">
            <label
              htmlFor="report-description"
              className="block text-base font-semibold text-white"
            >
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
              placeholder="Landmark or extra context (e.g., near bus stop, lane blocked)…"
              className="w-full p-3.5 rounded-xl bg-panel-input text-ink placeholder:text-ink-secondary/70 border border-white/[0.14] hover:border-white/[0.24] focus:border-accent-soft transition-colors"
            />
            <p id="description-hint" className="text-xs text-ink-secondary">
              {description.length}/{DESCRIPTION_MAX_LENGTH} characters
            </p>
            {fieldErrors.description && (
              <p className="text-sm font-medium text-rose-200">! {fieldErrors.description}</p>
            )}
          </div>

          <div className="pt-2 space-y-2.5">
            {submitStep && (
              <p
                role="status"
                aria-live="polite"
                className="text-sm font-medium text-accent-bright"
              >
                {submitStep}
              </p>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] px-6 py-3 rounded-full btn-primary-pill text-sm font-semibold disabled:opacity-60 transition-all"
            >
              {submitting ? 'Submitting Report…' : 'Submit Report'}
            </button>
          </div>
        </form>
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
