import { GpsIcon, MapPinIcon } from './Icons.jsx';

export function LocationSourceBadge({ source }) {
  const isDevice = source === 'device';

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-xs font-semibold whitespace-nowrap shrink-0 ${
        isDevice
          ? 'bg-action-soft border-[#BFDBFE] text-[#1E40AF]'
          : 'bg-surface border-border-subtle text-ink'
      }`}
    >
      {isDevice ? (
        <GpsIcon className="w-3.5 h-3.5 shrink-0" />
      ) : (
        <MapPinIcon className="w-3.5 h-3.5 shrink-0" />
      )}
      <span>{isDevice ? 'Device GPS' : 'Manual pin'}</span>
    </span>
  );
}
