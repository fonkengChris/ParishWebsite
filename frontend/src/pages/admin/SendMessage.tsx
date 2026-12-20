import { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { notificationsAPI, parishionersAPI } from '../../services/api';
import { getStoredUser } from '../../utils/auth';
import type {
  NotificationChannel,
  NotificationRecipient,
  NotificationRecord,
  NotificationServiceStatus,
} from '../../services/api';
import type { Parishioner } from '../../types';
import AdminHeader from '../../components/admin/AdminHeader';

interface ParishionerRecipient {
  id: string;
  name: string;
  email?: string;
  phone?: string;
}

interface ManualRecipient {
  id: string;
  name: string;
  email: string;
  phone: string;
}

const channelNeedsEmail = (type: NotificationChannel) => type === 'email' || type === 'both';
const channelNeedsPhone = (type: NotificationChannel) => type === 'sms' || type === 'both';

export default function SendMessage() {
  const navigate = useNavigate();
  const [user, setUser] = useState(getStoredUser());

  const [parishioners, setParishioners] = useState<ParishionerRecipient[]>([]);
  const [status, setStatus] = useState<NotificationServiceStatus | null>(null);
  const [history, setHistory] = useState<NotificationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  // Compose form
  const [type, setType] = useState<NotificationChannel>('email');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [manualRecipients, setManualRecipients] = useState<ManualRecipient[]>([]);
  const [manualDraft, setManualDraft] = useState({ name: '', email: '', phone: '' });
  const [search, setSearch] = useState('');

  const hasFetchedRef = useRef(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [parishionerList, serviceStatus, historyRes] = await Promise.all([
        parishionersAPI.getAll(),
        notificationsAPI.getStatus().catch(() => null),
        notificationsAPI.getHistory({ limit: 20 }).catch(() => null),
      ]);

      const mapped: ParishionerRecipient[] = parishionerList.map((p: Parishioner) => ({
        id: p._id,
        name: `${p.firstName} ${p.lastName}`.trim(),
        // Records without an account keep their own email; account holders fall back to the login email
        email: p.email || (typeof p.user === 'object' && p.user ? p.user.email : undefined),
        phone: p.phone,
      }));
      setParishioners(mapped);
      setStatus(serviceStatus);
      setHistory(historyRes?.notifications ?? []);
    } catch (error) {
      console.error('Error loading send-message data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const currentUser = getStoredUser();
    setUser(currentUser);

    if (!currentUser) {
      navigate('/login');
      return;
    }

    if (!hasFetchedRef.current) {
      hasFetchedRef.current = true;
      fetchData();
    }
  }, [navigate, fetchData]);

  const refreshHistory = useCallback(async () => {
    try {
      const res = await notificationsAPI.getHistory({ limit: 20 });
      setHistory(res.notifications);
    } catch (error) {
      console.error('Error refreshing history:', error);
    }
  }, []);

  const toggleSelected = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const filteredParishioners = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return parishioners;
    return parishioners.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.email || '').toLowerCase().includes(q) ||
        (p.phone || '').toLowerCase().includes(q)
    );
  }, [parishioners, search]);

  const addManualRecipient = () => {
    const email = manualDraft.email.trim();
    const phone = manualDraft.phone.trim();
    if (!email && !phone) {
      alert('Enter an email and/or phone for the manual recipient.');
      return;
    }
    setManualRecipients((prev) => [
      ...prev,
      { id: `manual-${Date.now()}`, name: manualDraft.name.trim(), email, phone },
    ]);
    setManualDraft({ name: '', email: '', phone: '' });
  };

  const removeManualRecipient = (id: string) => {
    setManualRecipients((prev) => prev.filter((r) => r.id !== id));
  };

  // All chosen recipients (parishioners + manual), before channel filtering.
  const chosenRecipients: NotificationRecipient[] = useMemo(() => {
    const fromParishioners = parishioners
      .filter((p) => selectedIds.has(p.id))
      .map((p) => ({ name: p.name, email: p.email, phone: p.phone }));
    const fromManual = manualRecipients.map((r) => ({
      name: r.name || undefined,
      email: r.email || undefined,
      phone: r.phone || undefined,
    }));
    return [...fromParishioners, ...fromManual];
  }, [parishioners, selectedIds, manualRecipients]);

  // Recipients valid for the chosen channel + those skipped (missing required field).
  const { validRecipients, skippedCount } = useMemo(() => {
    const valid = chosenRecipients.filter((r) => {
      if (channelNeedsEmail(type) && !r.email) return false;
      if (channelNeedsPhone(type) && !r.phone) return false;
      return true;
    });
    return { validRecipients: valid, skippedCount: chosenRecipients.length - valid.length };
  }, [chosenRecipients, type]);

  const subjectRequired = channelNeedsEmail(type);
  const missingSubject = subjectRequired && !subject.trim();

  const canSend =
    !sending &&
    !!message.trim() &&
    !missingSubject &&
    validRecipients.length > 0;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSend) return;

    const label =
      type === 'both' ? 'Email + WhatsApp' : type === 'sms' ? 'WhatsApp' : 'Email';
    if (
      !confirm(
        `Send this ${label} message to ${validRecipients.length} recipient(s)?` +
          (skippedCount > 0 ? `\n(${skippedCount} will be skipped — missing required contact info.)` : '')
      )
    ) {
      return;
    }

    try {
      setSending(true);
      const result = await notificationsAPI.sendBulk({
        recipients: validRecipients,
        type,
        subject: subjectRequired ? subject.trim() : undefined,
        message: message.trim(),
      });

      alert(
        `Done. ${result.successful} sent, ${result.failed} failed (of ${result.total}).` +
          (skippedCount > 0 ? `\n${skippedCount} skipped before sending.` : '')
      );

      // Reset compose state (keep recipient selection cleared to avoid accidental re-sends)
      setSubject('');
      setMessage('');
      setSelectedIds(new Set());
      setManualRecipients([]);
      await refreshHistory();
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Failed to send message. Please try again.');
    } finally {
      setSending(false);
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-ivory text-ink">
      {/* Header */}
      <AdminHeader title="Send message" description="Email or WhatsApp your parishioners" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Service status badges */}
        {status && (
          <div className="flex flex-wrap items-center gap-3 mb-6">
            <span className="text-sm font-medium text-ink-soft">Channels:</span>
            <span
              className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${
                status.available.email ? 'bg-primary-100 text-primary-800' : 'bg-ivory-2 text-ink-soft'
              }`}
            >
              Email {status.available.email ? 'ready' : 'not configured'}
            </span>
            <span
              className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${
                status.available.sms ? 'bg-primary-100 text-primary-800' : 'bg-ivory-2 text-ink-soft'
              }`}
            >
              WhatsApp {status.available.sms ? 'ready' : 'not configured'}
            </span>
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-2xl shadow-card border border-line p-12 text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
            <p className="mt-4 text-ink-soft font-medium">Loading…</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Compose form */}
            <form onSubmit={handleSend} className="lg:col-span-2 space-y-6">
              <div className="bg-white rounded-2xl shadow-card border border-line p-6 space-y-6">
                <h2 className="font-serif text-xl font-semibold text-ink">Compose</h2>

                {/* Channel */}
                <div>
                  <label htmlFor="sendmessage-channel-classname-subjectrequired-subjec" className="block text-sm font-semibold text-ink mb-2">Channel</label>
                  <div className="inline-flex rounded-lg border border-line overflow-hidden">
                    {(['email', 'sms', 'both'] as NotificationChannel[]).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setType(opt)}
                        className={`px-4 py-2 text-sm font-medium transition-colors ${
                          type === opt
                            ? 'bg-primary-600 text-white'
                            : 'bg-white text-ink hover:bg-ivory-2/60'
                        }`}
                      >
                        {opt === 'email' ? 'Email' : opt === 'sms' ? 'WhatsApp' : 'Both'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Subject (email only) */}
                {subjectRequired && (
                  <div>
                    <label className="block text-sm font-semibold text-ink mb-2">
                      Subject <span className="text-red-500">*</span>
                    </label>
                    <input
                  id="sendmessage-channel-classname-subjectrequired-subjec"
                      type="text"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full px-4 py-2.5 border border-line rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-600 transition-colors"
                      placeholder="Email subject line"
                    />
                    {missingSubject && (
                      <p className="mt-1 text-sm text-red-600">Subject is required for email.</p>
                    )}
                  </div>
                )}

                {/* Message */}
                <div>
                  <label htmlFor="sendmessage-message" className="block text-sm font-semibold text-ink mb-2">
                    Message <span className="text-red-500">*</span>
                  </label>
                  <textarea
                  id="sendmessage-message"
                    required
                    rows={7}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full px-4 py-2.5 border border-line rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-600 transition-colors resize-none"
                    placeholder="Write your message to parishioners…"
                  />
                </div>
              </div>

              {/* Recipients */}
              <div className="bg-white rounded-2xl shadow-card border border-line p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-xl font-semibold text-ink">Recipients</h2>
                  <span className="text-sm text-ink-soft">
                    {validRecipients.length} valid
                    {skippedCount > 0 && (
                      <span className="text-primary-600">
                        {' '}· {skippedCount} skipped ({channelNeedsPhone(type) && channelNeedsEmail(type)
                          ? 'no email/phone'
                          : channelNeedsPhone(type)
                          ? 'no phone'
                          : 'no email'})
                      </span>
                    )}
                  </span>
                </div>

                {/* Parishioner picker */}
                <div>
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full px-4 py-2.5 border border-line rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-600 transition-colors mb-3"
                    placeholder="Search parishioners by name, email, or phone"
                  />
                  <div className="max-h-64 overflow-y-auto border border-line rounded-lg divide-y divide-line">
                    {filteredParishioners.length === 0 ? (
                      <p className="p-4 text-sm text-ink-soft text-center">No parishioners found.</p>
                    ) : (
                      filteredParishioners.map((p) => {
                        const missingForChannel =
                          (channelNeedsEmail(type) && !p.email) ||
                          (channelNeedsPhone(type) && !p.phone);
                        return (
                          <label
                            key={p.id}
                            className="flex items-center px-4 py-2.5 hover:bg-ivory-2/60 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={selectedIds.has(p.id)}
                              onChange={() => toggleSelected(p.id)}
                              className="w-4 h-4 text-primary-600 border-line rounded focus:ring-primary-500"
                            />
                            <span className="ml-3 flex-1 min-w-0">
                              <span className="block text-sm font-medium text-ink truncate">
                                {p.name}
                              </span>
                              <span className="block text-xs text-ink-soft truncate">
                                {p.email || 'no email'} · {p.phone || 'no phone'}
                              </span>
                            </span>
                            {missingForChannel && selectedIds.has(p.id) && (
                              <span className="ml-2 inline-flex px-2 py-0.5 text-xs font-semibold rounded-full bg-primary-100 text-primary-800">
                                skipped
                              </span>
                            )}
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Manual recipients */}
                <div>
                  <label className="block text-sm font-semibold text-ink mb-2">
                    Add a recipient manually
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <input
                      type="text"
                      value={manualDraft.name}
                      onChange={(e) => setManualDraft({ ...manualDraft, name: e.target.value })}
                      className="px-3 py-2 border border-line rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-600 transition-colors text-sm"
                      placeholder="Name (optional)"
                    />
                    <input
                      type="email"
                      value={manualDraft.email}
                      onChange={(e) => setManualDraft({ ...manualDraft, email: e.target.value })}
                      className="px-3 py-2 border border-line rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-600 transition-colors text-sm"
                      placeholder="Email"
                    />
                    <input
                      type="tel"
                      value={manualDraft.phone}
                      onChange={(e) => setManualDraft({ ...manualDraft, phone: e.target.value })}
                      className="px-3 py-2 border border-line rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-600 transition-colors text-sm"
                      placeholder="Phone (e.g. +237…)"
                    />
                    <button
                      type="button"
                      onClick={addManualRecipient}
                      className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors"
                    >
                      Add
                    </button>
                  </div>

                  {manualRecipients.length > 0 && (
                    <ul className="mt-3 space-y-2">
                      {manualRecipients.map((r) => (
                        <li
                          key={r.id}
                          className="flex items-center justify-between px-3 py-2 bg-ivory-2/60 rounded-lg text-sm"
                        >
                          <span className="min-w-0 truncate">
                            {r.name ? `${r.name} · ` : ''}
                            {r.email || 'no email'} · {r.phone || 'no phone'}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeManualRecipient(r.id)}
                            className="ml-3 text-red-600 hover:text-red-800 font-medium"
                          >
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {/* Send bar */}
              <div className="flex items-center justify-end gap-3">
                {validRecipients.length === 0 && chosenRecipients.length > 0 && (
                  <p className="text-sm text-primary-600">
                    No recipients have the contact info this channel needs.
                  </p>
                )}
                <button
                  type="submit"
                  disabled={!canSend}
                  className="px-6 py-2.5 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 shadow-sm transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {sending ? 'Sending…' : `Send to ${validRecipients.length}`}
                </button>
              </div>
            </form>

            {/* History */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-2xl shadow-card border border-line p-6">
                <h2 className="font-serif text-xl font-semibold text-ink mb-4">Recent sends</h2>
                {history.length === 0 ? (
                  <p className="text-sm text-ink-soft">No messages sent yet.</p>
                ) : (
                  <ul className="space-y-3">
                    {history.map((n) => (
                      <li key={n._id} className="border border-line rounded-lg p-3">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-medium text-ink-soft uppercase tracking-wide">
                            {n.type === 'sms' ? 'WhatsApp' : n.type === 'both' ? 'Email + WhatsApp' : 'Email'}
                          </span>
                          <span
                            className={`inline-flex px-2 py-0.5 text-xs font-semibold rounded-full ${
                              n.status === 'sent'
                                ? 'bg-primary-100 text-primary-800'
                                : n.status === 'partially_sent'
                                ? 'bg-primary-100 text-primary-800'
                                : n.status === 'failed'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-ivory-2 text-ink-soft ring-1 ring-inset ring-line'
                            }`}
                          >
                            {n.status.replace('_', ' ')}
                          </span>
                        </div>
                        {n.subject && (
                          <p className="text-sm font-semibold text-ink truncate">{n.subject}</p>
                        )}
                        <p className="text-xs text-ink-soft truncate">
                          {n.recipient?.name || n.recipient?.email || n.recipient?.phone || 'Unknown'}
                        </p>
                        <p className="text-xs text-ink-soft mt-1">
                          {new Date(n.createdAt).toLocaleString()}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
