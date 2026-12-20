import { useEffect, useState } from 'react';
import { MapContainer, Marker, TileLayer } from 'react-leaflet';
import { Link, useParams } from 'react-router-dom';
import { fetchReportById } from '../api/reportApi.js';
import { SeverityBadge, StatusBadge } from '../components/IssueBadges.jsx';
import { UpvoteButton } from '../components/UpvoteButton.jsx';
import {
  createIssueDivIcon,
  DARK_TILE_ATTRIBUTION,
  DARK_TILE_URL,
  ISSUE_TYPE_LABELS,
} from '../utils/issueTokens.js';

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
        className="max-w-3xl mx-auto glass-panel rounded-bento p-6 text-sm text-ink-secondary"
      >
        Loading report details…
      </div>
    );
  }

  if (error || !report) {
    return (
      <section
        aria-labelledby="detail-error-heading"
        className="max-w-xl mx-auto glass-panel rounded-bento border-rose-400/40 p-6 space-y-4"
      >
        <h1 id="detail-error-heading" className="text-xl font-bold text-rose-200">
          Report unavailable
        </h1>
        <p className="text-sm text-ink-secondary">{error || 'This report could not be found.'}</p>
        <Link
          to="/"
          className="inline-flex items-center min-h-[44px] px-5 py-2 rounded-full btn-glow text-sm font-semibold transition-all"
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
        <Link
          to="/"
          className="inline-flex items-center min-h-[40px] px-4 py-1.5 rounded-full glass-pill text-xs font-semibold transition-colors"
        >
          &larr; Back to Live Map
        </Link>
      </div>

      <div className="glass-panel rounded-bento p-6 sm:p-8 space-y-6">
        <header className="space-y-4 border-b border-white/[0.08] pb-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1
              id="detail-heading"
              className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-white"
            >
              {issueLabel}
            </h1>
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={report.status} />
              <SeverityBadge severity={report.severity} />
            </div>
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-secondary">
            <span>
              Locality: <strong className="text-white">{areaLabel}</strong>
              {report.city ? `, ${report.city}` : ''}
            </span>
            <span>
              Location source:{' '}
              <strong className="text-white">
                {report.locationSource === 'device' ? 'Device GPS' : 'Manual pin'}
              </strong>
            </span>
            <span>Reported: {new Date(report.createdAt).toLocaleString()}</span>
            {report.resolvedAt && (
              <span className="text-emerald-200">
                Resolved: {new Date(report.resolvedAt).toLocaleString()}
              </span>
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
          <figure className="space-y-2 p-3 rounded-card bg-white/[0.04] border border-white/[0.1] backdrop-blur-md">
            <img
              src={report.photoUrl}
              alt={`${issueLabel} reported at ${areaLabel}`}
              className="w-full max-h-[380px] object-contain rounded-lg bg-obsidian"
            />
            <figcaption className="text-xs text-ink-secondary">
              Reported photo · Submitted by {report.submittedBy?.name || 'Citizen'}
            </figcaption>
          </figure>

          {report.completionPhotoUrl && (
            <figure className="space-y-2 p-3 rounded-card bg-white/[0.04] border border-emerald-400/35 backdrop-blur-md">
              <img
                src={report.completionPhotoUrl}
                alt={`Completed repair for ${issueLabel} at ${areaLabel}`}
                className="w-full max-h-[380px] object-contain rounded-lg bg-obsidian"
              />
              <figcaption className="text-xs font-medium text-emerald-200">
                Completion (&ldquo;After&rdquo;) photo uploaded by admin
              </figcaption>
            </figure>
          )}
        </div>

        {report.description && (
          <section
            aria-labelledby="desc-heading"
            className="p-4 rounded-card bg-white/[0.04] border border-white/[0.1] backdrop-blur-md space-y-1.5"
          >
            <h2
              id="desc-heading"
              className="text-xs font-semibold uppercase tracking-wider text-ink-subtle"
            >
              Description
            </h2>
            <p className="text-sm text-ink whitespace-pre-line leading-relaxed">
              {report.description}
            </p>
          </section>
        )}

        <section aria-labelledby="pin-heading" className="space-y-2.5">
          <h2
            id="pin-heading"
            className="text-xs font-semibold uppercase tracking-wider text-ink-subtle"
          >
            Pinned Coordinates ({lat.toFixed(5)}, {lng.toFixed(5)})
          </h2>
          <div className="rounded-card overflow-hidden border border-white/[0.12] bg-white/[0.03]">
            <MapContainer
              center={[lat, lng]}
              zoom={16}
              className="h-[240px] w-full z-0"
              scrollWheelZoom={false}
            >
              <TileLayer attribution={DARK_TILE_ATTRIBUTION} url={DARK_TILE_URL} />
              <Marker position={[lat, lng]} icon={createIssueDivIcon(report)} />
            </MapContainer>
          </div>
        </section>
      </div>
    </article>
  );
}
