import { useState, useEffect, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import PageHeader from '../components/ui/PageHeader';
import { card, focusRing, primaryButton, smallEyebrow, textLink } from '../components/ui/styles';
import { donationsAPI } from '../services/api';
import { getStoredUser, isAuthenticated } from '../utils/auth';
import { authAPI } from '../services/api';
import { useSiteContent } from '../contexts/SiteContentContext';

/**
 * Give online: a gift by PayPal (card) or MTN Mobile Money. The payment logic below is
 * unchanged from before the redesign; only the form's layout and wording are new. MTN
 * Mobile Money is always in XAF (the backend records it so), so choosing it fixes the
 * currency; PayPal is charged in USD, converted at the rate the backend uses (600 XAF).
 */
const field =
  'w-full px-4 py-3 rounded-xl border border-line bg-white text-ink placeholder:text-ink-soft focus:outline-none focus:border-primary-600 focus:ring-2 focus:ring-primary-200 disabled:bg-ivory-2 disabled:text-ink-soft';
const label = 'block text-sm font-semibold text-ink mb-1.5';
const QUICK: Record<string, number[]> = { XAF: [1000, 2000, 5000, 10000], USD: [5, 10, 25, 50], EUR: [5, 10, 25, 50] };
const XAF_PER_USD = 600;

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <fieldset className="border-t border-line pt-6 first:border-0 first:pt-0">
      <legend className="flex items-center gap-3 mb-4">
        <span className="flex items-center justify-center w-8 h-8 rounded-full bg-ink text-ivory text-sm font-semibold" aria-hidden="true">
          {n}
        </span>
        <span className="font-serif font-semibold text-xl text-ink">{title}</span>
      </legend>
      {children}
    </fieldset>
  );
}

