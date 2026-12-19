import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { FormField } from '../components/FormField.jsx';
import { AlertCircleIcon, ShieldCheckIcon } from '../components/Icons.jsx';
import { PasswordField } from '../components/PasswordField.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { getUtf8ByteLength, registerFormSchema } from '../validators/authSchemas.js';

export function RegisterPage() {
  const { user, loading, register } = useAuth();
  const navigate = useNavigate();

  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [touched, setTouched] = useState({ name: false, email: false, password: false });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const nameRef = useRef(null);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  useEffect(() => {
    document.title = 'Register | PotholeMap';
  }, []);

  if (!loading && user) {
    return <Navigate to="/account" replace />;
  }

  const validateSingleField = (field, nextValues) => {
    const result = registerFormSchema.safeParse(nextValues);
    if (result.success) return '';
    const issue = result.error.issues.find((item) => item.path[0] === field);
    return issue ? issue.message : '';
  };

  const handleChange = (field) => (event) => {
    const nextValues = { ...values, [field]: event.target.value };
    setValues(nextValues);
    setServerError('');

    if (touched[field] || errors[field]) {
      const msg = validateSingleField(field, nextValues);
      setErrors((prev) => ({ ...prev, [field]: msg }));
    }
  };

  const handleBlur = (field) => () => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const msg = validateSingleField(field, values);
    setErrors((prev) => ({ ...prev, [field]: msg }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError('');

    const result = registerFormSchema.safeParse(values);
    if (!result.success) {
      const nextErrors = {};
      for (const issue of result.error.issues) {
        const key = issue.path[0];
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setTouched({ name: true, email: true, password: true });
      setErrors(nextErrors);

      if (nextErrors.name) nameRef.current?.focus();
      else if (nextErrors.email) emailRef.current?.focus();
      else if (nextErrors.password) passwordRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await register(result.data);
      navigate('/account', { replace: true });
    } catch (err) {
      setServerError(err.message || 'Unable to create account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const passwordBytes = getUtf8ByteLength(values.password);

  return (
    <section aria-labelledby="register-heading" className="max-w-md mx-auto py-4 sm:py-8">
      <div className="bg-white/95 backdrop-blur-sm border border-border-subtle rounded-panel p-6 sm:p-8 shadow-card">
        <div className="flex items-center gap-3 mb-4">
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-action-soft text-action border border-[#BFDBFE]">
            <ShieldCheckIcon className="w-5 h-5" />
          </span>
          <div>
            <h1 id="register-heading" className="text-2xl font-extrabold text-ink">
              Create citizen account
            </h1>
            <p className="text-xs text-ink-muted">
              Report hazards, pin GPS coordinates, and upvote repairs
            </p>
          </div>
        </div>

        {serverError && (
          <div
            role="alert"
            className="mt-4 p-3.5 rounded-xl bg-status-openBg border border-status-openBorder text-sm font-semibold text-status-openText flex items-center gap-2"
          >
            <AlertCircleIcon className="w-4 h-4 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-6">
          <FormField
            id="register-name"
            name="name"
            label="Full name"
            type="text"
            value={values.name}
            onChange={handleChange('name')}
            onBlur={handleBlur('name')}
            error={errors.name}
            autoComplete="name"
            enterKeyHint="next"
            required
            inputRef={nameRef}
          />

          <FormField
            id="register-email"
            name="email"
            label="Email address"
            type="email"
            value={values.email}
            onChange={handleChange('email')}
            onBlur={handleBlur('email')}
            error={errors.email}
            autoComplete="username"
            spellCheck={false}
            enterKeyHint="next"
            required
            inputRef={emailRef}
          />

          <PasswordField
            id="register-password"
            name="password"
            label="Password"
            value={values.password}
            onChange={handleChange('password')}
            onBlur={handleBlur('password')}
            error={errors.password}
            hint={`Minimum 8 characters, maximum 72 UTF-8 bytes (${passwordBytes}/72 bytes used).`}
            autoComplete="new-password"
            enterKeyHint="done"
            required
            inputRef={passwordRef}
          />

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-action text-white font-semibold hover:bg-action-hover disabled:opacity-60 transition-colors shadow-sm cursor-pointer"
          >
            {submitting ? 'Creating account…' : 'Create Citizen Account'}
          </button>
        </form>

        <p className="mt-6 pt-4 border-t border-border-subtle text-sm text-ink-muted text-center">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-action hover:text-action-hover underline underline-offset-2"
          >
            Sign in
          </Link>
        </p>
      </div>
    </section>
  );
}
