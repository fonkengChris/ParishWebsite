import { useEffect, useState, useRef } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { card, primaryButton, secondaryButton, textLink } from '../components/ui/styles';

/**
 * Return from PayPal: the donor confirms, then the order is captured. The flow below is
 * unchanged from before the redesign; only the screens are new.
 */
const PURPOSE: Record<string, string> = { general: 'General donation', charity: 'Charity', mass: 'Mass intention', other: 'Other' };

function Panel({ children, tone = 'plain' }: { children: React.ReactNode; tone?: 'plain' | 'soft' }) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-20 lg:pt-20">
      <div className={`max-w-2xl ${tone === 'soft' ? 'lit-soft-panel rounded-3xl' : card} p-8 sm:p-10`}>{children}</div>
    </div>
  );
}

const Check = () => (
  <span className="inline-flex items-center justify-center w-14 h-14 rounded-full lit-soft-panel text-primary-700 mb-5">
    <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
  </span>
);
import { donationsAPI } from '../services/api';

export default function DonationSuccess() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [donation, setDonation] = useState<any>(null);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [donationId, setDonationId] = useState<string | null>(null);
  const hasProcessedRef = useRef(false);

  useEffect(() => {
    // Extract parameters from URL
    const token = searchParams.get('token');
    const storedDonationId = localStorage.getItem('pendingDonationId');

    // Check if we have the required parameters
    if (!token) {
      // Check if user cancelled
      if (searchParams.get('cancel') === 'true' || !storedDonationId) {
        setError('Payment was cancelled or incomplete. Please try again.');
        setLoading(false);
        return;
      }
      setError('We couldn’t find the details of this payment. If money has left your account, please contact the parish office.');
      setLoading(false);
      return;
    }

    if (!storedDonationId) {
      setError('We couldn’t find the details of this gift. If money has left your account, please contact the parish office.');
      setLoading(false);
      return;
    }

    // Store the IDs but don't process yet - wait for user confirmation
    setOrderId(token);
    setDonationId(storedDonationId);
    setLoading(false);
  }, [searchParams]);

  const handleConfirmPayment = async () => {
    if (!orderId || !donationId || hasProcessedRef.current) {
      return;
    }

    hasProcessedRef.current = true;
    setLoading(true);
    setError('');

    try {
      const result = await donationsAPI.capturePayPalOrder(orderId, donationId);
      
      if (result.success) {
        setSuccess(true);
        setDonation(result.donation);
        localStorage.removeItem('pendingDonationId');
      } else {
        setError('The payment could not be completed. Please try again, or contact the parish office.');
        hasProcessedRef.current = false;
      }
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.response?.data?.error || 'The payment could not be completed. Please try again, or contact the parish office.';
      setError(errorMessage);
      hasProcessedRef.current = false;
    } finally {
      setLoading(false);
    }
  };

  if (loading && !orderId) {
    return (
      <Layout>
        <Panel>
          <p role="status" className="text-ink-soft">
            Loading the payment…
          </p>
        </Panel>
      </Layout>
    );
  }

  if (success) {
    return (
      <Layout>
        <Panel>
          <div role="status">
            <Check />
            <h1 className="font-serif font-medium text-ink text-4xl sm:text-5xl">Thank you</h1>
            <p className="mt-3 text-lg text-ink-soft">Your gift has been received. A receipt will be emailed to you.</p>
          </div>
          {donation && (
            <dl className="mt-8 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-ink">
              <dt className="text-ink-soft">Amount</dt>
              <dd className="font-semibold">
                {donation.amount} {donation.currency}
              </dd>
              <dt className="text-ink-soft">For</dt>
              <dd>{PURPOSE[donation.purpose] ?? donation.purpose}</dd>
              {donation.paymentDetails?.transactionId && (
                <>
                  <dt className="text-ink-soft">Transaction</dt>
                  <dd className="break-all">{donation.paymentDetails.transactionId}</dd>
                </>
              )}
              <dt className="text-ink-soft">Date</dt>
              <dd>{new Date(donation.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</dd>
            </dl>
          )}
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/" className={primaryButton}>
              Back to the home page
            </Link>
            <button type="button" onClick={() => navigate('/donations')} className={secondaryButton}>
              Give again
            </button>
          </div>
        </Panel>
      </Layout>
    );
  }

  if (error && !orderId) {
    const cancelled = searchParams.get('cancel') === 'true' || !searchParams.get('token');
    return (
      <Layout>
        <Panel>
          <h1 className="font-serif font-medium text-ink text-4xl sm:text-5xl">{cancelled ? 'Payment not completed' : 'Something went wrong'}</h1>
          <p role="alert" className="mt-3 text-lg text-ink-soft">
            {cancelled ? 'No money has been taken. You can try again whenever you are ready.' : error}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button type="button" onClick={() => navigate('/donations')} className={primaryButton}>
              Try again
            </button>
            <Link to="/contact" className={secondaryButton}>
              Contact the parish office
            </Link>
          </div>
        </Panel>
      </Layout>
    );
  }

  // Back from PayPal: confirm before the payment is captured
  return (
    <Layout>
      <Panel>
        <h1 className="font-serif font-medium text-ink text-4xl sm:text-5xl">Complete your gift</h1>
        <p className="mt-3 text-lg text-ink-soft">
          You&rsquo;re back from PayPal. Press <strong className="text-ink">Complete payment</strong> to confirm your gift.
        </p>
        {error && (
          <div role="alert" className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-red-800">
            {error}{' '}
            <Link to="/contact" className={textLink}>
              Contact the office
            </Link>
          </div>
        )}
        <div className="mt-8 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleConfirmPayment}
            disabled={loading || hasProcessedRef.current}
            className={`${primaryButton} disabled:opacity-60 disabled:cursor-not-allowed`}
          >
            {loading ? 'Processing…' : 'Complete payment'}
          </button>
          <button type="button" onClick={() => navigate('/donations')} className={secondaryButton}>
            Cancel
          </button>
        </div>
      </Panel>
    </Layout>
  );
}
