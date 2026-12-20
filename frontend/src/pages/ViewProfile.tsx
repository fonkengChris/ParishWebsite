import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import Layout from '../components/Layout';
import PageHeader from '../components/ui/PageHeader';
import { Alert } from '../components/ui/Form';
import { Loading } from '../components/ui/States';
import { card, primaryButton, secondaryButton, textLink } from '../components/ui/styles';
import { useParish } from '../contexts/ParishContext';
import { authAPI, parishionersAPI } from '../services/api';
import { isAuthenticated } from '../utils/auth';
import type { Parishioner } from '../types';

/** Rows of label / value; an empty value shows a quiet "Not given". */
function Details({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid sm:grid-cols-2 gap-x-8 gap-y-4">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt className="text-[0.66rem] tracking-[0.16em] uppercase font-bold text-ink-soft">{label}</dt>
          <dd className={`mt-1 ${value ? 'text-ink text-lg' : 'text-ink-soft'}`}>{value || 'Not given'}</dd>
        </div>
      ))}
    </dl>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className={`${card} p-6 sm:p-8`}>
      <h2 className="font-serif font-semibold text-2xl text-ink mb-5">{title}</h2>
      {children}
    </section>
  );
}

/**
 * A parishioner's profile (/profile, or /profile/:id for staff). Loading is unchanged from
 * before the redesign; only the layout is new.
 */
