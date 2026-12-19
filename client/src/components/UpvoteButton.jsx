import { useState } from 'react';
import { Link } from 'react-router-dom';
import { upvoteReport } from '../api/reportApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ArrowUpIcon } from './Icons.jsx';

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
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface border border-border-subtle font-semibold text-ink tabular-nums">
          <ArrowUpIcon className="w-3.5 h-3.5 text-ink-muted" />
          {count}
        </span>
        <Link
          to="/login"
          className="text-action font-semibold hover:text-action-hover underline underline-offset-2 whitespace-nowrap"
        >
          Sign in to upvote
        </Link>
      </div>
    );
  }

  if (user.role !== 'citizen') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface border border-border-subtle text-xs font-semibold text-ink-muted tabular-nums">
        <ArrowUpIcon className="w-3.5 h-3.5" />
        <span>{count} upvotes</span>
      </span>
    );
  }

  if (isOwner) {
    return (
      <span
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface border border-border-subtle text-xs font-medium text-ink-muted whitespace-nowrap tabular-nums"
        title="You cannot upvote your own report"
      >
        <ArrowUpIcon className="w-3.5 h-3.5" />
        <span>
          Your report · {count} upvote{count === 1 ? '' : 's'}
        </span>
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
        className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-full border text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
          hasUpvoted
            ? 'bg-action text-white border-action shadow-sm'
            : 'bg-white text-ink border-border-strong hover:bg-action-soft hover:border-action hover:text-action cursor-pointer'
        } disabled:opacity-90`}
      >
        <ArrowUpIcon className="w-3.5 h-3.5 shrink-0" filled={hasUpvoted} />
        <span>
          {hasUpvoted ? 'Upvoted' : submitting ? 'Upvoting…' : 'Upvote'} · {count}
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
