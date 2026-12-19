import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { FormField } from '../components/FormField.jsx';
import { AlertCircleIcon, MapPinIcon } from '../components/Icons.jsx';
import { PasswordField } from '../components/PasswordField.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { loginFormSchema } from '../validators/authSchemas.js';

export function LoginPage() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget = location.state?.from?.pathname || '/account';

  const [values, setValues] = useState({ email: '', password: '' });
  const [touched, setTouched] = useState({ email: false, password: false });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  useEffect(() => {
    document.title = 'Sign In | PotholeMap';
  }, []);

  if (!loading && user) {
    return <Navigate to={redirectTarget} replace />;
  }

  const validateSingleField = (field, nextValues) => {
    const result = loginFormSchema.safeParse(nextValues);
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

    const result = loginFormSchema.safeParse(values);
    if (!result.success) {
      const nextErrors = {};
      for (const issue of result.error.issues) {
        const key = issue.path[0];
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setTouched({ email: true, password: true });
      setErrors(nextErrors);

      if (nextErrors.email) emailRef.current?.focus();
      else if (nextErrors.password) passwordRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await login(result.data);
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setServerError(err.message || 'Unable to sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section aria-labelledby="login-heading" className="max-w-md mx-auto py-4 sm:py-8">
      <div className="bg-white/95 backdrop-blur-sm border border-border-subtle rounded-panel p-6 sm:p-8 shadow-card">
        <div className="flex items-center gap-3 mb-4">
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-action-soft text-action border border-[#BFDBFE]">
            <MapPinIcon className="w-5 h-5" />
          </span>
          <div>
            <h1 id="login-heading" className="text-2xl font-extrabold text-ink">
              Welcome back
            </h1>
            <p className="text-xs text-ink-muted">Sign in to your citizen or admin account</p>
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
            id="login-email"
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
            id="login-password"
            name="password"
            label="Password"
            value={values.password}
            onChange={handleChange('password')}
            onBlur={handleBlur('password')}
            error={errors.password}
            autoComplete="current-password"
            enterKeyHint="done"
            required
            inputRef={passwordRef}
          />

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-action text-white font-semibold hover:bg-action-hover disabled:opacity-60 transition-colors shadow-sm cursor-pointer"
          >
            {submitting ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 pt-4 border-t border-border-subtle text-sm text-ink-muted text-center">
          New to PotholeMap?{' '}
          <Link
            to="/register"
            className="font-semibold text-action hover:text-action-hover underline underline-offset-2"
          >
            Create a citizen account
          </Link>
        </p>
      </div>
    </section>
  );
}
