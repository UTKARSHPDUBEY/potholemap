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
      <div className="inline-flex items-center gap-2 text-xs text-ink-muted">
        <span className="font-semibold text-ink">Upvotes: {count}</span>
        <Link to="/login" className="text-action font-semibold underline underline-offset-2">
          Sign in to upvote
        </Link>
      </div>
    );
  }

  if (user.role !== 'citizen') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
        Upvotes: {count}
      </span>
    );
  }

  if (isOwner) {
    return (
      <span
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-surface border border-border-subtle text-xs font-medium text-ink-muted"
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
        className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-md border text-xs font-semibold transition-colors ${
          hasUpvoted
            ? 'bg-navy text-white border-navy'
            : 'bg-white text-ink border-border-strong hover:bg-surface'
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
        <span role="alert" className="text-xs text-status-openText font-medium">
          {error}
        </span>
      )}
    </div>
  );
}
