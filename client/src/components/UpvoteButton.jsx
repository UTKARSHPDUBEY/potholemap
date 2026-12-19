import { useState } from 'react';
import { Link } from 'react-router-dom';
import { upvoteReport } from '../api/reportApi.js';
import { useAuth } from '../context/AuthContext.jsx';

export function UpvoteButton({ report, onUpdated }) {
  const { user } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const upvotes = Array.isArray(report.upvotes) ? report.upvotes : [];
  const count = upvotes.length;
  const authorId =
    typeof report.submittedBy === 'object' ? report.submittedBy?._id : report.submittedBy;
  const isOwner = Boolean(user && authorId && authorId.toString() === user.id);
  const hasUpvoted = Boolean(user && upvotes.some((uid) => uid.toString() === user.id));

  const handleUpvote = async () => {
    setSubmitting(true);
    setError('');
    try {
      const result = await upvoteReport(report._id);
      onUpdated?.(report._id, result.upvotes);
    } catch (err) {
      setError(err.message || 'Unable to upvote right now.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="inline-flex items-center gap-2 text-xs text-ink-secondary">
        <span className="font-semibold text-ink">Upvotes: {count}</span>
        <Link
          to="/login"
          className="text-accent-bright font-medium underline underline-offset-2 hover:text-white"
        >
          Sign in to upvote
        </Link>
      </div>
    );
  }

  if (user.role !== 'citizen') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary">
        Upvotes: {count}
      </span>
    );
  }

  if (isOwner) {
    return (
      <span
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.08] text-xs font-medium text-ink-secondary"
        title="You cannot upvote your own report"
      >
        Your report · {count} upvote{count === 1 ? '' : 's'}
      </span>
    );
  }

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={handleUpvote}
        disabled={submitting || hasUpvoted}
        aria-pressed={hasUpvoted}
        className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
          hasUpvoted ? 'btn-primary-pill' : 'btn-secondary-pill'
        } disabled:opacity-80`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className="w-3.5 h-3.5"
          fill={hasUpvoted ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth="1.6"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M8 2.5 3.5 8H6.5v5.5h3V8h3L8 2.5Z"
          />
        </svg>
        <span>
          {hasUpvoted ? 'Upvoted' : submitting ? 'Upvoting…' : 'Upvote'} ({count})
        </span>
      </button>

      {error && (
        <span role="alert" className="text-xs text-rose-200 font-medium">
          {error}
        </span>
      )}
    </div>
  );
}
