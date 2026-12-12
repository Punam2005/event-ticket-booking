import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import FormField, { inputClass } from '../components/FormField';
import { useAuth } from '../context/AuthContext';

const MIN_PASSWORD = 8;

/** Turns the API's [{ field, message }] list into { field: message }. */
const byField = (details = []) => Object.fromEntries(details.map((d) => [d.field, d.message]));

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (form.password.length < MIN_PASSWORD) {
      setFieldErrors({ password: `Use at least ${MIN_PASSWORD} characters` });
      return;
    }
    setSubmitting(true);
    setError(null);
    setFieldErrors({});
    try {
      await register(form);
      navigate('/', { replace: true });
    } catch (err) {
      setFieldErrors(byField(err.details));
      setError(err.details ? null : err.message);
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="It takes a minute, and your bookings stay in one place."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-ink underline underline-offset-4">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <FormField label="Full name" error={fieldErrors.name}>
          {(p) => <input {...p} autoComplete="name" required value={form.name} onChange={set('name')} className={inputClass} />}
        </FormField>
        <FormField label="Email" error={fieldErrors.email}>
          {(p) => <input {...p} type="email" autoComplete="email" required value={form.email} onChange={set('email')} className={inputClass} />}
        </FormField>
        <FormField label="Password" error={fieldErrors.password} hint={`At least ${MIN_PASSWORD} characters`}>
          {(p) => (
            <input {...p} type="password" autoComplete="new-password" required value={form.password} onChange={set('password')} className={inputClass} />
          )}
        </FormField>
        {error && (
          <p role="alert" className="rounded-lg bg-alert/10 px-3 py-2 text-sm font-medium text-alert">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-full bg-ink py-3 font-semibold text-white hover:bg-ink-soft disabled:opacity-60"
        >
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </AuthShell>
  );
}
