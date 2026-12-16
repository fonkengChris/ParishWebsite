import { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { missionStationsAPI, parishionersAPI } from '../../services/api';
import { getStoredUser } from '../../utils/auth';
import { can } from '../../utils/permissions';
import type { MissionStation, Parishioner } from '../../types';

// The parish register: records the office keeps. Most parishioners never have an account.

const SACRAMENTS = [
  { key: 'baptism', label: 'Baptism' },
  { key: 'firstCommunion', label: 'First Communion' },
  { key: 'confirmation', label: 'Confirmation' },
  { key: 'marriage', label: 'Marriage' },
] as const;

type SacramentKey = (typeof SACRAMENTS)[number]['key'];

interface RecordForm {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  missionStation: string;
  street: string;
  city: string;
  sacraments: Record<SacramentKey, { date: string; location: string }>;
  notes: string;
  isActive: boolean;
}

const emptyForm = (): RecordForm => ({
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  missionStation: '',
  street: '',
  city: '',
  sacraments: {
    baptism: { date: '', location: '' },
    firstCommunion: { date: '', location: '' },
    confirmation: { date: '', location: '' },
    marriage: { date: '', location: '' },
  },
  notes: '',
  isActive: true,
});

const idOf = (ref: unknown): string =>
  typeof ref === 'string' ? ref : ref && typeof ref === 'object' && '_id' in ref ? String((ref as { _id: string })._id) : '';

const toForm = (p: Parishioner): RecordForm => {
  const form = emptyForm();
  return {
    ...form,
    firstName: p.firstName,
    lastName: p.lastName,
    email: p.email || '',
    phone: p.phone || '',
    missionStation: idOf(p.missionStation),
    street: p.address?.street || '',
    city: p.address?.city || '',
    sacraments: Object.fromEntries(
      SACRAMENTS.map(({ key }) => [
        key,
        { date: p.sacraments?.[key]?.date?.slice(0, 10) || '', location: p.sacraments?.[key]?.location || '' },
      ]),
    ) as RecordForm['sacraments'],
    notes: p.notes || '',
    isActive: p.isActive !== false,
  };
};

const toPayload = (f: RecordForm, existing?: Parishioner): Partial<Parishioner> => ({
  firstName: f.firstName.trim(),
  lastName: f.lastName.trim(),
  email: f.email.trim(),
  phone: f.phone.trim(),
  missionStation: f.missionStation,
  address: { ...existing?.address, street: f.street.trim(), city: f.city.trim() },
  sacraments: Object.fromEntries(
    SACRAMENTS.map(({ key }) => [
      key,
      { date: f.sacraments[key].date || undefined, location: f.sacraments[key].location.trim() },
    ]),
  ),
  notes: f.notes,
  isActive: f.isActive,
});

const contactOf = (p: Parishioner) =>
  p.email || (typeof p.user === 'object' && p.user ? p.user.email : '') || '';

const focusRing =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 focus-visible:ring-offset-ivory';
const fieldClass = `w-full text-sm bg-white border border-line rounded-lg px-3 py-2 ${focusRing}`;
const labelClass = 'block text-sm font-semibold text-ink mb-1';
const primaryBtn = `px-4 py-2 text-sm font-semibold rounded-full bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-40 transition-colors ${focusRing}`;
const quietBtn = `px-3.5 py-1.5 text-sm font-semibold rounded-full border border-line text-ink hover:bg-ivory-2 transition-colors ${focusRing}`;

export default function ManageParishioners() {
  const navigate = useNavigate();
  const [user] = useState(getStoredUser());
  const [records, setRecords] = useState<Parishioner[]>([]);
  const [stations, setStations] = useState<MissionStation[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  // null = closed, 'new' = adding, otherwise the id of the record being edited
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<RecordForm>(emptyForm());
  const [saving, setSaving] = useState(false);
  const hasFetchedRef = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);

  const fetchAll = useCallback(async () => {
    try {
      setLoading(true);
      const [list, stationList] = await Promise.all([
        parishionersAPI.getAll(),
        missionStationsAPI.getAll().catch(() => [] as MissionStation[]),
      ]);
      setRecords(list);
      setStations(stationList);
    } catch (error) {
      console.error('Error fetching parish register:', error);
      alert('Failed to load the parish register');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (!can(user, 'Parishioners')) {
      navigate('/admin/dashboard');
      return;
    }
    if (!hasFetchedRef.current) {
      hasFetchedRef.current = true;
      fetchAll();
    }
  }, [user, navigate, fetchAll]);

  useEffect(() => {
    if (editing) formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [editing]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((p) => {
      if (!showInactive && p.isActive === false) return false;
      if (!q) return true;
      return [p.firstName, p.lastName, contactOf(p), p.phone].some((v) => v?.toLowerCase().includes(q));
    });
  }, [records, search, showInactive]);

  const startNew = () => {
    setForm(emptyForm());
    setEditing('new');
  };

  const startEdit = (p: Parishioner) => {
    setForm(toForm(p));
    setEditing(p._id);
  };

  const editingRecord = editing && editing !== 'new' ? records.find((r) => r._id === editing) : undefined;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const payload = toPayload(form, editingRecord);
      if (editingRecord) {
        await parishionersAPI.update(editingRecord._id, payload);
      } else {
        await parishionersAPI.create(payload);
      }
      setEditing(null);
      fetchAll();
    } catch (error: any) {
      alert(error.response?.data?.error || error.response?.data?.message || 'Failed to save the record');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: Parishioner) => {
    if (!confirm(`Remove ${p.firstName} ${p.lastName} from the parish register? This cannot be undone. To keep the history, mark them inactive instead.`)) {
      return;
    }
    try {
      await parishionersAPI.delete(p._id);
      if (editing === p._id) setEditing(null);
      fetchAll();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to remove the record');
    }
  };

  const setSacrament = (key: SacramentKey, field: 'date' | 'location', value: string) =>
    setForm((f) => ({ ...f, sacraments: { ...f.sacraments, [key]: { ...f.sacraments[key], [field]: value } } }));

  if (!user) return null;

  const stationName = (p: Parishioner) =>
    typeof p.missionStation === 'object' && p.missionStation ? p.missionStation.name : '';

  return (
    <div className="min-h-screen bg-ivory text-ink">
      <header className="border-b border-line bg-ivory/95 backdrop-blur sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap gap-3 justify-between items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-700">Administration</p>
            <h1 className="font-serif text-2xl sm:text-3xl text-ink">Parish register</h1>
          </div>
          <button
            onClick={() => navigate('/admin/dashboard')}
            className={`inline-flex items-center px-4 py-2 text-sm font-semibold text-ink-soft border border-line rounded-full hover:text-ink hover:bg-ivory-2 transition-colors ${focusRing}`}
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Dashboard
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-start gap-4">
          <p className="flex-1 text-sm text-ink-soft">
            The parishioners the office keeps on record, with their contact details and sacraments. A
            record needs no account. These contacts also appear in Send Message.
          </p>
          {editing !== 'new' && (
            <button onClick={startNew} className={`shrink-0 self-start ${primaryBtn}`}>
              Add parishioner
            </button>
          )}
        </div>

        {editing && (
          <form ref={formRef} onSubmit={handleSave} className="border border-line rounded-xl bg-white/70 p-4 sm:p-6 mb-8 scroll-mt-28">
            <h2 className="font-serif text-xl text-ink mb-1">
              {editingRecord ? `${editingRecord.firstName} ${editingRecord.lastName}` : 'New parishioner'}
            </h2>
            {editingRecord?.user && (
              <p className="text-xs text-ink-soft mb-4">
                Has an account, so they can also edit this record themselves.
              </p>
            )}

            <div className="grid gap-4 sm:grid-cols-2 mt-4">
              <div>
                <label htmlFor="p-first" className={labelClass}>First name *</label>
                <input id="p-first" required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} className={fieldClass} />
              </div>
              <div>
                <label htmlFor="p-last" className={labelClass}>Last name *</label>
                <input id="p-last" required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} className={fieldClass} />
              </div>
              <div>
                <label htmlFor="p-phone" className={labelClass}>Phone</label>
                <input id="p-phone" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={fieldClass} />
              </div>
              <div>
                <label htmlFor="p-email" className={labelClass}>Email</label>
                <input id="p-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={fieldClass} />
              </div>
              <div>
                <label htmlFor="p-station" className={labelClass}>Mission station</label>
                <select id="p-station" value={form.missionStation} onChange={(e) => setForm({ ...form, missionStation: e.target.value })} className={fieldClass}>
                  <option value="">—</option>
                  {stations.map((s) => (
                    <option key={s._id} value={s._id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="p-city" className={labelClass}>Town / quarter</label>
                <input id="p-city" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className={fieldClass} />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="p-street" className={labelClass}>Address</label>
                <input id="p-street" value={form.street} onChange={(e) => setForm({ ...form, street: e.target.value })} className={fieldClass} />
              </div>
            </div>

            <fieldset className="mt-6">
              <legend className="text-xs font-bold uppercase tracking-[0.14em] text-primary-700 mb-3">Sacraments received</legend>
              <div className="grid gap-x-4 gap-y-3 sm:grid-cols-[10rem_1fr_1fr] items-center">
                {SACRAMENTS.map(({ key, label }) => (
                  <div key={key} className="contents">
                    <span className="text-sm font-semibold text-ink">{label}</span>
                    <input
                      type="date"
                      aria-label={`${label} date`}
                      value={form.sacraments[key].date}
                      onChange={(e) => setSacrament(key, 'date', e.target.value)}
                      className={fieldClass}
                    />
                    <input
                      aria-label={`${label} place`}
                      placeholder="Place"
                      value={form.sacraments[key].location}
                      onChange={(e) => setSacrament(key, 'location', e.target.value)}
                      className={`${fieldClass} mb-2 sm:mb-0`}
                    />
                  </div>
                ))}
              </div>
            </fieldset>

            <div className="mt-6">
              <label htmlFor="p-notes" className={labelClass}>Notes</label>
              <textarea id="p-notes" rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={`${fieldClass} resize-y`} />
            </div>

            <label className="mt-4 flex items-center gap-2 text-sm text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                className="h-4 w-4 rounded border-line text-primary-600 focus-visible:ring-2 focus-visible:ring-primary-600"
              />
              Active member <span className="text-ink-soft">(untick for those who have moved away or died)</span>
            </label>

            <div className="flex justify-end gap-2 mt-6">
              <button type="button" onClick={() => setEditing(null)} className={`px-3.5 py-1.5 text-sm font-semibold rounded-full text-ink-soft hover:text-ink ${focusRing}`}>
                Cancel
              </button>
              <button type="submit" disabled={saving} className={primaryBtn}>
                {saving ? 'Saving…' : editingRecord ? 'Save changes' : 'Add to register'}
              </button>
            </div>
          </form>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
          <label htmlFor="register-search" className="sr-only">Search the register</label>
          <input
            id="register-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email or phone"
            className={`${fieldClass} sm:max-w-sm`}
          />
          <label className="flex items-center gap-2 text-sm text-ink-soft cursor-pointer">
            <input
              type="checkbox"
              checked={showInactive}
              onChange={(e) => setShowInactive(e.target.checked)}
              className="h-4 w-4 rounded border-line text-primary-600 focus-visible:ring-2 focus-visible:ring-primary-600"
            />
            Show inactive
          </label>
          <p className="text-xs text-ink-soft sm:ml-auto">
            {visible.length} of {records.length} {records.length === 1 ? 'record' : 'records'}
          </p>
        </div>

        {loading ? (
          <div className="border border-line rounded-xl bg-white/60 p-12 text-center">
            <div className="inline-block animate-spin motion-reduce:animate-none rounded-full h-10 w-10 border-b-2 border-primary-600"></div>
            <p className="mt-4 text-ink-soft">Loading the register…</p>
          </div>
        ) : visible.length === 0 ? (
          <div className="border border-line rounded-xl bg-white/60 p-12 text-center">
            <h2 className="font-serif text-xl text-ink">{records.length === 0 ? 'The register is empty' : 'No matches'}</h2>
            <p className="mt-2 text-sm text-ink-soft">
              {records.length === 0 ? 'Add the first parishioner with Add parishioner.' : 'Try another search.'}
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {visible.map((p) => {
              const contact = [contactOf(p), p.phone].filter(Boolean).join(' · ');
              return (
                <li key={p._id} className="border border-line rounded-xl bg-white/70 p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-serif text-lg text-ink truncate">
                        {p.lastName}, {p.firstName}
                      </h3>
                      {p.user && (
                        <span className="px-2 py-0.5 text-xs rounded-full border border-line text-ink-soft" title="Can sign in and edit their own record">
                          Has account
                        </span>
                      )}
                      {p.isActive === false && (
                        <span className="px-2 py-0.5 text-xs rounded-full border border-dashed border-line text-ink-soft">Inactive</span>
                      )}
                    </div>
                    <p className="text-sm text-ink-soft truncate">
                      {[contact || 'No contact details', stationName(p)].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button onClick={() => startEdit(p)} className={quietBtn}>Edit</button>
                    <button
                      onClick={() => handleDelete(p)}
                      className={`px-3.5 py-1.5 text-sm font-semibold rounded-full border border-red-200 text-red-700 hover:bg-red-50 transition-colors ${focusRing}`}
                    >
                      Remove
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </div>
  );
}
