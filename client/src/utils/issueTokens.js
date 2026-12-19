import L from 'leaflet';

export const DEFAULT_MAP_CENTER = [
  Number(import.meta.env.VITE_MAP_CENTER_LAT) || 20.5937,
  Number(import.meta.env.VITE_MAP_CENTER_LNG) || 78.9629,
];

export const DEFAULT_MAP_ZOOM = Number(import.meta.env.VITE_MAP_ZOOM) || 5;

export const ISSUE_TYPE_OPTIONS = [
  { value: 'pothole', label: 'Pothole', hint: 'Road surface crater or crack' },
  { value: 'streetlight', label: 'Broken Streetlight', hint: 'Dark or flickering pole' },
  { value: 'manhole', label: 'Open Manhole', hint: 'Uncovered or damaged drain' },
  { value: 'waterlogging', label: 'Waterlogging', hint: 'Blocked drainage or flooding' },
  { value: 'other', label: 'Other Road Hazard', hint: 'Debris, signage, or barrier' },
];

export const ISSUE_TYPE_LABELS = Object.fromEntries(
  ISSUE_TYPE_OPTIONS.map((item) => [item.value, item.label])
);

// Every status pair meets WCAG AA contrast and pairs color with a distinct shape + SVG icon
export const STATUS_META = {
  open: {
    label: 'Open',
    shapeLabel: 'Circle pin',
    bgClass: 'bg-[#FEF2F2]',
    textClass: 'text-[#991B1B]',
    borderClass: 'border-[#FECACA]',
    fillHex: '#DC2626',
    strokeHex: '#FFFFFF',
    glyphColor: '#FFFFFF',
  },
  in_progress: {
    label: 'In Progress',
    shapeLabel: 'Diamond pin',
    bgClass: 'bg-[#FFFBEB]',
    textClass: 'text-[#92400E]',
    borderClass: 'border-[#FDE68A]',
    fillHex: '#D97706',
    strokeHex: '#FFFFFF',
    glyphColor: '#FFFFFF',
  },
  resolved: {
    label: 'Resolved',
    shapeLabel: 'Square pin',
    bgClass: 'bg-[#ECFDF5]',
    textClass: 'text-[#065F46]',
    borderClass: 'border-[#A7F3D0]',
    fillHex: '#059669',
    strokeHex: '#FFFFFF',
    glyphColor: '#FFFFFF',
  },
};

// Every severity pair meets WCAG AA contrast (sky -> indigo -> warm orange -> crimson)
export const SEVERITY_META = {
  low: {
    label: 'Low',
    bgClass: 'bg-[#F0F9FF]',
    textClass: 'text-[#075985]',
    borderClass: 'border-[#BAE6FD]',
    accentHex: '#0284C7',
    bars: 1,
  },
  medium: {
    label: 'Medium',
    bgClass: 'bg-[#EFF6FF]',
    textClass: 'text-[#1E40AF]',
    borderClass: 'border-[#BFDBFE]',
    accentHex: '#2563EB',
    bars: 2,
  },
  high: {
    label: 'High',
    bgClass: 'bg-[#FFF7ED]',
    textClass: 'text-[#9A3412]',
    borderClass: 'border-[#FED7AA]',
    accentHex: '#EA580C',
    bars: 3,
  },
  critical: {
    label: 'Critical',
    bgClass: 'bg-[#FEF2F2]',
    textClass: 'text-[#991B1B]',
    borderClass: 'border-[#FECACA]',
    accentHex: '#DC2626',
    bars: 4,
  },
};

function buildMarkerSvg(status, severity) {
  const statusInfo = STATUS_META[status] || STATUS_META.open;
  const severityInfo = SEVERITY_META[severity] || SEVERITY_META.medium;

  let shapeSvg = '';
  let glyphSvg = '';

  if (status === 'in_progress') {
    shapeSvg = `<polygon points="19,3 35,19 19,35 3,19" fill="${statusInfo.fillHex}" stroke="${statusInfo.strokeHex}" stroke-width="2.5" />`;
    glyphSvg = `<path d="M19 11.5v7.5l4.2 2.2" stroke="${statusInfo.glyphColor}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none" />`;
  } else if (status === 'resolved') {
    shapeSvg = `<rect x="4.5" y="4.5" width="29" height="29" rx="7" fill="${statusInfo.fillHex}" stroke="${statusInfo.strokeHex}" stroke-width="2.5" />`;
    glyphSvg = `<path d="M12 19.5l4.5 4.5 9.5-9.5" stroke="${statusInfo.glyphColor}" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" fill="none" />`;
  } else {
    shapeSvg = `<circle cx="19" cy="19" r="14.5" fill="${statusInfo.fillHex}" stroke="${statusInfo.strokeHex}" stroke-width="2.5" />`;
    glyphSvg = `<path d="M19 11.5v8.5" stroke="${statusInfo.glyphColor}" stroke-width="2.7" stroke-linecap="round" /><circle cx="19" cy="24.8" r="1.6" fill="${statusInfo.glyphColor}" />`;
  }

  // Top-right severity pip provides a non-color numeric + ring indicator alongside status shape
  const severityBadge = `<circle cx="31.5" cy="7.5" r="6.5" fill="#FFFFFF" stroke="${severityInfo.accentHex}" stroke-width="2" /><text x="31.5" y="10.5" text-anchor="middle" font-family="system-ui, sans-serif" font-size="8.5" font-weight="800" fill="${severityInfo.accentHex}">${severityInfo.bars}</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40" style="filter: drop-shadow(0 3px 6px rgba(15,23,42,0.28));" aria-hidden="true">${shapeSvg}${glyphSvg}${severityBadge}</svg>`;
}

export function createIssueDivIcon(report) {
  return L.divIcon({
    className: 'pothole-marker-icon',
    html: buildMarkerSvg(report.status, report.severity),
    iconSize: [40, 40],
    iconAnchor: [20, 20],
    popupAnchor: [0, -18],
  });
}

export function createPickerDivIcon() {
  return L.divIcon({
    className: 'pothole-marker-icon',
    html: `<svg xmlns="http://www.w3.org/2000/svg" width="38" height="46" viewBox="0 0 38 46" style="filter: drop-shadow(0 4px 8px rgba(37,99,235,0.35));" aria-hidden="true">
      <path d="M19 2C10.7 2 4 8.7 4 17c0 10.6 15 26 15 26s15-15.4 15-26c0-8.3-6.7-15-15-15Z" fill="#2563EB" stroke="#FFFFFF" stroke-width="2.5"/>
      <circle cx="19" cy="17" r="5.5" fill="#FFFFFF"/>
    </svg>`,
    iconSize: [38, 46],
    iconAnchor: [19, 44],
  });
}
