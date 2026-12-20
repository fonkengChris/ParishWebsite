import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import PageHeader from '../components/ui/PageHeader';
import PasswordInput from '../components/PasswordInput';
import { Alert, Field } from '../components/ui/Form';
import { card, primaryButton, secondaryButton } from '../components/ui/styles';
import { authAPI } from '../services/api';
import { getStoredUser } from '../utils/auth';
import { hasAdminAccess } from '../utils/permissions';

/**
 * Change password. The rules match the backend (routes/auth.js): accounts that can manage
 * parish content need a strong password (utils/passwordValidation.js); parishioners need at
 * least 6 characters. They're shown up front and ticked off as you type.
 */
type Rule = { label: string; ok: (p: string) => boolean };

const STAFF_RULES: Rule[] = [
  { label: 'At least 8 characters', ok: (p) => p.length >= 8 },
  { label: 'An uppercase letter', ok: (p) => /[A-Z]/.test(p) },
  { label: 'A lowercase letter', ok: (p) => /[a-z]/.test(p) },
  { label: 'A number', ok: (p) => /[0-9]/.test(p) },
  { label: 'A symbol, such as ! or #', ok: (p) => /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(p) },
];
const MEMBER_RULES: Rule[] = [{ label: 'At least 6 characters', ok: (p) => p.length >= 6 }];

export default function ChangePassword() {
  const navigate = useNavigate();
  const user = getStoredUser();
  const rules = user && hasAdminAccess(user) ? STAFF_RULES : MEMBER_RULES;
  const [formData, setFormData] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [errorList, setErrorList] = useState<string[]>([]);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
    if (errorList.length) setErrorList([]);
    if (success) setSuccess(false);
  };

  const validateForm = (): boolean => {
    if (!formData.currentPassword) {
      setError('Please enter your current password.');
      return false;
    }
    const failed = rules.filter((r) => !r.ok(formData.newPassword));
    if (failed.length) {
      setError('Your new password needs:');
      setErrorList(failed.map((r) => r.label));
      return false;
    }
    if (formData.newPassword !== formData.confirmPassword) {
      setError('The two new passwords don’t match.');
      return false;
    }
    if (formData.currentPassword === formData.newPassword) {
      setError('Choose a new password that is different from your current one.');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setErrorList([]);
    setSuccess(false);
    if (!validateForm()) return;

    setLoading(true);
    try {
      await authAPI.changePassword(formData.currentPassword, formData.newPassword);
      setSuccess(true);
      setFormData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setTimeout(() => navigate('/profile'), 2000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Your password could not be changed. Please try again.');
      // The server lists each rule a password failed
      setErrorList(Array.isArray(err.response?.data?.errors) ? err.response.data.errors : []);
    } finally {
      setLoading(false);
    }
  };

  const matches = formData.confirmPassword.length > 0 && formData.confirmPassword === formData.newPassword;

  return (
    <Layout>
      <PageHeader eyebrow="Your account" title="Change password" intro="Choose a new password for signing in to the parish website." />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <div className="max-w-xl">
          {!user ? (
            <div className={`${card} p-8`}>
              <p className="text-ink">Please sign in first.</p>
              <Link to="/login" className={`mt-5 ${primaryButton}`}>
                Sign in
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className={`${card} p-6 sm:p-8 space-y-5`}>
              {success && <Alert tone="success">Your password has been changed. Taking you back to your profile…</Alert>}
              {error && (
                <Alert tone="error">
                  {error}
                  {errorList.length > 0 && (
                    <ul className="mt-2 list-disc pl-5">
                      {errorList.map((e) => (
                        <li key={e}>{e}</li>
                      ))}
                    </ul>
                  )}
                </Alert>
              )}

              <Field id="currentPassword" label="Current password">
                <PasswordInput id="currentPassword" name="currentPassword" autoComplete="current-password" value={formData.currentPassword} onChange={handleChange} required />
              </Field>

              <Field id="newPassword" label="New password">
                <PasswordInput
                  id="newPassword"
                  name="newPassword"
                  autoComplete="new-password"
                  value={formData.newPassword}
                  onChange={handleChange}
                  aria-describedby="password-rules"
                  required
                />
              </Field>
              <ul id="password-rules" className="grid sm:grid-cols-2 gap-x-6 gap-y-1.5 text-sm" aria-label="Your new password needs">
                {rules.map((r) => {
                  const ok = r.ok(formData.newPassword);
                  return (
                    <li key={r.label} className={`flex items-center gap-2 ${ok ? 'text-primary-800' : 'text-ink-soft'}`}>
                      <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                        {ok ? <path d="M5 13l4 4L19 7" /> : <circle cx="12" cy="12" r="7" strokeWidth="2" />}
                      </svg>
                      {r.label}
                      <span className="sr-only">{ok ? ' (done)' : ' (still needed)'}</span>
                    </li>
                  );
                })}
              </ul>

              <Field
                id="confirmPassword"
                label="New password again"
                hint={formData.confirmPassword ? (matches ? 'The passwords match.' : 'The passwords don’t match yet.') : undefined}
              >
                <PasswordInput
                  id="confirmPassword"
                  name="confirmPassword"
                  autoComplete="new-password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  aria-describedby={formData.confirmPassword ? 'confirmPassword-hint' : undefined}
                  required
                />
              </Field>

              <div className="flex flex-wrap justify-end gap-3 pt-2">
                <Link to="/profile" className={secondaryButton}>
                  Cancel
                </Link>
                <button type="submit" disabled={loading || success} className={`${primaryButton} disabled:opacity-60 disabled:cursor-not-allowed`}>
                  {loading ? 'Changing…' : 'Change password'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </Layout>
  );
}
