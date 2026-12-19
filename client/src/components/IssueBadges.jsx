import { SEVERITY_META, STATUS_META } from '../utils/issueTokens.js';

export function StatusBadge({ status }) {
  const info = STATUS_META[status] || STATUS_META.open;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold ${info.bgClass} ${info.textClass} ${info.borderClass}`}
    >
      {status === 'in_progress' && (
        <svg aria-hidden="true" viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0" fill="none">
          <polygon points="8,1.5 14.5,8 8,14.5 1.5,8" stroke="currentColor" strokeWidth="1.75" />
          <path d="M8 5v3l2 1.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      )}
      {status === 'resolved' && (
        <svg aria-hidden="true" viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0" fill="none">
          <rect
            x="2"
            y="2"
            width="12"
            height="12"
            rx="3"
            stroke="currentColor"
            strokeWidth="1.75"
          />
          <path
            d="M5 8.3l2 2 4-4.3"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
      {status !== 'in_progress' && status !== 'resolved' && (
        <svg aria-hidden="true" viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0" fill="none">
          <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.75" />
          <path d="M8 4.8v3.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="8" cy="11" r="0.9" fill="currentColor" />
        </svg>
      )}
      <span>{info.label}</span>
    </span>
  );
}

export function SeverityBadge({ severity }) {
  const info = SEVERITY_META[severity] || SEVERITY_META.medium;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold ${info.bgClass} ${info.textClass} ${info.borderClass}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        className="w-3.5 h-3.5 shrink-0"
        fill="currentColor"
      >
        <rect x="1.5" y="10" width="2.5" height="4" rx="0.5" opacity="1" />
        <rect x="5" y="7.5" width="2.5" height="6.5" rx="0.5" opacity={info.bars >= 2 ? 1 : 0.25} />
        <rect x="8.5" y="5" width="2.5" height="9" rx="0.5" opacity={info.bars >= 3 ? 1 : 0.25} />
        <rect
          x="12"
          y="2.5"
          width="2.5"
          height="11.5"
          rx="0.5"
          opacity={info.bars >= 4 ? 1 : 0.25}
        />
      </svg>
      <span>{info.label}</span>
    </span>
  );
}
