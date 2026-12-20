import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import Map from '../components/Map';
import { contactAPI, authAPI } from '../services/api';
import { getStoredUser, isAuthenticated } from '../utils/auth';
import { useParish } from '../contexts/ParishContext';
import { useSiteContent } from '../contexts/SiteContentContext';

import { Link } from 'react-router-dom';
import PageHeader from '../components/ui/PageHeader';
import { card, primaryButton, secondaryButton, smallEyebrow, textLink } from '../components/ui/styles';
import { DEFAULT_PARISH_CONFIG } from '../data/defaultParishConfig';
import { directionsUrl, telHref } from '../utils/directions';

/**
 * Contact: how to reach the parish office (only the details the parish has set), where to
 * find the church, and a message form that goes to the office (POST /api/contact).
 */
const field =
  'w-full px-4 py-3 rounded-xl border border-line bg-white text-ink placeholder:text-ink-soft focus:outline-none focus:border-primary-600 focus:ring-2 focus:ring-primary-200';
const label = 'block text-sm font-semibold text-ink mb-1.5';

function ContactIcon({ path }: { path: string }) {
  return (
    <span className="flex items-center justify-center w-10 h-10 rounded-full lit-soft-panel text-primary-700 flex-shrink-0">
      <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d={path} />
      </svg>
    </span>
  );
}

