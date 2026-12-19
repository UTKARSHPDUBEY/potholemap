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
      <label htmlFor={id} className="block text-sm font-medium text-ink-subtle mb-1.5">
        {label}
        {required && (
          <span aria-hidden="true" className="text-rose-300 ml-1">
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
          className={`flex-1 min-w-0 min-h-[48px] px-3.5 py-2.5 rounded-xl bg-panel-input text-ink placeholder:text-ink-secondary/70 border transition-colors ${
            error
              ? 'border-rose-400/70 bg-rose-950/20'
              : 'border-white/[0.14] hover:border-white/[0.24] focus:border-accent-soft'
          }`}
        />

        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-pressed={visible}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="min-h-[48px] px-4 py-2 rounded-xl btn-secondary-pill text-sm font-medium shrink-0 transition-colors"
        >
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>

      {hint && (
        <p id={hintId} className="mt-1.5 text-xs text-ink-secondary">
          {hint}
        </p>
      )}

      {error && (
        <p
          id={errorId}
          className="mt-1.5 text-sm font-medium text-rose-200 flex items-center gap-1.5"
        >
          <span aria-hidden="true">!</span>
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