export default function Donations() {
  const { content } = useSiteContent();
  const intro = content.pageIntros.donations;
  const [formData, setFormData] = useState<{
    amount: string;
    currency: string;
    purpose: 'general' | 'charity' | 'mass' | 'other';
    purposeDescription: string;
    donor: {
      name: string;
      email: string;
      phone: string;
    };
    notes: string;
    isAnonymous: boolean;
  }>({
    amount: '',
    currency: 'XAF',
    purpose: 'general',
    purposeDescription: '',
    donor: {
      name: '',
      email: '',
      phone: ''
    },
    notes: '',
    isAnonymous: false
  });
  const [paymentMethod, setPaymentMethod] = useState<'paypal' | 'mtn-mobile-money' | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [donationId, setDonationId] = useState<string | null>(null);
  const [mtnReferenceId, setMtnReferenceId] = useState<string | null>(null);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [paymentMethodsStatus, setPaymentMethodsStatus] = useState<{
    paypal: { available: boolean; configured: boolean };
    mtnMobileMoney: { available: boolean; configured: boolean };
  } | null>(null);

  // Check payment methods availability on load
  useEffect(() => {
    const checkPaymentMethods = async () => {
      try {
        const status = await donationsAPI.getPaymentMethodsStatus();
        setPaymentMethodsStatus(status);
      } catch (err) {
        console.error('Failed to check payment methods status:', err);
        // Set defaults if check fails
        setPaymentMethodsStatus({
          paypal: { available: false, configured: false },
          mtnMobileMoney: { available: false, configured: false }
        });
      }
    };
    checkPaymentMethods();
  }, []);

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

      // Always pre-fill email from user object if available
      const updates: Partial<typeof formData.donor> = {};
      
      if (user.email) {
        updates.email = user.email;
      }

      // Try to get name and phone from parishioner profile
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
            updates.name = fullName;
          }
          if (parishioner.phone) {
            updates.phone = parishioner.phone;
          }
        }
      } else if (user.username) {
        // For admin/editor/priest roles, use username as name
        updates.name = user.username;
      } else if (user.email) {
        // Fallback: use email prefix as name
        const emailName = user.email.split('@')[0];
        const formattedName = emailName
          .replace(/[._]/g, ' ')
          .split(' ')
          .map(word => word.charAt(0).toUpperCase() + word.slice(1))
          .join(' ');
        updates.name = formattedName;
      }

      // Apply all updates at once
      if (Object.keys(updates).length > 0) {
        setFormData(prev => ({
          ...prev,
          donor: {
            ...prev.donor,
            ...updates,
          },
        }));
      }
    };

    loadUserInfo();
  }, []);

  // Check MTN payment status periodically
  useEffect(() => {
    // Only start polling if payment method is MTN, we have a donation ID, and payment is not yet successful
    if (paymentMethod === 'mtn-mobile-money' && donationId && mtnReferenceId && !success) {
      const interval = setInterval(async () => {
        // Skip if already checking or if payment is already successful
        if (checkingStatus || success) {
          return;
        }
        
        setCheckingStatus(true);
        try {
          const result = await donationsAPI.checkMTNStatus(donationId);
          if (result.status === 'completed') {
            setSuccess(true);
            setError('');
            clearInterval(interval);
          } else if (result.status === 'failed') {
            setError('Payment failed. Please try again.');
            clearInterval(interval);
          }
        } catch (err: any) {
          console.error('Error checking payment status:', err);
          // Don't stop polling on error - might be temporary network issue
        } finally {
          setCheckingStatus(false);
        }
      }, 5000); // Check every 5 seconds

      return () => clearInterval(interval);
    }
  }, [paymentMethod, donationId, mtnReferenceId, success]); // Removed checkingStatus from dependencies

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;
    
    if (name.startsWith('donor.')) {
      const donorField = name.split('.')[1];
      setFormData(prev => ({
        ...prev,
        donor: {
          ...prev.donor,
          [donorField]: value
        }
      }));
    } else if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData(prev => ({
        ...prev,
        [name]: checked
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const handlePayPalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess(false);

    try {
      // Convert XAF to USD for PayPal (approximate conversion)
      let amount = parseFloat(formData.amount);
      let currency = formData.currency;
      
      if (currency === 'XAF') {
        // Convert XAF to USD (approximate rate: 1 USD ≈ 600 XAF)
        amount = amount / 600;
        currency = 'USD';
      }

      const result = await donationsAPI.createPayPalOrder({
        amount,
        currency,
        purpose: formData.purpose,
        donor: formData.donor,
        purposeDescription: formData.purposeDescription,
        notes: formData.notes,
        isAnonymous: formData.isAnonymous
      });

      setDonationId(result.donationId);
      setPaymentMethod('paypal');
      
      // Store donation ID for success page
      localStorage.setItem('pendingDonationId', result.donationId);
      
      // Redirect to PayPal
      if (result.approvalUrl) {
        window.location.href = result.approvalUrl;
      }
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Failed to create PayPal order. Please try again.';
      const errorDetails = err.response?.data?.details;
      
      if (err.response?.status === 503) {
        setError(
          errorDetails || 
          'PayPal is not configured. Please use MTN Mobile Money or contact the administrator.'
        );
      } else {
        setError(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleMTNSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess(false);

    try {
      if (!formData.donor.phone) {
        setError('Phone number is required for MTN Mobile Money');
        setLoading(false);
        return;
      }

      const result = await donationsAPI.createMTNRequest({
        amount: parseFloat(formData.amount),
        phoneNumber: formData.donor.phone,
        purpose: formData.purpose,
        donor: formData.donor,
        purposeDescription: formData.purposeDescription,
        notes: formData.notes,
        isAnonymous: formData.isAnonymous
      });

      setDonationId(result.donationId);
      setMtnReferenceId(result.referenceId);
      setPaymentMethod('mtn-mobile-money');
      setSuccess(false); // Will be set to true when payment is confirmed
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Failed to create MTN payment request. Please try again.';
      const errorDetails = err.response?.data?.details;
      
      if (err.response?.status === 503) {
        setError(
          errorDetails || 
          'MTN Mobile Money is not configured. Please use PayPal or contact the administrator.'
        );
      } else {
        setError(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  const purposeOptions = [
    { value: 'general', label: 'General Donation' },
    { value: 'charity', label: 'Charity' },
    { value: 'mass', label: 'Mass Intention' },
    { value: 'other', label: 'Other' }
  ];

  const paypalOk = paymentMethodsStatus?.paypal.available ?? false;
  const mtnOk = paymentMethodsStatus?.mtnMobileMoney.available ?? false;
  const noneAvailable = paymentMethodsStatus !== null && !paypalOk && !mtnOk;
  const isXAF = formData.currency === 'XAF';
  const amountNumber = parseFloat(formData.amount);
  const usdEstimate = paymentMethod === 'paypal' && isXAF && amountNumber > 0 ? amountNumber / XAF_PER_USD : null;

  // Choosing MTN Mobile Money fixes the currency to XAF, which is how MTN payments are recorded
  const chooseMethod = (method: 'paypal' | 'mtn-mobile-money') => {
    setPaymentMethod(method);
    if (method === 'mtn-mobile-money' && formData.currency !== 'XAF') {
      setFormData((prev) => ({ ...prev, currency: 'XAF', amount: '' }));
    }
  };
  const setAmount = (n: number) => setFormData((prev) => ({ ...prev, amount: String(n) }));
  const money = (n: number, currency: string) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: currency === 'XAF' ? 0 : 2 }).format(n);

  const methodCard = (value: 'paypal' | 'mtn-mobile-money', title: string, body: string, available: boolean, icon: string) => {
    const on = paymentMethod === value;
    return (
      <label
        className={`relative flex gap-4 rounded-2xl border p-5 ${
          !available && paymentMethodsStatus !== null ? 'border-line bg-ivory-2 opacity-60 cursor-not-allowed' : !available ? 'border-line bg-white cursor-wait' : on ? 'border-2 border-primary-600 bg-white' : 'border-line bg-white hover:border-primary-600 cursor-pointer'
        } focus-within:ring-2 focus-within:ring-primary-500 focus-within:ring-offset-2 focus-within:ring-offset-ivory`}
      >
        <input
          type="radio"
          name="paymentMethod"
          value={value}
          checked={on}
          disabled={!available}
          onChange={() => chooseMethod(value)}
          className="sr-only"
        />
        <span className="flex items-center justify-center w-11 h-11 rounded-full lit-soft-panel text-primary-700 flex-shrink-0">
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={icon} />
          </svg>
        </span>
        <span className="min-w-0">
          <span className="block font-semibold text-ink">{title}</span>
          <span className="block text-sm text-ink-soft">
            {paymentMethodsStatus === null ? 'Checking…' : available ? body : 'Not available just now'}
          </span>
        </span>
        {on && (
          <svg className="absolute top-4 right-4 w-5 h-5 text-primary-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
            <path d="M5 13l4 4L19 7" />
          </svg>
        )}
      </label>
    );
  };

  return (
    <Layout>
      <PageHeader eyebrow="Support the parish" title={intro.heading} intro={intro.subhead} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 grid lg:grid-cols-[1fr_22rem] gap-10 lg:gap-14 items-start">
        <div className="min-w-0">
          {success ? (
            <div role="status" className={`${card} p-10 text-center`}>
              <span className="inline-flex items-center justify-center w-14 h-14 rounded-full lit-soft-panel text-primary-700 mb-4">
                <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </span>
              <h2 className="font-serif text-3xl text-ink">Thank you</h2>
              <p className="mt-2 text-ink-soft text-lg">Your gift has been received. A receipt will be emailed to you.</p>
              {donationId && <p className="mt-4 text-sm text-ink-soft">Reference: {donationId}</p>}
            </div>
          ) : noneAvailable ? (
            <div className={`${card} p-8 sm:p-10`}>
              <h2 className="font-serif text-3xl text-ink">Online giving isn&rsquo;t available just now</h2>
              <p className="mt-3 text-ink-soft leading-relaxed">
                You can still give at Mass, or through the parish office.{' '}
                <Link to="/contact" className={textLink}>
                  Contact the office
                </Link>
                .
              </p>
            </div>
          ) : (
            <>
              {error && (
                <div role="alert" className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-red-800">
                  {error}
                </div>
              )}

              {paymentMethod === 'mtn-mobile-money' && donationId && !success && (
                <div role="status" className="mb-6 rounded-2xl lit-soft-panel p-6">
                  <p className="font-serif text-2xl text-primary-900">Check your phone</p>
                  <p className="mt-1 text-ink">Approve the MTN Mobile Money request to complete your gift.</p>
                  <p className="mt-2 text-sm text-ink-soft">
                    Reference: {mtnReferenceId}. This page will update by itself once the payment is confirmed.
                  </p>
                </div>
              )}

              <form onSubmit={paymentMethod === 'paypal' ? handlePayPalSubmit : handleMTNSubmit} className={`${card} p-6 sm:p-8 space-y-8`}>
                <Step n={1} title="Your gift">
                  <div className="grid sm:grid-cols-[1fr_12rem] gap-4">
                    <div>
                      <label htmlFor="amount" className={label}>
                        Amount
                      </label>
                      <input
                        type="number"
                        id="amount"
                        name="amount"
                        required
                        inputMode="decimal"
                        min={isXAF ? 100 : 1}
                        step={isXAF ? 100 : 0.01}
                        value={formData.amount}
                        onChange={handleChange}
                        aria-describedby="amount-help"
                        className={field}
                      />
                    </div>
                    <div>
                      <label htmlFor="currency" className={label}>
                        Currency
                      </label>
                      <select
                        id="currency"
                        name="currency"
                        required
                        value={formData.currency}
                        onChange={handleChange}
                        disabled={paymentMethod === 'mtn-mobile-money'}
                        className={field}
                      >
                        <option value="XAF">XAF (CFA franc)</option>
                        <option value="USD">USD (US dollar)</option>
                        <option value="EUR">EUR (euro)</option>
                      </select>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Choose an amount">
                    {(QUICK[formData.currency] ?? []).map((n) => (
                      <button
                        key={n}
                        type="button"
                        aria-pressed={amountNumber === n}
                        onClick={() => setAmount(n)}
                        className={`px-4 py-2 rounded-full border text-sm font-semibold ${focusRing} ${
                          amountNumber === n ? 'bg-ink text-ivory border-ink' : 'bg-white text-ink border-line hover:border-primary-600'
                        }`}
                      >
                        {money(n, formData.currency)}
                      </button>
                    ))}
                  </div>
                  <p id="amount-help" className="mt-2 text-sm text-ink-soft">
                    {paymentMethod === 'mtn-mobile-money'
                      ? 'MTN Mobile Money is in CFA francs (XAF), from 100 XAF.'
                      : isXAF
                        ? 'From 100 XAF.'
                        : 'Any amount.'}
                    {usdEstimate !== null && ` PayPal charges in US dollars: about ${money(usdEstimate, 'USD')}.`}
                  </p>

                  <div className="mt-5 grid sm:grid-cols-2 gap-4">
                    <div className={formData.purpose === 'other' || formData.purposeDescription ? '' : 'sm:col-span-2'}>
                      <label htmlFor="purpose" className={label}>
                        For
                      </label>
                      <select id="purpose" name="purpose" required value={formData.purpose} onChange={handleChange} className={field}>
                        {purposeOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    {(formData.purpose === 'other' || formData.purposeDescription) && (
                      <div>
                        <label htmlFor="purposeDescription" className={label}>
                          Please say what it is for
                        </label>
                        <input type="text" id="purposeDescription" name="purposeDescription" value={formData.purposeDescription} onChange={handleChange} className={field} />
                      </div>
                    )}
                  </div>
                  <div className="mt-4">
                    <label htmlFor="notes" className={label}>
                      A note to the parish <span className="font-normal text-ink-soft">(optional)</span>
                    </label>
                    <textarea
                      id="notes"
                      name="notes"
                      rows={3}
                      value={formData.notes}
                      onChange={handleChange}
                      placeholder={formData.purpose === 'mass' ? 'For example, the intention and a preferred date' : ''}
                      className={`${field} resize-y`}
                    />
                  </div>
                </Step>

                <Step n={2} title="How to give">
                  <div role="radiogroup" aria-label="Payment method" className="grid sm:grid-cols-2 gap-3">
                    {methodCard('paypal', 'PayPal', 'Card or PayPal account', paypalOk, 'M3 7h18v10H3zM3 11h18M7 15h3')}
                    {methodCard('mtn-mobile-money', 'MTN Mobile Money', 'From a Cameroon MTN number', mtnOk, 'M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2')}
                  </div>
                  {paymentMethodsStatus && (!paypalOk || !mtnOk) && (
                    <p className="mt-3 text-sm text-ink-soft">One way of giving isn&rsquo;t available just now; please use the other.</p>
                  )}
                </Step>

                <Step n={3} title="Your details">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="donor.name" className={label}>
                        Full name
                      </label>
                      <input type="text" id="donor.name" name="donor.name" required autoComplete="name" value={formData.donor.name} onChange={handleChange} className={field} />
                    </div>
                    <div>
                      <label htmlFor="donor.email" className={label}>
                        Email <span className="font-normal text-ink-soft">(for your receipt)</span>
                      </label>
                      <input type="email" id="donor.email" name="donor.email" required autoComplete="email" value={formData.donor.email} onChange={handleChange} className={field} />
                    </div>
                    <div>
                      <label htmlFor="donor.phone" className={label}>
                        Phone{' '}
                        <span className="font-normal text-ink-soft">
                          {paymentMethod === 'mtn-mobile-money' ? '(your MTN Mobile Money number)' : '(optional)'}
                        </span>
                      </label>
                      <input
                        type="tel"
                        id="donor.phone"
                        name="donor.phone"
                        required={paymentMethod === 'mtn-mobile-money'}
                        autoComplete="tel"
                        value={formData.donor.phone}
                        onChange={handleChange}
                        placeholder="+237 6XX XXX XXX"
                        className={field}
                      />
                    </div>
                  </div>
                  <label className="mt-4 inline-flex items-center gap-3 text-ink">
                    <input
                      type="checkbox"
                      name="isAnonymous"
                      checked={formData.isAnonymous}
                      onChange={handleChange}
                      className="w-5 h-5 rounded border-line text-primary-600 focus:ring-primary-500"
                    />
                    Give anonymously <span className="text-sm text-ink-soft">(your name won&rsquo;t be shown with the gift)</span>
                  </label>
                </Step>

                {paymentMethod ? (
                  <button type="submit" disabled={loading} className={`w-full ${primaryButton} disabled:opacity-60 disabled:cursor-not-allowed`}>
                    {loading ? 'Processing…' : paymentMethod === 'paypal' ? 'Continue to PayPal' : 'Send the payment request'}
                  </button>
                ) : (
                  <p className="text-center text-sm text-ink-soft">Choose how to give to continue.</p>
                )}
              </form>
            </>
          )}
        </div>

        <aside className="lg:sticky lg:top-28 space-y-4">
          <div className={`${card} p-6`}>
            <p className={smallEyebrow}>About your gift</p>
            <ul className="mt-3 space-y-2.5 text-sm text-ink leading-relaxed">
              {[
                'Payments are handled securely by PayPal or MTN Mobile Money; the parish never sees your card details.',
                'A receipt is emailed to you once the payment is confirmed.',
                'You can give anonymously.',
                'Your gift supports the liturgy, the care of the sick and the work of the parish.',
              ].map((t) => (
                <li key={t} className="flex gap-3">
                  <span className="text-gold mt-0.5" aria-hidden="true">
                    ✦
                  </span>
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="lit-soft-panel rounded-2xl p-6 text-sm text-ink leading-relaxed">
            <p className="font-semibold">Other ways to give</p>
            <p className="mt-1">
              You can also give at Mass, or through the parish office.{' '}
              <Link to="/contact" className={textLink}>
                Contact us
              </Link>
              .
            </p>
          </div>
        </aside>
      </div>
    </Layout>
  );
}
