import { useCallback, useEffect, useRef, useState } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { Link } from 'react-router-dom';
import { fetchBboxReports } from '../api/reportApi.js';
import {
  createIssueDivIcon,
  DEFAULT_MAP_CENTER,
  DEFAULT_MAP_ZOOM,
  ISSUE_TYPE_LABELS,
  OSM_TILE_ATTRIBUTION,
  OSM_TILE_URL,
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
      {/* Legend & viewport telemetry bar */}
      <div className="glass-panel rounded-card px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-ink-secondary">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="font-semibold text-ink">Marker Legend:</span>
          <span className="inline-flex items-center gap-1.5 text-rose-200">
            <span
              aria-hidden="true"
              className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-rose-600 text-white text-[10px] font-bold border border-white/60"
            >
              !
            </span>
            Open (Circle)
          </span>
          <span className="inline-flex items-center gap-1.5 text-amber-200">
            <span
              aria-hidden="true"
              className="inline-flex items-center justify-center w-4 h-4 rotate-45 bg-amber-500 text-obsidian text-[10px] font-bold border border-obsidian"
            >
              <span className="-rotate-45">•</span>
            </span>
            In Progress (Diamond)
          </span>
          <span className="inline-flex items-center gap-1.5 text-emerald-200">
            <span
              aria-hidden="true"
              className="inline-flex items-center justify-center w-4 h-4 rounded bg-emerald-500 text-obsidian text-[10px] font-bold"
            >
              ✓
            </span>
            Resolved (Square)
          </span>
          <span className="text-ink-subtle">Corner pip 1–4 = Severity</span>
        </div>

        <div
          role="status"
          aria-live="polite"
          className="px-3 py-1 rounded-full glass-pill font-medium text-accent-bright"
        >
          {loading
            ? 'Updating viewport…'
            : `${meta.count} issue${meta.count === 1 ? '' : 's'} in view`}
        </div>
      </div>

      {meta.capped && (
        <div
          role="status"
          className="px-4 py-2.5 rounded-card glass-panel border-amber-400/40 text-sm text-amber-200 font-medium"
        >
          Showing up to {meta.limit} issues in this map area. Zoom in or apply filters to narrow
          results.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="px-4 py-2.5 rounded-card glass-panel border-rose-400/40 text-sm text-rose-200 font-medium"
        >
          {error}
        </div>
      )}

      {/* Outer frosted glass shell with strong purple/indigo underglow */}
      <div className="relative">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-6 -bottom-8 h-36 rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(ellipse 75% 65% at 50% 45%, rgba(139, 92, 246, 0.45), rgba(99, 102, 241, 0.28) 48%, transparent 78%)',
          }}
        />
        <div
          className="relative glass-panel rounded-bento p-2 sm:p-2.5"
          style={{
            boxShadow:
              'inset 0 1px 0 0 rgba(255, 255, 255, 0.32), 0 30px 90px -15px rgba(124, 58, 237, 0.45)',
          }}
        >
          <div className="rounded-[12px] overflow-hidden border border-white/[0.1]">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/[0.08] bg-white/[0.04] backdrop-blur-md">
              <div className="flex items-center gap-2" aria-hidden="true">
                <span className="w-2.5 h-2.5 rounded-full bg-white/20" />
                <span className="w-2.5 h-2.5 rounded-full bg-white/20" />
                <span className="w-2.5 h-2.5 rounded-full bg-white/20" />
              </div>
              <span className="text-[11px] font-medium tracking-wide text-ink-subtle">
                Geospatial Viewport · Bounded 200-Marker Query
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
                <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                Live
              </span>
            </div>

            <MapContainer
              center={DEFAULT_MAP_CENTER}
              zoom={DEFAULT_MAP_ZOOM}
              className="h-[420px] md:h-[520px] w-full z-0"
              scrollWheelZoom
            >
              <TileLayer attribution={OSM_TILE_ATTRIBUTION} url={OSM_TILE_URL} />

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
                      <div className="space-y-2.5 min-w-[190px] text-ink">
                        <p className="font-bold text-sm m-0 text-white">{issueLabel}</p>
                        <div className="flex flex-wrap gap-1.5">
                          <StatusBadge status={report.status} />
                          <SeverityBadge severity={report.severity} />
                        </div>
                        <Link
                          to={`/reports/${report._id}`}
                          className="inline-block text-xs font-semibold text-accent-bright underline underline-offset-2 hover:text-white"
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
      </div>
    </div>
  );
}
