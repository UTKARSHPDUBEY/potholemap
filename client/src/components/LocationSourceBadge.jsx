export function LocationSourceBadge({ source }) {
  const isDevice = source === 'device';

  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface border border-border-subtle text-xs font-medium text-ink whitespace-nowrap shrink-0">
      {isDevice ? (
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className="w-3.5 h-3.5 text-action shrink-0"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        >
          <circle cx="8" cy="8" r="3" />
          <path strokeLinecap="round" d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2" />
        </svg>
      ) : (
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className="w-3.5 h-3.5 text-navy shrink-0"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M8 14s-4-3.5-4-6.5a4 4 0 1 1 8 0C12 10.5 8 14 8 14Z"
          />
          <circle cx="8" cy="7.5" r="1.2" fill="currentColor" />
        </svg>
      )}
      <span>{isDevice ? 'Device GPS' : 'Manual pin'}</span>
    </span>
  );
}
