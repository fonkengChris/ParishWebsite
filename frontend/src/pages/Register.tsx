import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { LogoMark } from '../components/Logo';
import PasswordInput, { fieldClass, labelClass } from '../components/PasswordInput';
import { useParish } from '../contexts/ParishContext';
import { authAPI } from '../services/api';
import { setStoredUser } from '../utils/auth';

const primaryButton =
  'inline-flex justify-center px-8 py-3.5 rounded-full font-semibold text-white bg-primary-600 hover:bg-primary-700 shadow-lg shadow-primary-600/20 ' +
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors';

// Shown when the parish hasn't opened online accounts (the default)
function RegistrationClosed() {
  const { parish } = useParish();
  const { phone, email } = parish.contact;
  return (
    <div className="text-center">
      <h1 className="font-serif text-4xl text-ink mb-4">No account needed</h1>
      <p className="text-ink-soft text-lg leading-relaxed mb-8">
        Everything on this site — Mass times, announcements, events, prayers, giving and contacting
        the office — is open to all, without signing up. To be entered in the parish register, please
        speak to the parish office.
      </p>
      {(phone || email) && (
        <div className="lit-soft-panel rounded-2xl px-6 py-5 mb-8 text-ink">
          <p className="text-[0.66rem] tracking-[0.2em] uppercase font-bold text-primary-700 mb-2">Parish office</p>
          {phone && (
            <p>
              <a href={`tel:${phone.replace(/\s+/g, '')}`} className="font-semibold hover:underline underline-offset-4">{phone}</a>
            </p>
          )}
          {email && (
            <p>
              <a href={`mailto:${email}`} className="font-semibold hover:underline underline-offset-4">{email}</a>
            </p>
          )}
        </div>
      )}
      <Link to="/contact" className={primaryButton}>
        Contact the office
      </Link>
    </div>
  );
}

export default function Register() {
  const navigate = useNavigate();
  const { parish, isLoading } = useParish();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    setLoading(true);
    try {
      const response = await authAPI.register({
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        phone: formData.phone || undefined,
        password: formData.password,
      });

      if (!response.accessToken || !response.user) {
        setError('Registration succeeded but signing in failed. Please sign in.');
        return;
      }
      // Signing in clears any previously cached parishioner, so store the new one after
      setStoredUser(response.user, response.accessToken);
      localStorage.setItem('parishionerId', response.parishioner._id);
      localStorage.setItem('userId', response.user.id);
      localStorage.setItem('parishionerEmail', formData.email);
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <div className="min-h-[calc(100vh-200px)] flex items-center justify-center bg-ivory py-16 px-4 sm:px-6">
        <div className="max-w-2xl w-full">
          <LogoMark size={56} className="mx-auto mb-5" />

          {isLoading ? (
            <p className="text-center text-ink-soft" aria-live="polite">Loading…</p>
          ) : !parish.allowSelfRegistration ? (
            <RegistrationClosed />
          ) : (
            <>
              <div className="text-center mb-8">
                <p className="text-[0.66rem] tracking-[0.2em] uppercase font-bold text-primary-700 mb-2">{parish.name}</p>
                <h1 className="font-serif text-4xl text-ink mb-3">Create an account</h1>
                <p className="text-ink-soft text-lg">
                  Optional — the whole site is open without one. An account lets you keep your details
                  with the parish and have them filled in for you when you give or write to the office.
                </p>
              </div>

              <div className="bg-white rounded-3xl border border-line shadow-sm p-6 sm:p-8">
                <form onSubmit={handleSubmit} className="space-y-6">
                  {error && (
                    <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
                      {error}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label htmlFor="firstName" className={labelClass}>First name *</label>
                      <input id="firstName" name="firstName" type="text" autoComplete="given-name" required value={formData.firstName} onChange={handleChange} className={fieldClass} />
                    </div>
                    <div>
                      <label htmlFor="lastName" className={labelClass}>Last name *</label>
                      <input id="lastName" name="lastName" type="text" autoComplete="family-name" required value={formData.lastName} onChange={handleChange} className={fieldClass} />
                    </div>
                    <div>
                      <label htmlFor="email" className={labelClass}>Email *</label>
                      <input id="email" name="email" type="email" autoComplete="email" required value={formData.email} onChange={handleChange} className={fieldClass} />
                    </div>
                    <div>
                      <label htmlFor="phone" className={labelClass}>Phone</label>
                      <input id="phone" name="phone" type="tel" autoComplete="tel" value={formData.phone} onChange={handleChange} className={fieldClass} />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-line">
                    <div>
                      <label htmlFor="password" className={labelClass}>Password *</label>
                      <PasswordInput id="password" name="password" autoComplete="new-password" required minLength={6} value={formData.password} onChange={handleChange} aria-describedby="password-hint" />
                      <p id="password-hint" className="mt-1.5 text-xs text-ink-soft">At least 6 characters</p>
                    </div>
                    <div>
                      <label htmlFor="confirmPassword" className={labelClass}>Confirm password *</label>
                      <PasswordInput id="confirmPassword" name="confirmPassword" autoComplete="new-password" required minLength={6} value={formData.confirmPassword} onChange={handleChange} />
                    </div>
                  </div>

                  <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-6 border-t border-line">
                    <Link to="/" className="inline-flex justify-center px-6 py-3.5 rounded-full font-semibold text-ink bg-white border border-line hover:border-primary-600 transition-colors">
                      Cancel
                    </Link>
                    <button type="submit" disabled={loading} className={primaryButton}>
                      {loading ? 'Creating account…' : 'Create account'}
                    </button>
                  </div>
                </form>
              </div>

              <p className="mt-6 text-center text-sm text-ink-soft">
                Already have an account?{' '}
                <Link to="/login" className="font-semibold text-primary-700 hover:underline underline-offset-4">Sign in</Link>
              </p>
            </>
          )}
        </div>
      </div>
    </Layout>
  );
}
