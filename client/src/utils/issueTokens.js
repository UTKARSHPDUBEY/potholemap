import L from 'leaflet';

export const DEFAULT_MAP_CENTER = [
  Number(import.meta.env.VITE_MAP_CENTER_LAT) || 20.5937,
  Number(import.meta.env.VITE_MAP_CENTER_LNG) || 78.9629,
];

export const DEFAULT_MAP_ZOOM = Number(import.meta.env.VITE_MAP_ZOOM) || 5;

export const DARK_TILE_URL = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';
export const DARK_TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>';

export const ISSUE_TYPE_OPTIONS = [
  { value: 'pothole', label: 'Pothole' },
  { value: 'streetlight', label: 'Broken Streetlight' },
  { value: 'manhole', label: 'Open Manhole' },
  { value: 'waterlogging', label: 'Waterlogging' },
  { value: 'other', label: 'Other Road Hazard' },
];

export const ISSUE_TYPE_LABELS = Object.fromEntries(
  ISSUE_TYPE_OPTIONS.map((item) => [item.value, item.label])
);

// High-contrast semantic status pills & distinct marker geometry (circle / diamond / square)
export const STATUS_META = {
  open: {
    label: 'Open',
    shapeLabel: 'Circle pin',
    bgClass: 'bg-rose-500/15',
    textClass: 'text-rose-200',
    borderClass: 'border-rose-400/45',
    fillHex: '#E11D48',
    strokeHex: '#FFF1F2',
    glyphColor: '#FFFFFF',
  },
  in_progress: {
    label: 'In Progress',
    shapeLabel: 'Diamond pin',
    bgClass: 'bg-amber-500/15',
    textClass: 'text-amber-200',
    borderClass: 'border-amber-400/45',
    fillHex: '#F59E0B',
    strokeHex: '#07070B',
    glyphColor: '#07070B',
  },
  resolved: {
    label: 'Resolved',
    shapeLabel: 'Square pin',
    bgClass: 'bg-emerald-500/15',
    textClass: 'text-emerald-200',
    borderClass: 'border-emerald-400/45',
    fillHex: '#10B981',
    strokeHex: '#07070B',
    glyphColor: '#07070B',
  },
};

// High-contrast semantic severity pills (sky -> indigo -> orange -> rose) + bar count
export const SEVERITY_META = {
  low: {
    label: 'Low',
    bgClass: 'bg-sky-500/15',
    textClass: 'text-sky-200',
    borderClass: 'border-sky-400/40',
    accentHex: '#38BDF8',
    bars: 1,
  },
  medium: {
    label: 'Medium',
    bgClass: 'bg-indigo-500/15',
    textClass: 'text-indigo-200',
    borderClass: 'border-indigo-400/40',
    accentHex: '#818CF8',
    bars: 2,
  },
  high: {
    label: 'High',
    bgClass: 'bg-orange-500/15',
    textClass: 'text-orange-200',
    borderClass: 'border-orange-400/45',
    accentHex: '#FB923C',
    bars: 3,
  },
  critical: {
    label: 'Critical',
    bgClass: 'bg-rose-500/15',
    textClass: 'text-rose-200',
    borderClass: 'border-rose-400/50',
    accentHex: '#FB7185',
    bars: 4,
  },
};

function buildMarkerSvg(status, severity) {
  const statusInfo = STATUS_META[status] || STATUS_META.open;
  const severityInfo = SEVERITY_META[severity] || SEVERITY_META.medium;

  let shapeSvg = '';
  let glyphSvg = '';

  if (status === 'in_progress') {
    shapeSvg = `<polygon points="18,3 33,18 18,33 3,18" fill="${statusInfo.fillHex}" stroke="${statusInfo.strokeHex}" stroke-width="2.2" />`;
    glyphSvg = `<path d="M18 11v7l4 2" stroke="${statusInfo.glyphColor}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none" />`;
  } else if (status === 'resolved') {
    shapeSvg = `<rect x="4" y="4" width="28" height="28" rx="6" fill="${statusInfo.fillHex}" stroke="${statusInfo.strokeHex}" stroke-width="2.2" />`;
    glyphSvg = `<path d="M11 18.5l4.5 4.5 9.5-9.5" stroke="${statusInfo.glyphColor}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none" />`;
  } else {
    shapeSvg = `<circle cx="18" cy="18" r="14" fill="${statusInfo.fillHex}" stroke="${statusInfo.strokeHex}" stroke-width="2.2" />`;
    glyphSvg = `<path d="M18 11v8" stroke="${statusInfo.glyphColor}" stroke-width="2.6" stroke-linecap="round" /><circle cx="18" cy="23.5" r="1.5" fill="${statusInfo.glyphColor}" />`;
  }

  const severityBadge = `<circle cx="29" cy="7" r="6" fill="#0F0F16" stroke="${severityInfo.accentHex}" stroke-width="2" /><text x="29" y="10" text-anchor="middle" font-size="8" font-weight="700" fill="${severityInfo.accentHex}">${severityInfo.bars}</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 36 36" aria-hidden="true">${shapeSvg}${glyphSvg}${severityBadge}</svg>`;
}

export function createIssueDivIcon(report) {
  return L.divIcon({
    className: 'pothole-marker-icon',
    html: buildMarkerSvg(report.status, report.severity),
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    popupAnchor: [0, -16],
  });
}

export function createPickerDivIcon() {
  return L.divIcon({
    className: 'pothole-marker-icon',
    html: `<svg xmlns="http://www.w3.org/2000/svg" width="34" height="42" viewBox="0 0 34 42" aria-hidden="true">
      <path d="M17 2C9.8 2 4 7.8 4 15c0 9.6 13 24 13 24s13-14.4 13-24c0-7.2-5.8-13-13-13Z" fill="#7C3AED" stroke="#F8FAFC" stroke-width="2.2"/>
      <circle cx="17" cy="15" r="5" fill="#F8FAFC"/>
    </svg>`,
    iconSize: [34, 42],
    iconAnchor: [17, 40],
  });
}
