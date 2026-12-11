export function FormField({
  id,
  name,
  label,
  type = 'text',
  value,
  onChange,
  onBlur,
  error,
  hint,
  autoComplete,
  spellCheck,
  enterKeyHint,
  required = false,
  inputRef,
}) {
  const hintId = hint ? `${id}-hint` : null;
  const errorId = error ? `${id}-error` : null;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className="mb-4">
      <label htmlFor={id} className="block text-sm font-semibold text-ink mb-1">
        {label}
        {required && (
          <span aria-hidden="true" className="text-status-openText ml-0.5">
            *
          </span>
        )}
      </label>

      <input
        ref={inputRef}
        id={id}
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        autoComplete={autoComplete}
        spellCheck={spellCheck}
        enterKeyHint={enterKeyHint}
        required={required}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={describedBy}
        className={`w-full min-h-[48px] px-3 py-2 rounded-md bg-white text-ink border ${
          error ? 'border-status-openBorder bg-status-openBg/30' : 'border-border-strong'
        }`}
      />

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
