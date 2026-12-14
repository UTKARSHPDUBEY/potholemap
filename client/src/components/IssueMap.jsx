import { useCallback, useEffect, useRef, useState } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { Link } from 'react-router-dom';
import { fetchBboxReports } from '../api/reportApi.js';
import {
  createIssueDivIcon,
  DEFAULT_MAP_CENTER,
  DEFAULT_MAP_ZOOM,
  ISSUE_TYPE_LABELS,
} from '../utils/issueTokens.js';
import { SeverityBadge, StatusBadge } from './IssueBadges.jsx';

function formatBboxFromBounds(bounds) {
  const sw = bounds.getSouthWest();
  const ne = bounds.getNorthEast();
  const minLng = Math.max(-180, sw.lng);
  const minLat = Math.max(-90, sw.lat);
  const maxLng = Math.min(180, ne.lng);
  const maxLat = Math.min(90, ne.lat);
  return `${minLng.toFixed(6)},${minLat.toFixed(6)},${maxLng.toFixed(6)},${maxLat.toFixed(6)}`;
}

function MapBoundsController({ onBoundsChange }) {
  const map = useMap();
  const initializedRef = useRef(false);

  useEffect(() => {
    if (!initializedRef.current) {
      initializedRef.current = true;
      onBoundsChange(formatBboxFromBounds(map.getBounds()));
    }
  }, [map, onBoundsChange]);

  useMapEvents({
    moveend() {
      onBoundsChange(formatBboxFromBounds(map.getBounds()));
    },
    zoomend() {
      onBoundsChange(formatBboxFromBounds(map.getBounds()));
    },
  });

  return null;
}

export function IssueMap({ filters = {} }) {
  const [bbox, setBbox] = useState('');
  const [markers, setMarkers] = useState([]);
  const [meta, setMeta] = useState({ count: 0, limit: 200, capped: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const requestSeqRef = useRef(0);

  const handleBoundsChange = useCallback((nextBbox) => {
    setBbox(nextBbox);
  }, []);

  useEffect(() => {
    if (!bbox) return;
    const seq = ++requestSeqRef.current;
    setLoading(true);
    setError('');

    fetchBboxReports(bbox, filters)
      .then((data) => {
        if (seq !== requestSeqRef.current) return;
        setMarkers(data.reports || []);
        setMeta(data.meta || { count: 0, limit: 200, capped: false });
      })
      .catch((err) => {
        if (seq !== requestSeqRef.current) return;
        setError(err.message || 'Unable to load map markers right now.');
      })
      .finally(() => {
        if (seq === requestSeqRef.current) {
          setLoading(false);
        }
      });
  }, [bbox, filters]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted bg-white border border-border-subtle rounded-card px-4 py-2.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-bold text-ink">Legend:</span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#B91C1C] text-white text-[10px] font-bold"
            >
              !
            </span>
            Open
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-flex items-center justify-center w-4 h-4 rotate-45 bg-[#F59E0B] border border-navy text-navy text-[10px] font-bold"
            >
              <span className="-rotate-45">•</span>
            </span>
            In Progress
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-flex items-center justify-center w-4 h-4 rounded bg-[#15803D] text-white text-[10px] font-bold"
            >
              ✓
            </span>
            Resolved
          </span>
          <span className="hidden sm:inline text-ink-muted">· Pip 1–4 = Severity</span>
        </div>

        <div
          role="status"
          aria-live="polite"
          className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-surface border border-border-subtle font-semibold text-ink tabular-nums"
        >
          {loading ? 'Updating map…' : `${meta.count} visible`}
        </div>
      </div>

      {meta.capped && (
        <div
          role="status"
          className="px-4 py-2.5 rounded-card bg-status-progressBg border border-status-progressBorder text-sm text-navy font-medium"
        >
          Showing up to {meta.limit} issues in this map area. Zoom in or apply filters to narrow
          results.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="px-4 py-2.5 rounded-card bg-status-openBg border border-status-openBorder text-sm text-status-openText font-medium"
        >
          {error}
        </div>
      )}

      <div className="rounded-card overflow-hidden border border-border-subtle shadow-sm bg-white">
        <MapContainer
          center={DEFAULT_MAP_CENTER}
          zoom={DEFAULT_MAP_ZOOM}
          className="h-[380px] md:h-[460px] lg:h-[540px] w-full z-0"
          scrollWheelZoom
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapBoundsController onBoundsChange={handleBoundsChange} />

          {markers.map((report) => {
            const [lng, lat] = report.location.coordinates;
            const issueLabel = ISSUE_TYPE_LABELS[report.issueType] || report.issueType;

            return (
              <Marker
                key={report._id}
                position={[lat, lng]}
                icon={createIssueDivIcon(report)}
                title={`${issueLabel} — ${report.status}, ${report.severity} severity`}
              >
                <Popup>
                  <div className="space-y-2 min-w-[190px] text-ink">
                    <p className="font-bold text-sm m-0">{issueLabel}</p>
                    <div className="flex flex-wrap gap-1.5">
                      <StatusBadge status={report.status} />
                      <SeverityBadge severity={report.severity} />
                    </div>
                    <Link
                      to={`/reports/${report._id}`}
                      className="inline-block text-sm font-semibold text-action underline underline-offset-2"
                    >
                      View full report
                    </Link>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>
    </div>
  );
}
