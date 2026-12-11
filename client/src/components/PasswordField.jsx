import { useState } from 'react';

export function PasswordField({
  id,
  name,
  label,
  value,
  onChange,
  onBlur,
  error,
  hint,
  autoComplete,
  enterKeyHint = 'done',
  required = true,
  inputRef,
}) {
  const [visible, setVisible] = useState(false);

  const hintId = hint ? `${id}-hint` : null;
  const errorId = error ? `${id}-error` : null;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className="mb-5">
      <label htmlFor={id} className="block text-sm font-semibold text-ink mb-1">
        {label}
        {required && (
          <span aria-hidden="true" className="text-status-openText ml-0.5">
            *
          </span>
        )}
      </label>

      <div className="flex items-stretch gap-2">
        <input
          ref={inputRef}
          id={id}
          name={name}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          autoComplete={autoComplete}
          enterKeyHint={enterKeyHint}
          required={required}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={describedBy}
          className={`flex-1 min-w-0 min-h-[48px] px-3 py-2 rounded-md bg-white text-ink border ${
            error ? 'border-status-openBorder bg-status-openBg/30' : 'border-border-strong'
          }`}
        />

        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-pressed={visible}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="min-h-[48px] px-3 py-2 rounded-md border border-border-strong bg-white text-sm font-medium text-ink hover:bg-surface shrink-0"
        >
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>

      {hint && (
        <p id={hintId} className="mt-1 text-xs text-ink-muted">
          {hint}
        </p>
      )}

      {error && (
        <p
          id={errorId}
          className="mt-1 text-sm font-medium text-status-openText flex items-center gap-1.5"
        >
          <span aria-hidden="true">!</span>
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
