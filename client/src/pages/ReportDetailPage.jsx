import { useEffect, useState } from 'react';
import { MapContainer, Marker, TileLayer } from 'react-leaflet';
import { Link, useParams } from 'react-router-dom';
import { fetchReportById } from '../api/reportApi.js';
import { SeverityBadge, StatusBadge } from '../components/IssueBadges.jsx';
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
        className="max-w-3xl mx-auto bg-white border border-border-subtle rounded-card p-6 text-ink-muted"
      >
        Loading report details…
      </div>
    );
  }

  if (error || !report) {
    return (
      <section
        aria-labelledby="detail-error-heading"
        className="max-w-xl mx-auto bg-white border border-status-openBorder rounded-card p-6 space-y-4"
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
    <article aria-labelledby="detail-heading" className="max-w-3xl mx-auto space-y-6">
      <div>
        <Link to="/" className="text-sm font-semibold text-action underline underline-offset-2">
          &larr; Back to Live Map
        </Link>
      </div>

      <div className="bg-white border border-border-subtle rounded-card p-6 shadow-sm space-y-6">
        <header className="space-y-3 border-b border-border-subtle pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 id="detail-heading" className="text-2xl font-bold text-ink">
              {issueLabel}
            </h1>
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={report.status} />
              <SeverityBadge severity={report.severity} />
            </div>
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-ink-muted">
            <span>
              Locality: <strong className="text-ink">{areaLabel}</strong>
              {report.city ? `, ${report.city}` : ''}
            </span>
            <span>
              Location source:{' '}
              <strong className="text-ink">
                {report.locationSource === 'device' ? 'Device GPS' : 'Manual pin'}
              </strong>
            </span>
            <span>Reported: {new Date(report.createdAt).toLocaleString()}</span>
            {report.resolvedAt && (
              <span>Resolved: {new Date(report.resolvedAt).toLocaleString()}</span>
            )}
          </div>

          <div className="pt-1">
            <UpvoteButton
              report={report}
              onUpdated={(_reportId, nextUpvotes) =>
                setReport((prev) => ({ ...prev, upvotes: nextUpvotes }))
              }
            />
          </div>
        </header>

        <div className={`grid gap-4 ${report.completionPhotoUrl ? 'md:grid-cols-2' : ''}`}>
          <figure className="space-y-2">
            <img
              src={report.photoUrl}
              alt={`${issueLabel} reported at ${areaLabel}`}
              className="w-full max-h-[380px] object-contain rounded-card border border-border-subtle bg-surface"
            />
            <figcaption className="text-xs text-ink-muted">
              Reported photo · Submitted by {report.submittedBy?.name || 'Citizen'}
            </figcaption>
          </figure>

          {report.completionPhotoUrl && (
            <figure className="space-y-2">
              <img
                src={report.completionPhotoUrl}
                alt={`Completed repair for ${issueLabel} at ${areaLabel}`}
                className="w-full max-h-[380px] object-contain rounded-card border border-status-resolvedBorder bg-surface"
              />
              <figcaption className="text-xs font-medium text-status-resolvedText">
                Completion (&ldquo;After&rdquo;) photo uploaded by admin
              </figcaption>
            </figure>
          )}
        </div>

        {report.description && (
          <section aria-labelledby="desc-heading" className="space-y-1">
            <h2
              id="desc-heading"
              className="text-sm font-bold uppercase tracking-wide text-ink-muted"
            >
              Description
            </h2>
            <p className="text-ink whitespace-pre-line">{report.description}</p>
          </section>
        )}

        <section aria-labelledby="pin-heading" className="space-y-2">
          <h2 id="pin-heading" className="text-sm font-bold uppercase tracking-wide text-ink-muted">
            Pinned Coordinates ({lat.toFixed(5)}, {lng.toFixed(5)})
          </h2>
          <div className="rounded-card overflow-hidden border border-border-subtle">
            <MapContainer
              center={[lat, lng]}
              zoom={16}
              className="h-[240px] w-full z-0"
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
