import { useEffect } from 'react';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import {
  createPickerDivIcon,
  DEFAULT_MAP_CENTER,
  DEFAULT_MAP_ZOOM,
  OSM_TILE_ATTRIBUTION,
  OSM_TILE_URL,
} from '../utils/issueTokens.js';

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
    <div className="glass-panel rounded-card p-1.5">
      <div className="rounded-[8px] overflow-hidden border border-white/[0.1]">
        <MapContainer center={center} zoom={zoom} className="h-[300px] w-full z-0" scrollWheelZoom>
          <TileLayer attribution={OSM_TILE_ATTRIBUTION} url={OSM_TILE_URL} />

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
    </div>
  );
}
