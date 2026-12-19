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
import { LayersIcon } from './Icons.jsx';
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
      {/* Legend + Live viewport status strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white/90 backdrop-blur-sm border border-border-subtle rounded-card px-4 py-3 shadow-sm text-xs">
        <div className="flex flex-wrap items-center gap-3 text-ink-muted">
          <span className="inline-flex items-center gap-1.5 font-bold text-ink">
            <LayersIcon className="w-4 h-4 text-action" />
            Pin Key:
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-ink">
            <span
              aria-hidden="true"
              className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-status-openAccent text-white text-[10px] font-bold"
            >
              !
            </span>
            Open (Circle)
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-ink">
            <span
              aria-hidden="true"
              className="inline-flex items-center justify-center w-4 h-4 rotate-45 bg-status-progressAccent text-white text-[10px] font-bold rounded-[2px]"
            >
              <span className="-rotate-45">•</span>
            </span>
            In Progress (Diamond)
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-ink">
            <span
              aria-hidden="true"
              className="inline-flex items-center justify-center w-4 h-4 rounded bg-status-resolvedAccent text-white text-[10px] font-bold"
            >
              ✓
            </span>
            Resolved (Square)
          </span>
          <span className="text-ink-subtle">· Ring 1–4 = Severity</span>
        </div>

        <div
          role="status"
          aria-live="polite"
          className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface border border-border-subtle font-semibold text-ink tabular-nums"
        >
          <span
            aria-hidden="true"
            className={`w-2 h-2 rounded-full ${loading ? 'bg-action animate-pulse' : 'bg-status-resolvedAccent'}`}
          />
          <span>
            {loading ? 'Updating map…' : `${meta.count} pin${meta.count === 1 ? '' : 's'} in view`}
          </span>
        </div>
      </div>

      {meta.capped && (
        <div
          role="status"
          className="px-4 py-2.5 rounded-xl bg-status-progressBg border border-status-progressBorder text-sm text-status-progressText font-medium"
        >
          Showing up to {meta.limit} issues in this map area. Zoom in or apply filters to narrow
          results.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="px-4 py-2.5 rounded-xl bg-status-openBg border border-status-openBorder text-sm text-status-openText font-medium"
        >
          {error}
        </div>
      )}

      <div className="rounded-panel overflow-hidden border border-border-subtle shadow-card bg-white relative">
        <MapContainer
          center={DEFAULT_MAP_CENTER}
          zoom={DEFAULT_MAP_ZOOM}
          className="h-[420px] lg:h-[600px] w-full z-0"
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
                  <div className="space-y-2.5 min-w-[200px] text-ink">
                    <p className="font-bold text-sm m-0">{issueLabel}</p>
                    <div className="flex flex-wrap gap-1.5">
                      <StatusBadge status={report.status} />
                      <SeverityBadge severity={report.severity} />
                    </div>
                    <Link
                      to={`/reports/${report._id}`}
                      className="inline-flex items-center justify-center w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-action text-white text-xs font-semibold hover:bg-action-hover transition-colors"
                    >
                      View full report &rarr;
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
