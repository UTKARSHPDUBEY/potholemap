import { useEffect } from 'react';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { createPickerDivIcon, DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM } from '../utils/issueTokens.js';

function MapClickHandler({ onSelect }) {
  useMapEvents({
    click(event) {
      onSelect(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

function RecenterOnCoords({ lat, lng, zoom }) {
  const map = useMap();

  useEffect(() => {
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      map.setView([lat, lng], Math.max(map.getZoom(), zoom));
    }
  }, [lat, lng, zoom, map]);

  return null;
}

export function LocationPickerMap({ lat, lng, onSelect }) {
  const hasCoords = Number.isFinite(lat) && Number.isFinite(lng);
  const center = hasCoords ? [lat, lng] : DEFAULT_MAP_CENTER;
  const zoom = hasCoords ? 16 : DEFAULT_MAP_ZOOM;

  return (
    <div className="rounded-panel overflow-hidden border border-border-strong shadow-sm bg-white">
      <div className="px-3.5 py-2 bg-surface border-b border-border-subtle text-xs font-medium text-ink-muted flex items-center justify-between gap-2">
        <span>Click anywhere on the map or drag the blue pin to adjust location</span>
        {hasCoords && (
          <span className="font-semibold text-ink tabular-nums">
            {lat.toFixed(5)}, {lng.toFixed(5)}
          </span>
        )}
      </div>
      <MapContainer center={center} zoom={zoom} className="h-[320px] w-full z-0" scrollWheelZoom>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <RecenterOnCoords lat={lat} lng={lng} zoom={16} />
        <MapClickHandler onSelect={onSelect} />

        {hasCoords && (
          <Marker
            position={[lat, lng]}
            icon={createPickerDivIcon()}
            draggable
            eventHandlers={{
              dragend(event) {
                const pos = event.target.getLatLng();
                onSelect(pos.lat, pos.lng);
              },
            }}
          />
        )}
      </MapContainer>
    </div>
  );
}