export default function ViewProfile() {
  const { id } = useParams<{ id: string }>();
  const { parish } = useParish();
  const [parishioner, setParishioner] = useState<Parishioner | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [noProfileForAccount, setNoProfileForAccount] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        // Try to load parishioner data
        if (id) {
          await loadParishioner(id);
        } else if (isAuthenticated()) {
          // Signed in: always show the signed-in user's own profile
          try {
            const mine = await authAPI.getMyProfile();
            await loadParishioner(mine._id);
          } catch (err: any) {
            setNoProfileForAccount(err.response?.status === 404);
            if (err.response?.status !== 404) setError('Failed to load your profile. Please try again.');
            setLoading(false);
          }
        } else {
          setNeedsSignIn(true);
          setLoading(false);
        }
      } catch (error) {
        console.error('Error loading data:', error);
        setLoading(false);
      }
    };
    loadData();
  }, [id]);

  const loadParishioner = async (parishionerId: string) => {
    try {
      const data = await parishionersAPI.getProfile(parishionerId);
      setParishioner(data);
    } catch (err: any) {
      console.error('Error loading parishioner:', err);
      setError(err.response?.status === 403
        ? 'You can only view your own profile.'
        : 'Failed to load profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Helper to format date
  const formatDate = (dateString?: string): string => {
    if (!dateString) return 'Not provided';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    } catch {
      return dateString;
    }
  };

  // Helper to get mission station name
  const getMissionStationName = (): string => {
    if (!parishioner?.missionStation) return 'Not assigned';
    if (typeof parishioner.missionStation === 'object') {
      return parishioner.missionStation.name;
    }
    return 'Not assigned';
  };

  // Helper to get apostolate names
  const getApostolatesNames = (): string[] => {
    if (!parishioner?.apostolates || parishioner.apostolates.length === 0) return [];
    return parishioner.apostolates.map(m =>
      typeof m === 'object' ? m.name : 'Unknown'
    );
  };

  // Helper to get email from user object
  const getEmail = (): string => {
    if (!parishioner?.user) return 'Not provided';
    if (typeof parishioner.user === 'object' && parishioner.user !== null) {
      return parishioner.user.email;
    }
    return 'Not provided';
  };

  const Message = ({ title, children }: { title: string; children: ReactNode }) => (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-20 lg:pt-20">
        <div className="max-w-xl">
          <p className="text-xs tracking-[0.2em] uppercase font-bold text-primary-700">Your profile</p>
          <h1 className="mt-3 font-serif font-medium text-ink text-4xl sm:text-5xl leading-tight">{title}</h1>
          <div className="mt-4 text-lg text-ink-soft leading-relaxed">{children}</div>
        </div>
      </div>
    </Layout>
  );

  if (loading) {
    return (
      <Layout>
        <Loading label="Loading your profile…" />
      </Layout>
    );
  }

  if (noProfileForAccount) {
    return (
      <Message title="No parishioner profile">
        <p>
          This account isn&rsquo;t linked to a record in the parish register. The parish office keeps the register; if you
          think you should have a profile, please{' '}
          <Link to="/contact" className={textLink}>
            contact the office
          </Link>
          .
        </p>
      </Message>
    );
  }

  if (needsSignIn || !parishioner) {
    return (
      <Message title={needsSignIn ? 'Sign in to see your profile' : 'Profile not available'}>
        <p>{needsSignIn ? 'Your parishioner profile is private. Sign in with the email address the parish has for you.' : error || 'We couldn’t find this profile.'}</p>
        {needsSignIn && (
          <Link to="/login" className={`mt-8 ${primaryButton}`}>
            Sign in
          </Link>
        )}
        {needsSignIn && parish.allowSelfRegistration && (
          <p className="mt-6 text-base">
            Not registered yet?{' '}
            <Link to="/register" className={textLink}>
              Register here
            </Link>
          </p>
        )}
      </Message>
    );
  }

  const fullName = `${parishioner.firstName || ''} ${parishioner.lastName || ''}`.trim();
  const address = parishioner.address;
  const addressLine = [address?.street, address?.city, address?.state, address?.zipCode, address?.country].filter(Boolean).join(', ');
  const shown = (d?: string) => (d ? formatDate(d) : '');
  const sacraments = [
    ['Baptism', parishioner.sacraments?.baptism],
    ['First Holy Communion', parishioner.sacraments?.firstCommunion],
    ['Confirmation', parishioner.sacraments?.confirmation],
    ['Marriage', parishioner.sacraments?.marriage],
  ] as const;
  const received = sacraments.filter(([, s]) => s?.date);
  const apostolateNames = getApostolatesNames();
  const station = getMissionStationName();

  return (
    <Layout>
      <PageHeader eyebrow={id ? 'Parish register' : 'Your profile'} title={fullName || 'Parishioner profile'}>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to={`/profile/edit${id ? `/${id}` : ''}`} className={primaryButton}>
            Edit profile
          </Link>
          {!id && (
            <Link to="/profile/change-password" className={secondaryButton}>
              Change password
            </Link>
          )}
        </div>
      </PageHeader>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <div className="max-w-4xl space-y-5">
          {error && <Alert tone="error">{error}</Alert>}

          <Card title="About you">
            <Details
              rows={[
                ['Email', getEmail() === 'Not provided' ? '' : getEmail()],
                ['Phone', parishioner.phone],
                ['Date of birth', shown(parishioner.dateOfBirth)],
                ['Address', addressLine],
              ]}
            />
          </Card>

          <Card title="Your parish">
            <Details
              rows={[
                ['Where you attend Mass', station === 'Not assigned' ? '' : station],
                ['Apostolates', apostolateNames.join(', ')],
              ]}
            />
          </Card>

          {parishioner.familyMembers && parishioner.familyMembers.length > 0 && (
            <Card title="Family">
              <ul className="divide-y divide-line">
                {parishioner.familyMembers.map((m, i) => (
                  <li key={i} className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-3 first:pt-0 last:pb-0">
                    <span className="font-serif font-semibold text-lg text-ink">{m.name}</span>
                    <span className="text-ink-soft">{[m.relationship, m.dateOfBirth ? `born ${formatDate(String(m.dateOfBirth))}` : ''].filter(Boolean).join(' · ')}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card title="Sacraments received">
            {received.length === 0 ? (
              <p className="text-ink-soft">None recorded yet.</p>
            ) : (
              <ul className="divide-y divide-line">
                {received.map(([label, s]) => (
                  <li key={label} className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-3 first:pt-0 last:pb-0">
                    <span className="font-serif font-semibold text-lg text-ink">{label}</span>
                    <span className="text-ink-soft">{[formatDate(s?.date), s?.location].filter(Boolean).join(' · ')}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {parishioner.notes && (
            <Card title="Notes">
              <p className="text-ink whitespace-pre-wrap leading-relaxed">{parishioner.notes}</p>
            </Card>
          )}

          <p className="text-sm text-ink-soft">
            Something wrong in the parish register?{' '}
            <Link to={`/profile/edit${id ? `/${id}` : ''}`} className={textLink}>
              Edit your profile
            </Link>{' '}
            or{' '}
            <Link to="/contact" className={textLink}>
              tell the parish office
            </Link>
            .
          </p>
        </div>
      </div>
    </Layout>
  );
}
