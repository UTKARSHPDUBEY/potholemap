import { SEVERITY_META, STATUS_META } from '../utils/issueTokens.js';
import { AlertCircleIcon, CheckCircleIcon, ClockIcon } from './Icons.jsx';

export function StatusBadge({ status }) {
  const info = STATUS_META[status] || STATUS_META.open;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold whitespace-nowrap shrink-0 ${info.bgClass} ${info.textClass} ${info.borderClass}`}
    >
      {status === 'in_progress' && <ClockIcon className="w-3.5 h-3.5 shrink-0" />}
      {status === 'resolved' && <CheckCircleIcon className="w-3.5 h-3.5 shrink-0" />}
      {status !== 'in_progress' && status !== 'resolved' && (
        <AlertCircleIcon className="w-3.5 h-3.5 shrink-0" />
      )}
      <span>{info.label}</span>
    </span>
  );
}

export function SeverityBadge({ severity }) {
  const info = SEVERITY_META[severity] || SEVERITY_META.medium;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 ${info.bgClass} ${info.textClass} ${info.borderClass}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        className="w-3.5 h-3.5 shrink-0"
        fill="currentColor"
      >
        <rect x="1.5" y="10" width="2.5" height="4" rx="0.6" opacity="1" />
        <rect x="5" y="7.5" width="2.5" height="6.5" rx="0.6" opacity={info.bars >= 2 ? 1 : 0.25} />
        <rect x="8.5" y="5" width="2.5" height="9" rx="0.6" opacity={info.bars >= 3 ? 1 : 0.25} />
        <rect
          x="12"
          y="2.5"
          width="2.5"
          height="11.5"
          rx="0.6"
          opacity={info.bars >= 4 ? 1 : 0.25}
        />
      </svg>
      <span>{info.label}</span>
    </span>
  );
}