export default function Contact() {
  const { parish } = useParish();
  const { content } = useSiteContent();
  const intro = content.pageIntros.contact;
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Pre-fill form with logged-in user information
  useEffect(() => {
    const loadUserInfo = async () => {
      if (!isAuthenticated()) {
        return;
      }

      const user = getStoredUser();
      if (!user) {
        return;
      }

      // Pre-fill email from user object
      if (user.email) {
        setFormData(prev => ({
          ...prev,
          email: user.email || prev.email,
        }));
      }

      // If user is a parishioner, try to get their name from profile
      if (user.role === 'parishioner' && user.email) {
        let parishioner = null;
        try {
          parishioner = await authAPI.getMyProfile();
        } catch (err) {
          console.log('Could not load parishioner profile');
        }
        
        if (parishioner) {
          const fullName = `${parishioner.firstName || ''} ${parishioner.lastName || ''}`.trim();
          if (fullName) {
            setFormData(prev => ({
              ...prev,
              name: fullName,
            }));
          }
        }
      } else {
        // For admin/editor, use username if available, otherwise use email prefix as fallback
        const username = user.username;
        if (username) {
          setFormData(prev => ({
            ...prev,
            name: username,
          }));
        } else if (user.email) {
          // Extract name from email (part before @) as fallback
          const emailName = user.email.split('@')[0];
          // Capitalize first letter and replace dots/underscores with spaces
          const formattedName = emailName
            .replace(/[._]/g, ' ')
            .split(' ')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');
          setFormData(prev => ({
            ...prev,
            name: formattedName,
          }));
        }
      }
    };

    loadUserInfo();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await contactAPI.submit(formData);
      setSubmitted(true);
      setFormData({ name: '', email: '', subject: '', message: '' });
      setTimeout(() => {
        setSubmitted(false);
      }, 5000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to send message. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const phone = parish.contact.phone?.trim();
  const email = parish.contact.email?.trim();
  const hours = parish.contact.officeHours.filter(Boolean);
  const place = [parish.contact.address, parish.neighbourhood && !parish.contact.address ? parish.neighbourhood : '', parish.city]
    .filter(Boolean)
    .join(', ');
  const region = [parish.region, parish.country].filter(Boolean).join(', ');
  const directions = directionsUrl(parish);
  const hasMap = Boolean(parish.coordinates?.lat || parish.coordinates?.lng);
  const diocese = parish.diocese !== DEFAULT_PARISH_CONFIG.diocese ? parish.diocese : '';

  const details = [
    (place || region) && {
      key: 'address',
      icon: 'M17.657 16.657L13.414 20.9a2 2 0 01-2.828 0l-4.243-4.243a8 8 0 1111.314 0zM15 11a3 3 0 11-6 0 3 3 0 016 0z',
      title: 'Address',
      body: (
        <address className="not-italic text-ink-soft leading-relaxed">
          {place && <span className="block">{place}</span>}
          {region && <span className="block">{region}</span>}
        </address>
      ),
    },
    phone && {
      key: 'phone',
      icon: 'M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z',
      title: 'Phone',
      body: (
        <a href={telHref(phone)} className={textLink}>
          {phone}
        </a>
      ),
    },
    email && {
      key: 'email',
      icon: 'M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z',
      title: 'Email',
      body: (
        <a href={`mailto:${email}`} className={`${textLink} break-all`}>
          {email}
        </a>
      ),
    },
    hours.length > 0 && {
      key: 'hours',
      icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z',
      title: 'Office hours',
      body: (
        <ul className="text-ink-soft leading-relaxed">
          {hours.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
      ),
    },
  ].filter(Boolean) as { key: string; icon: string; title: string; body: JSX.Element }[];

  return (
    <Layout>
      <PageHeader eyebrow={diocese || 'About the parish'} title={intro.heading} intro={intro.subhead} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 grid lg:grid-cols-2 gap-12 lg:gap-16 items-start">
        {/* ---- How to reach us ---- */}
        <section aria-labelledby="reach-heading">
          <h2 id="reach-heading" className="font-serif font-medium text-ink text-3xl">
            {parish.name}
          </h2>
          {details.length > 0 ? (
            <ul className="mt-6 space-y-3">
              {details.map((d) => (
                <li key={d.key} className={`flex gap-4 ${card} p-5`}>
                  <ContactIcon path={d.icon} />
                  <div className="min-w-0">
                    <h3 className={smallEyebrow}>{d.title}</h3>
                    <div className="mt-1">{d.body}</div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-6 text-ink-soft">Send us a message with the form and the office will reply.</p>
          )}

          {directions && (
            <a href={directions} target="_blank" rel="noopener noreferrer" className={`mt-6 ${secondaryButton}`}>
              Get directions<span className="sr-only"> (opens a map in a new tab)</span>
            </a>
          )}
          {hasMap && (
            <div className="mt-6 rounded-2xl overflow-hidden border border-line bg-white">
              <Map height="280px" />
            </div>
          )}

          <div className="mt-8 lit-soft-panel rounded-2xl p-5 text-sm text-ink leading-relaxed">
            <p>
              <strong className="font-semibold">Need a priest for someone who is seriously ill?</strong>{' '}
              {phone ? (
                <>
                  Please call{' '}
                  <a href={telHref(phone)} className={textLink}>
                    {phone}
                  </a>{' '}
                  rather than sending a message.
                </>
              ) : (
                'Please call or come to the parish rather than sending a message.'
              )}
            </p>
            <p className="mt-2">
              To raise a safeguarding concern, see{' '}
              <Link to="/safeguarding" className={textLink}>
                Safeguarding
              </Link>
              .
            </p>
          </div>
        </section>

        {/* ---- Message form ---- */}
        <section aria-labelledby="form-heading">
          <h2 id="form-heading" className="font-serif font-medium text-ink text-3xl">
            Send us a message
          </h2>
          {submitted ? (
            <div role="status" className={`mt-6 ${card} p-10 text-center`}>
              <span className="inline-flex items-center justify-center w-14 h-14 rounded-full lit-soft-panel text-primary-700 mb-4">
                <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </span>
              <p className="font-serif text-2xl text-ink">Thank you</p>
              <p className="mt-2 text-ink-soft">Your message has been sent. The parish office will get back to you soon.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className={`mt-6 ${card} p-6 sm:p-8 space-y-5`}>
              {error && (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-800">
                  {error}
                </div>
              )}
              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="name" className={label}>
                    Your name
                  </label>
                  <input type="text" id="name" name="name" required autoComplete="name" value={formData.name} onChange={handleChange} className={field} />
                </div>
                <div>
                  <label htmlFor="email" className={label}>
                    Email
                  </label>
                  <input type="email" id="email" name="email" required autoComplete="email" value={formData.email} onChange={handleChange} className={field} />
                </div>
              </div>
              <div>
                <label htmlFor="subject" className={label}>
                  What is it about?
                </label>
                <select id="subject" name="subject" required value={formData.subject} onChange={handleChange} className={field}>
                  <option value="">Choose a subject</option>
                  <option value="general">A general question</option>
                  <option value="sacraments">The sacraments</option>
                  <option value="apostolates">Apostolates & groups</option>
                  <option value="events">Events</option>
                  <option value="other">Something else</option>
                </select>
              </div>
              <div>
                <label htmlFor="message" className={label}>
                  Message
                </label>
                <textarea id="message" name="message" required rows={6} value={formData.message} onChange={handleChange} className={`${field} resize-y`} />
              </div>
              <p className="text-xs text-ink-soft">
                All fields are required. We use your details only to reply; see our{' '}
                <Link to="/privacy-policy" className={textLink}>
                  privacy policy
                </Link>
                .
              </p>
              <button type="submit" disabled={loading} className={`w-full ${primaryButton} disabled:opacity-60 disabled:cursor-not-allowed`}>
                {loading ? 'Sending…' : 'Send message'}
              </button>
            </form>
          )}
        </section>
      </div>
    </Layout>
  );
}
