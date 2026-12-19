import { useEffect, useState } from 'react';
import { MapContainer, Marker, TileLayer } from 'react-leaflet';
import { Link, useParams } from 'react-router-dom';
import { fetchReportById } from '../api/reportApi.js';
import { CheckCircleIcon, MapPinIcon } from '../components/Icons.jsx';
import { SeverityBadge, StatusBadge } from '../components/IssueBadges.jsx';
import { LocationSourceBadge } from '../components/LocationSourceBadge.jsx';
import { UpvoteButton } from '../components/UpvoteButton.jsx';
import { createIssueDivIcon, ISSUE_TYPE_LABELS } from '../utils/issueTokens.js';

export function ReportDetailPage() {
  const { id } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    fetchReportById(id)
      .then((data) => {
        if (active) {
          setReport(data.report);
          const label = ISSUE_TYPE_LABELS[data.report.issueType] || data.report.issueType;
          document.title = `${label} | PotholeMap`;
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Unable to load report details.');
          document.title = 'Report Not Found | PotholeMap';
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="max-w-4xl mx-auto bg-white border border-border-subtle rounded-panel p-6 shadow-card text-ink-muted flex items-center gap-3"
      >
        <span
          aria-hidden="true"
          className="w-5 h-5 rounded-full border-2 border-action border-t-transparent animate-spin"
        />
        <span className="text-sm font-medium">Loading report details…</span>
      </div>
    );
  }

  if (error || !report) {
    return (
      <section
        aria-labelledby="detail-error-heading"
        className="max-w-xl mx-auto bg-white border border-status-openBorder rounded-panel p-6 shadow-card space-y-4"
      >
        <h1 id="detail-error-heading" className="text-xl font-bold text-status-openText">
          Report unavailable
        </h1>
        <p className="text-sm text-ink-muted">{error || 'This report could not be found.'}</p>
        <Link
          to="/"
          className="inline-flex items-center min-h-[44px] px-4 py-2 rounded-xl bg-action text-white text-sm font-semibold hover:bg-action-hover transition-colors"
        >
          Back to Live Map
        </Link>
      </section>
    );
  }

  const [lng, lat] = report.location.coordinates;
  const issueLabel = ISSUE_TYPE_LABELS[report.issueType] || report.issueType;
  const areaLabel = report.areaName || 'Unknown area';

  return (
    <article aria-labelledby="detail-heading" className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/"
          className="inline-flex items-center min-h-[40px] text-sm font-semibold text-action hover:text-action-hover underline underline-offset-2"
        >
          &larr; Back to Live Map
        </Link>
      </div>

      <div className="bg-white border border-border-subtle rounded-panel p-5 sm:p-8 shadow-card space-y-6">
        <header className="space-y-4 border-b border-border-subtle pb-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={report.status} />
                <SeverityBadge severity={report.severity} />
                <LocationSourceBadge source={report.locationSource} />
              </div>
              <h1 id="detail-heading" className="text-2xl sm:text-3xl font-extrabold text-ink">
                {issueLabel}
              </h1>
            </div>

            <UpvoteButton
              report={report}
              onUpdated={(_reportId, nextUpvotes) =>
                setReport((prev) => ({ ...prev, upvotes: nextUpvotes }))
              }
            />
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-surface/70 border border-border-subtle text-sm">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Locality
              </dt>
              <dd className="mt-0.5 font-bold text-ink">
                {areaLabel}
                {report.city ? `, ${report.city}` : ''}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Reported
              </dt>
              <dd className="mt-0.5 font-semibold text-ink tabular-nums">
                {new Date(report.createdAt).toLocaleString()}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                {report.resolvedAt ? 'Resolved' : 'Submitted By'}
              </dt>
              <dd className="mt-0.5 font-semibold text-ink tabular-nums">
                {report.resolvedAt
                  ? new Date(report.resolvedAt).toLocaleString()
                  : report.submittedBy?.name || 'Citizen'}
              </dd>
            </div>
          </dl>
        </header>

        {/* Photo / Before-and-After Comparison */}
        <div className={`grid gap-5 ${report.completionPhotoUrl ? 'md:grid-cols-2' : ''}`}>
          <figure className="rounded-xl border border-border-subtle bg-surface/50 p-3 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-ink-muted px-1">
              <span>Reported Photo</span>
              <span>By {report.submittedBy?.name || 'Citizen'}</span>
            </div>
            <img
              src={report.photoUrl}
              alt={`${issueLabel} reported at ${areaLabel}`}
              className="w-full max-h-[380px] object-contain rounded-lg bg-white border border-border-subtle"
            />
          </figure>

          {report.completionPhotoUrl && (
            <figure className="rounded-xl border border-status-resolvedBorder bg-status-resolvedBg/40 p-3 space-y-2.5">
              <figcaption className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-status-resolvedText px-1">
                <CheckCircleIcon className="w-4 h-4 shrink-0" />
                <span>Verified Repair (&ldquo;After&rdquo;) Photo</span>
              </figcaption>
              <img
                src={report.completionPhotoUrl}
                alt={`Completed repair for ${issueLabel} at ${areaLabel}`}
                className="w-full max-h-[380px] object-contain rounded-lg bg-white border border-status-resolvedBorder"
              />
            </figure>
          )}
        </div>

        {report.description && (
          <section aria-labelledby="desc-heading" className="space-y-2">
            <h2
              id="desc-heading"
              className="text-xs font-bold uppercase tracking-wide text-ink-muted"
            >
              Citizen Notes
            </h2>
            <p className="p-4 rounded-xl bg-surface/60 border border-border-subtle text-ink whitespace-pre-line leading-relaxed">
              {report.description}
            </p>
          </section>
        )}

        <section aria-labelledby="pin-heading" className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="pin-heading"
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-ink-muted"
            >
              <MapPinIcon className="w-4 h-4 text-action" />
              <span>Pinned Location</span>
            </h2>
            <span className="text-xs font-semibold text-ink tabular-nums">
              {lat.toFixed(5)}, {lng.toFixed(5)}
            </span>
          </div>
          <div className="rounded-panel overflow-hidden border border-border-subtle shadow-sm">
            <MapContainer
              center={[lat, lng]}
              zoom={16}
              className="h-[260px] w-full z-0"
              scrollWheelZoom={false}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <Marker position={[lat, lng]} icon={createIssueDivIcon(report)} />
            </MapContainer>
          </div>
        </section>
      </div>
    </article>
  );
}
