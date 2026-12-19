import { useState } from 'react';

export function ReportThumbnail({ src, alt, className = '', aspectClass = 'aspect-video' }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt || 'Road issue photo unavailable'}
        className={`${aspectClass} w-full bg-surface border border-border-subtle flex flex-col items-center justify-center gap-1 text-ink-muted ${className}`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="w-7 h-7 opacity-60"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        >
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <circle cx="8.5" cy="10" r="1.5" />
          <path strokeLinecap="round" strokeLinejoin="round" d="m21 16-5-5-6 6-3-3-4 4" />
        </svg>
        <span className="text-[11px] font-medium">Photo unavailable</span>
      </div>
    );
  }

  return (
    <div className={`${aspectClass} w-full overflow-hidden bg-surface ${className}`}>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />
    </div>
  );
}
