import { useEffect, useState } from 'react';
import { MapContainer, Marker, TileLayer } from 'react-leaflet';
import { Link, useParams } from 'react-router-dom';
import { fetchReportById } from '../api/reportApi.js';
import { SeverityBadge, StatusBadge } from '../components/IssueBadges.jsx';
import { LocationSourceBadge } from '../components/LocationSourceBadge.jsx';
import { ReportThumbnail } from '../components/ReportThumbnail.jsx';
import { UpvoteButton } from '../components/UpvoteButton.jsx';
import { createIssueDivIcon, ISSUE_TYPE_LABELS } from '../utils/issueTokens.js';

function DetailSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="max-w-4xl mx-auto bg-white border border-border-subtle rounded-card p-6 shadow-sm space-y-6 animate-pulse motion-reduce:animate-none"
    >
      <span className="sr-only">Loading report details…</span>
      <div aria-hidden="true" className="space-y-4">
        <div className="h-8 w-56 bg-slate-200 rounded" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-16 bg-slate-200 rounded-md" />
          ))}
        </div>
        <div className="aspect-video w-full bg-slate-200 rounded-card" />
      </div>
    </div>
  );
}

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
    return <DetailSkeleton />;
  }

  if (error || !report) {
    return (
      <section
        aria-labelledby="detail-error-heading"
        className="max-w-xl mx-auto bg-white border border-status-openBorder rounded-card p-6 shadow-sm space-y-4"
      >
        <h1 id="detail-error-heading" className="text-xl font-bold text-status-openText">
          Report unavailable
        </h1>
        <p className="text-sm text-ink-muted">{error || 'This report could not be found.'}</p>
        <Link
          to="/"
          className="inline-flex items-center min-h-[44px] px-4 py-2 rounded-md bg-action text-white text-sm font-semibold hover:bg-action-hover"
        >
          Back to Map
        </Link>
      </section>
    );
  }

  const [lng, lat] = report.location.coordinates;
  const issueLabel = ISSUE_TYPE_LABELS[report.issueType] || report.issueType;
  const areaLabel = report.areaName || 'Unknown area';

  return (
    <article aria-labelledby="detail-heading" className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 min-h-[40px] text-sm font-semibold text-action hover:underline underline-offset-2"
        >
          <span aria-hidden="true">&larr;</span>
          <span>Back to Live Map</span>
        </Link>
        <span className="text-xs font-mono text-ink-muted">ID: {report._id}</span>
      </div>

      {/* Header + Structured Metadata Grid */}
      <section className="bg-white border border-border-subtle rounded-card p-6 shadow-sm space-y-5">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border-subtle pb-5">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={report.status} />
              <SeverityBadge severity={report.severity} />
            </div>
            <h1 id="detail-heading" className="text-2xl md:text-3xl font-bold text-ink">
              {issueLabel}
            </h1>
          </div>

          <UpvoteButton
            report={report}
            onUpdated={(_reportId, nextUpvotes) =>
              setReport((prev) => ({ ...prev, upvotes: nextUpvotes }))
            }
          />
        </header>

        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3 rounded-md bg-surface border border-border-subtle">
            <dt className="text-[11px] font-bold uppercase tracking-wide text-ink-muted">
              Locality
            </dt>
            <dd className="mt-1 text-sm font-semibold text-ink">
              {areaLabel}
              {report.city ? `, ${report.city}` : ''}
            </dd>
          </div>

          <div className="p-3 rounded-md bg-surface border border-border-subtle">
            <dt className="text-[11px] font-bold uppercase tracking-wide text-ink-muted">
              Location Source
            </dt>
            <dd className="mt-1">
              <LocationSourceBadge source={report.locationSource} />
            </dd>
          </div>

          <div className="p-3 rounded-md bg-surface border border-border-subtle">
            <dt className="text-[11px] font-bold uppercase tracking-wide text-ink-muted">
              Submitted By
            </dt>
            <dd className="mt-1 text-sm font-semibold text-ink">
              {report.submittedBy?.name || 'Citizen'}
            </dd>
          </div>

          <div className="p-3 rounded-md bg-surface border border-border-subtle">
            <dt className="text-[11px] font-bold uppercase tracking-wide text-ink-muted">
              {report.resolvedAt ? 'Resolved On' : 'Reported On'}
            </dt>
            <dd className="mt-1 text-sm font-semibold text-ink tabular-nums">
              {new Date(report.resolvedAt || report.createdAt).toLocaleDateString()}
            </dd>
          </div>
        </dl>
      </section>

      {/* Photo Presentation (Prominent single view or Before vs. After Resolution card) */}
      {report.completionPhotoUrl ? (
        <section
          aria-labelledby="comparison-heading"
          className="bg-white border border-border-subtle rounded-card p-6 shadow-sm space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
            <h2 id="comparison-heading" className="text-lg font-bold text-ink">
              Before vs. After Resolution
            </h2>
            {report.resolvedAt && (
              <span className="text-xs font-medium text-status-resolvedText tabular-nums">
                Completed {new Date(report.resolvedAt).toLocaleString()}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <figure className="rounded-card border border-border-subtle overflow-hidden bg-surface">
              <div className="px-3 py-2 bg-status-openBg border-b border-status-openBorder flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-status-openText">
                <span aria-hidden="true">!</span>
                <span>Before — Reported Issue</span>
              </div>
              <ReportThumbnail
                src={report.photoUrl}
                alt={`Before repair: ${issueLabel} reported at ${areaLabel}`}
                aspectClass="aspect-video"
              />
              <figcaption className="px-3 py-2 text-xs text-ink-muted">
                Submitted {new Date(report.createdAt).toLocaleString()}
              </figcaption>
            </figure>

            <figure className="rounded-card border border-status-resolvedBorder overflow-hidden bg-surface">
              <div className="px-3 py-2 bg-status-resolvedBg border-b border-status-resolvedBorder flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-status-resolvedText">
                <span aria-hidden="true">✓</span>
                <span>After — Admin Verification</span>
              </div>
              <ReportThumbnail
                src={report.completionPhotoUrl}
                alt={`After repair: completed work for ${issueLabel} at ${areaLabel}`}
                aspectClass="aspect-video"
              />
              <figcaption className="px-3 py-2 text-xs font-medium text-status-resolvedText">
                Completion photo verified by admin
              </figcaption>
            </figure>
          </div>
        </section>
      ) : (
        <section
          aria-labelledby="photo-heading"
          className="bg-white border border-border-subtle rounded-card p-6 shadow-sm space-y-3"
        >
          <h2 id="photo-heading" className="text-lg font-bold text-ink">
            Reported Photo
          </h2>
          <figure className="rounded-card border border-border-subtle overflow-hidden bg-surface">
            <img
              src={report.photoUrl}
              alt={`${issueLabel} reported at ${areaLabel}`}
              className="w-full max-h-[460px] object-contain mx-auto"
            />
            <figcaption className="px-4 py-2.5 border-t border-border-subtle bg-white text-xs text-ink-muted">
              Reported on {new Date(report.createdAt).toLocaleString()}
            </figcaption>
          </figure>
        </section>
      )}

      {/* Description + Pinned Location Map */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {report.description && (
          <section
            aria-labelledby="desc-heading"
            className="md:col-span-5 bg-white border border-border-subtle rounded-card p-5 shadow-sm space-y-2"
          >
            <h2
              id="desc-heading"
              className="text-sm font-bold uppercase tracking-wide text-ink-muted"
            >
              Citizen Notes
            </h2>
            <p className="text-sm leading-relaxed text-ink whitespace-pre-line">
              {report.description}
            </p>
          </section>
        )}

        <section
          aria-labelledby="pin-heading"
          className={`${report.description ? 'md:col-span-7' : 'md:col-span-12'} bg-white border border-border-subtle rounded-card p-5 shadow-sm space-y-3`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="pin-heading"
              className="text-sm font-bold uppercase tracking-wide text-ink-muted"
            >
              Pinned Coordinates
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-surface border border-border-subtle text-xs font-mono text-ink tabular-nums">
              {lat.toFixed(5)}, {lng.toFixed(5)}
            </span>
          </div>

          <div className="rounded-card overflow-hidden border border-border-subtle">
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
