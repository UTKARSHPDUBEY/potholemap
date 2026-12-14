import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { FormField } from '../components/FormField.jsx';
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
    <section aria-labelledby="login-heading" className="max-w-md mx-auto py-4">
      <div className="bg-white border border-border-subtle border-t-4 border-t-navy rounded-card shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-border-subtle bg-surface/50">
          <h1 id="login-heading" className="text-2xl font-bold text-ink">
            Sign in to PotholeMap
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Use your registered citizen or seeded admin account.
          </p>
        </div>

        <div className="p-6">
          {serverError && (
            <div
              role="alert"
              className="mb-5 p-3 rounded-md bg-status-openBg border border-status-openBorder text-sm font-medium text-status-openText flex items-center gap-2"
            >
              <span aria-hidden="true" className="font-bold">
                !
              </span>
              <span>{serverError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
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
              className="w-full min-h-[48px] px-4 py-2.5 rounded-md bg-action text-white font-semibold hover:bg-action-hover disabled:opacity-60 shadow-sm transition-colors"
            >
              {submitting ? 'Signing in…' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-border-subtle text-sm text-ink-muted">
            New to PotholeMap?{' '}
            <Link to="/register" className="font-semibold text-action underline underline-offset-2">
              Create a citizen account
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
