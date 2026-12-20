import { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { parishConfigAPI } from '../../services/api';
import { getStoredUser } from '../../utils/auth';
import { useParish } from '../../contexts/ParishContext';
import ImageUploadField from '../../components/admin/ImageUploadField';
import type { ParishConfig, ChurchLeader } from '../../types';
import AdminHeader from '../../components/admin/AdminHeader';

const inputClass =
  'w-full px-4 py-2.5 border border-line rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-600 transition-colors';
const labelClass = 'block text-sm font-semibold text-ink mb-2';

const EMPTY_LEADER: ChurchLeader = { name: '', title: '', image: '' };
const emptyLeadership = () => ({ pope: { ...EMPTY_LEADER }, bishops: [] as ChurchLeader[] });

/**
 * Fill any section missing from the stored settings with blanks, so a record saved by an
 * older version (or created piecemeal) can't crash the form. Blanks, never the public
 * site's display defaults ("The Diocese"…), so saving doesn't write made-up values.
 */
function withAllSections(data: Partial<ParishConfig>): ParishConfig {
  return {
    ...data,
    name: data.name ?? '',
    diocese: data.diocese ?? '',
    dioceseUrl: data.dioceseUrl ?? '',
    city: data.city ?? '',
    region: data.region ?? '',
    country: data.country ?? '',
    neighbourhood: data.neighbourhood ?? '',
    tagline: data.tagline ?? '',
    currency: data.currency ?? 'XAF',
    coordinates: { lat: 0, lng: 0, ...data.coordinates },
    contact: { phone: '', email: '', address: '', officeHours: [], ...data.contact },
    social: { ...data.social },
    patron: { name: '', descriptor: '', ...data.patron },
    assets: { logoUrl: '', faviconUrl: '', heroUrl: '', ...data.assets },
  } as ParishConfig;
}

export default function ManageParishSettings() {
  const navigate = useNavigate();
  const { refresh } = useParish();
  const [user, setUser] = useState(getStoredUser());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState<ParishConfig | null>(null);
  const [officeHoursText, setOfficeHoursText] = useState('');
  const hasFetchedRef = useRef(false);

  const fetchConfig = useCallback(async () => {
    try {
      setLoading(true);
      const data = await parishConfigAPI.get();
      setForm(withAllSections(data));
      setOfficeHoursText((data.contact?.officeHours || []).join('\n'));
    } catch (error) {
      console.error('Error fetching parish config:', error);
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
      fetchConfig();
    }
  }, [navigate, fetchConfig]);

  const set = <K extends keyof ParishConfig>(key: K, value: ParishConfig[K]) =>
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));

  const setPope = (field: keyof ChurchLeader, value: string) =>
    setForm((prev) => {
      if (!prev) return prev;
      const lead = prev.leadership ?? emptyLeadership();
      return { ...prev, leadership: { ...lead, pope: { ...lead.pope, [field]: value } } };
    });

  const setBishop = (i: number, field: keyof ChurchLeader, value: string) =>
    setForm((prev) => {
      if (!prev) return prev;
      const lead = prev.leadership ?? emptyLeadership();
      const bishops = lead.bishops.map((b, idx) => (idx === i ? { ...b, [field]: value } : b));
      return { ...prev, leadership: { ...lead, bishops } };
    });

  const addBishop = () =>
    setForm((prev) => {
      if (!prev) return prev;
      const lead = prev.leadership ?? emptyLeadership();
      return { ...prev, leadership: { ...lead, bishops: [...lead.bishops, { ...EMPTY_LEADER }] } };
    });

  const removeBishop = (i: number) =>
    setForm((prev) => {
      if (!prev) return prev;
      const lead = prev.leadership ?? emptyLeadership();
      return { ...prev, leadership: { ...lead, bishops: lead.bishops.filter((_, idx) => idx !== i) } };
    });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    try {
      setSaving(true);
      const payload: Partial<ParishConfig> = {
        ...form,
        contact: {
          ...form.contact,
          officeHours: officeHoursText.split('\n').map((l) => l.trim()).filter(Boolean),
        },
      };
      await parishConfigAPI.update(payload);
      await refresh();
      setSaved(true);
      setTimeout(() => setSaved(false), 4000);
    } catch (error) {
      console.error('Error saving parish config:', error);
      alert('Failed to save parish settings');
    } finally {
      setSaving(false);
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-ivory text-ink">
      <AdminHeader narrow title="Parish settings" description="Identity, contacts, branding & assets" />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {loading || !form ? (
          <div className="bg-white rounded-2xl shadow-card border border-line p-12 text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
            <p className="mt-4 text-ink-soft font-medium">Loading parish settings...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Identity */}
            <fieldset className="bg-white rounded-2xl shadow-card border border-line p-6">
              <legend className="text-lg font-bold text-ink px-2">Identity</legend>
              <div className="grid md:grid-cols-2 gap-5 mt-2">
                <div>
                  <label htmlFor="parishsettings-parish-name" className={labelClass}>Parish Name</label>
                  <input
                  id="parishsettings-parish-name" className={inputClass} value={form.name} onChange={(e) => set('name', e.target.value)} />
                </div>
                <div>
                  <label htmlFor="parishsettings-tagline" className={labelClass}>Tagline</label>
                  <input
                  id="parishsettings-tagline" className={inputClass} value={form.tagline} onChange={(e) => set('tagline', e.target.value)} placeholder="e.g. Holy Ground" />
                </div>
                <div>
                  <label htmlFor="parishsettings-diocese" className={labelClass}>Diocese</label>
                  <input
                  id="parishsettings-diocese" className={inputClass} value={form.diocese} onChange={(e) => set('diocese', e.target.value)} />
                </div>
                <div>
                  <label htmlFor="parishsettings-diocese-website-url" className={labelClass}>Diocese Website URL</label>
                  <input
                  id="parishsettings-diocese-website-url" className={inputClass} value={form.dioceseUrl} onChange={(e) => set('dioceseUrl', e.target.value)} placeholder="https://…" />
                </div>
                <div>
                  <label htmlFor="parishsettings-city" className={labelClass}>City</label>
                  <input
                  id="parishsettings-city" className={inputClass} value={form.city} onChange={(e) => set('city', e.target.value)} />
                </div>
                <div>
                  <label htmlFor="parishsettings-region-state" className={labelClass}>Region / State</label>
                  <input
                  id="parishsettings-region-state" className={inputClass} value={form.region} onChange={(e) => set('region', e.target.value)} />
                </div>
                <div>
                  <label htmlFor="parishsettings-country" className={labelClass}>Country</label>
                  <input
                  id="parishsettings-country" className={inputClass} value={form.country} onChange={(e) => set('country', e.target.value)} />
                </div>
                <div>
                  <label htmlFor="parishsettings-neighbourhood" className={labelClass}>Neighbourhood</label>
                  <input
                  id="parishsettings-neighbourhood" className={inputClass} value={form.neighbourhood} onChange={(e) => set('neighbourhood', e.target.value)} />
                </div>
                <div>
                  <label htmlFor="parishsettings-latitude" className={labelClass}>Latitude</label>
                  <input
                  id="parishsettings-latitude" type="number" step="any" className={inputClass} value={form.coordinates.lat}
                    onChange={(e) => set('coordinates', { ...form.coordinates, lat: parseFloat(e.target.value) || 0 })} />
                </div>
                <div>
                  <label htmlFor="parishsettings-longitude" className={labelClass}>Longitude</label>
                  <input
                  id="parishsettings-longitude" type="number" step="any" className={inputClass} value={form.coordinates.lng}
                    onChange={(e) => set('coordinates', { ...form.coordinates, lng: parseFloat(e.target.value) || 0 })} />
                </div>
                <div>
                  <label htmlFor="parishsettings-display-currency" className={labelClass}>Display Currency</label>
                  <input
                  id="parishsettings-display-currency" className={inputClass} value={form.currency} onChange={(e) => set('currency', e.target.value)} placeholder="XAF" />
                </div>
              </div>
            </fieldset>

            {/* Patron */}
            <fieldset className="bg-white rounded-2xl shadow-card border border-line p-6">
              <legend className="text-lg font-bold text-ink px-2">Patron Saint</legend>
              <div className="grid md:grid-cols-2 gap-5 mt-2">
                <div>
                  <label htmlFor="parishsettings-patron-name" className={labelClass}>Patron Name</label>
                  <input
                  id="parishsettings-patron-name" className={inputClass} value={form.patron.name} onChange={(e) => set('patron', { ...form.patron, name: e.target.value })} />
                </div>
                <div>
                  <label htmlFor="parishsettings-patron-descriptor" className={labelClass}>Patron Descriptor</label>
                  <input
                  id="parishsettings-patron-descriptor" className={inputClass} value={form.patron.descriptor} onChange={(e) => set('patron', { ...form.patron, descriptor: e.target.value })} placeholder="e.g. Patron of the Sick" />
                </div>
              </div>
            </fieldset>

            {/* Church Leadership */}
            <fieldset className="bg-white rounded-2xl shadow-card border border-line p-6">
              <legend className="text-lg font-bold text-ink px-2">Church Leadership</legend>
              <p className="text-sm text-ink-soft mt-1 mb-4 px-2">
                Shown on the Home page. The Holy Father is the same for the whole Church; the
                bishop(s) depend on your diocese. Image URLs work like assets (e.g. <code>/images/bishop.jpeg</code>).
              </p>

              <h3 className="text-sm font-bold text-ink px-2 mb-2">Holy Father</h3>
              <div className="grid md:grid-cols-3 gap-5 mb-6">
                <div>
                  <label htmlFor="parishsettings-name" className={labelClass}>Name</label>
                  <input
                  id="parishsettings-name" className={inputClass} value={(form.leadership ?? emptyLeadership()).pope.name}
                    onChange={(e) => setPope('name', e.target.value)} placeholder="Pope Leo XIV" />
                </div>
                <div>
                  <label htmlFor="parishsettings-title" className={labelClass}>Title</label>
                  <input
                  id="parishsettings-title" className={inputClass} value={(form.leadership ?? emptyLeadership()).pope.title}
                    onChange={(e) => setPope('title', e.target.value)} placeholder="Bishop of Rome · Successor of St. Peter" />
                </div>
                <ImageUploadField
                  label="Photo"
                  value={(form.leadership ?? emptyLeadership()).pope.image}
                  onChange={(url) => setPope('image', url)}
                />
              </div>

              <div className="flex items-center justify-between px-2 mb-2">
                <h3 className="text-sm font-bold text-ink">Bishop(s)</h3>
                <button type="button" onClick={addBishop}
                  className="text-sm font-medium text-primary-700 hover:text-primary-900">+ Add bishop</button>
              </div>
              {(form.leadership ?? emptyLeadership()).bishops.length === 0 ? (
                <p className="text-sm text-ink-soft px-2">No bishops added yet.</p>
              ) : (
                (form.leadership ?? emptyLeadership()).bishops.map((bishop, i) => (
                  <div key={i} className="grid md:grid-cols-[1fr_1fr_1.4fr_auto] gap-5 items-start mb-4 pb-4 border-b border-line last:border-0">
                    <div>
                      <label htmlFor="parishsettings-name-2" className={labelClass}>Name</label>
                      <input
                  id="parishsettings-name-2" className={inputClass} value={bishop.name}
                        onChange={(e) => setBishop(i, 'name', e.target.value)} placeholder="Most Rev. …" />
                    </div>
                    <div>
                      <label htmlFor="parishsettings-title-2" className={labelClass}>Title</label>
                      <input
                  id="parishsettings-title-2" className={inputClass} value={bishop.title}
                        onChange={(e) => setBishop(i, 'title', e.target.value)} placeholder="Bishop of …" />
                    </div>
                    <ImageUploadField
                      label="Photo"
                      value={bishop.image}
                      onChange={(url) => setBishop(i, 'image', url)}
                    />
                    <button type="button" onClick={() => removeBishop(i)}
                      className="mt-9 px-3 py-2.5 text-sm font-medium text-red-600 hover:text-red-800">Remove</button>
                  </div>
                ))
              )}
            </fieldset>

            {/* Contact */}
            <fieldset className="bg-white rounded-2xl shadow-card border border-line p-6">
              <legend className="text-lg font-bold text-ink px-2">Contact</legend>
              <div className="grid md:grid-cols-2 gap-5 mt-2">
                <div>
                  <label htmlFor="parishsettings-phone" className={labelClass}>Phone</label>
                  <input
                  id="parishsettings-phone" className={inputClass} value={form.contact.phone} onChange={(e) => set('contact', { ...form.contact, phone: e.target.value })} />
                </div>
                <div>
                  <label htmlFor="parishsettings-email" className={labelClass}>Email</label>
                  <input
                  id="parishsettings-email" className={inputClass} value={form.contact.email} onChange={(e) => set('contact', { ...form.contact, email: e.target.value })} />
                </div>
                <div className="md:col-span-2">
                  <label htmlFor="parishsettings-address" className={labelClass}>Address</label>
                  <input
                  id="parishsettings-address" className={inputClass} value={form.contact.address} onChange={(e) => set('contact', { ...form.contact, address: e.target.value })} />
                </div>
                <div className="md:col-span-2">
                  <label htmlFor="parishsettings-office-hours-one-line-per-row" className={labelClass}>Office Hours <span className="font-normal text-ink-soft">(one line per row)</span></label>
                  <textarea
                  id="parishsettings-office-hours-one-line-per-row" rows={3} className={`${inputClass} resize-none`} value={officeHoursText} onChange={(e) => setOfficeHoursText(e.target.value)} />
                </div>
              </div>
            </fieldset>

            {/* Online accounts */}
            <fieldset className="bg-white rounded-2xl shadow-card border border-line p-6">
              <legend className="text-lg font-bold text-ink px-2">Online Accounts</legend>
              <p className="text-sm text-ink-soft mt-1 mb-4 px-2">
                Visitors never need an account to use the site. Staff accounts are created under Users, and
                the office keeps the parish register under Parish Register.
              </p>
              <label htmlFor="parishsettings-set-allowselfregistration-e-target-check" className="flex items-start gap-3 px-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="mt-1 h-4 w-4 rounded border-line text-primary-600 focus:ring-2 focus:ring-primary-500"
                  checked={form.allowSelfRegistration === true}
                  onChange={(e) => set('allowSelfRegistration', e.target.checked)}
                />
                <span>
                  <span className="block text-sm font-semibold text-ink">Let parishioners create their own accounts</span>
                  <span className="block text-sm text-ink-soft">
                    Shows Sign in in the menu and opens the registration page. Each new account is added to the parish register.
                  </span>
                </span>
              </label>
            </fieldset>

            {/* Social */}
            <fieldset className="bg-white rounded-2xl shadow-card border border-line p-6">
              <legend className="text-lg font-bold text-ink px-2">Social Links</legend>
              <div className="grid md:grid-cols-2 gap-5 mt-2">
                {(['facebook', 'youtube', 'instagram', 'whatsapp', 'twitter'] as const).map((key) => (
                  <div key={key}>
                    <label className={`${labelClass} capitalize`}>{key}</label>
                    <input
                  id="parishsettings-set-allowselfregistration-e-target-check" className={inputClass} value={form.social[key] || ''} onChange={(e) => set('social', { ...form.social, [key]: e.target.value })} placeholder="https://…" />
                  </div>
                ))}
              </div>
            </fieldset>

            {/* Assets */}
            <fieldset className="bg-white rounded-2xl shadow-card border border-line p-6">
              <legend className="text-lg font-bold text-ink px-2">Assets</legend>
              <p className="text-sm text-ink-soft mt-1 mb-3 px-2">
                URLs to the logo, favicon, and hero image. Drop files in <code>frontend/public/</code> and reference them (e.g. <code>/images/hero.jpg</code>), or use a full CDN URL.
              </p>
              <div className="grid md:grid-cols-3 gap-5">
                <ImageUploadField
                  label="Logo"
                  value={form.assets.logoUrl}
                  onChange={(url) => set('assets', { ...form.assets, logoUrl: url })}
                />
                <ImageUploadField
                  label="Favicon"
                  value={form.assets.faviconUrl}
                  onChange={(url) => set('assets', { ...form.assets, faviconUrl: url })}
                />
                <ImageUploadField
                  label="Hero Image"
                  value={form.assets.heroUrl}
                  onChange={(url) => set('assets', { ...form.assets, heroUrl: url })}
                />
              </div>
            </fieldset>

            <div className="flex items-center justify-end gap-4 sticky bottom-0 bg-gradient-to-t from-ivory via-ivory/90 to-transparent py-4">
              <span role="status" className="text-sm font-medium text-primary-700">{saved ? 'Saved ✓' : ''}</span>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 shadow-sm transition-all disabled:opacity-50"
              >
                {saving ? 'Saving…' : 'Save Parish Settings'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
