import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Layout from '../components/Layout';
import { LogoMark } from '../components/Logo';
import PasswordInput, { fieldClass, labelClass } from '../components/PasswordInput';
import { useParish } from '../contexts/ParishContext';
import { authAPI } from '../services/api';
import { setStoredUser } from '../utils/auth';
import { hasAdminAccess } from '../utils/permissions';

const isEmail = (str: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str);

export default function Login() {
  const navigate = useNavigate();
  const { parish } = useParish();
  const [formData, setFormData] = useState({ usernameOrEmail: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const id = formData.usernameOrEmail.trim();
      const response = isEmail(id)
        ? await authAPI.loginWithEmail(id, formData.password)
        : await authAPI.login(id, formData.password);

      const accessToken = response.accessToken || response.token;
      if (!accessToken || !response.user) throw new Error('Invalid response from server');

      setStoredUser(response.user, accessToken);
      // Staff land where their work is; anyone else goes back to the site
      navigate(hasAdminAccess(response.user) ? '/admin/dashboard' : '/');
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  return (
    <Layout>
      <div className="min-h-[calc(100vh-200px)] flex items-center justify-center bg-ivory py-16 px-4 sm:px-6">
        <div className="max-w-md w-full">
          <div className="text-center mb-8">
            <LogoMark size={56} className="mx-auto mb-5" />
            <p className="text-[0.66rem] tracking-[0.2em] uppercase font-bold text-primary-700 mb-2">
              {parish.name}
            </p>
            <h1 className="font-serif text-4xl text-ink mb-3">Sign in</h1>
            <p className="text-ink-soft">
              {parish.allowSelfRegistration
                ? 'Parish staff and registered parishioners sign in here.'
                : 'For parish staff. Everyone else can use the whole site without an account.'}
            </p>
          </div>

          <div className="bg-white rounded-3xl border border-line shadow-sm p-8">
            <form className="space-y-6" onSubmit={handleSubmit} noValidate>
              {error && (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="usernameOrEmail" className={labelClass}>
                  Username or email
                </label>
                <input
                  id="usernameOrEmail"
                  name="usernameOrEmail"
                  type="text"
                  autoComplete="username"
                  required
                  value={formData.usernameOrEmail}
                  onChange={handleChange}
                  className={fieldClass}
                />
              </div>

              <div>
                <label htmlFor="password" className={labelClass}>
                  Password
                </label>
                <PasswordInput
                  id="password"
                  name="password"
                  autoComplete="current-password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-full font-semibold text-white bg-primary-600 hover:bg-primary-700 shadow-lg shadow-primary-600/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? 'Signing in…' : 'Sign in'}
              </button>
            </form>
          </div>

          <p className="mt-6 text-center text-sm text-ink-soft">
            Forgotten your password? Ask the parish office or an administrator to reset it.
          </p>
          {parish.allowSelfRegistration && (
            <p className="mt-2 text-center text-sm text-ink-soft">
              New to the parish?{' '}
              <Link to="/register" className="font-semibold text-primary-700 hover:text-primary-800 underline-offset-4 hover:underline">
                Create an account
              </Link>
            </p>
          )}
        </div>
      </div>
    </Layout>
  );
}
