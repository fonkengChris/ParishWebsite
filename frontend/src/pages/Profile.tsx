import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import Layout from '../components/Layout';
import PageHeader from '../components/ui/PageHeader';
import { Alert, Field, FormSection } from '../components/ui/Form';
import { Loading } from '../components/ui/States';
import { focusRing, input, primaryButton, secondaryButton, textLink } from '../components/ui/styles';
import { useParish } from '../contexts/ParishContext';
import { authAPI, parishionersAPI, missionStationsAPI, apostolatesAPI } from '../services/api';
import { isAuthenticated } from '../utils/auth';
import type { Parishioner, MissionStation, Apostolate } from '../types';

/**
 * Edit a parishioner profile (/profile/edit, or /profile/edit/:id for staff). The loading
 * and saving logic is unchanged from before the redesign; only the form's layout is new.
 */
export default function EditProfile() {
  const { id } = useParams<{ id: string }>();
  const { parish } = useParish();
  const [parishioner, setParishioner] = useState<Parishioner | null>(null);
  const [missionStations, setMissionStations] = useState<MissionStation[]>([]);
  const [apostolates, setApostolates] = useState<Apostolate[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [noProfileForAccount, setNoProfileForAccount] = useState(false);

  const [formData, setFormData] = useState({
    // Basic Information
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    dateOfBirth: '',
    
    // Address
    street: '',
    city: '',
    state: '',
    zipCode: '',
    country: '',
    
    // Parish Information
    missionStation: '',
    
    // Family Members
    familyMembers: [{ name: '', relationship: '', dateOfBirth: '' }],
    
    // Sacraments
    baptismDate: '',
    baptismLocation: '',
    firstCommunionDate: '',
    firstCommunionLocation: '',
    confirmationDate: '',
    confirmationLocation: '',
    marriageDate: '',
    marriageLocation: '',
    
    // Apostolates
    selectedApostolates: [] as string[],
    
    // Notes
    notes: '',
  });

  useEffect(() => {
    const loadData = async () => {
      try {
        const [stationsData, apostolatesData] = await Promise.all([
          missionStationsAPI.getAll(),
          apostolatesAPI.getAll(),
        ]);
        setMissionStations(stationsData);
        setApostolates(apostolatesData);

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
      
      // Get email from user object if populated
      const email = typeof data.user === 'object' && data.user !== null 
        ? data.user.email 
        : '';
      
      // Populate form with existing data
      setFormData({
        firstName: data.firstName || '',
        lastName: data.lastName || '',
        email: email,
        phone: data.phone || '',
        dateOfBirth: data.dateOfBirth ? data.dateOfBirth.split('T')[0] : '',
        street: data.address?.street || '',
        city: data.address?.city || '',
        state: data.address?.state || '',
        zipCode: data.address?.zipCode || '',
        country: data.address?.country || '',
        missionStation: typeof data.missionStation === 'object' && data.missionStation !== null
          ? data.missionStation._id
          : (data.missionStation as string) || '',
        familyMembers: data.familyMembers && data.familyMembers.length > 0
          ? data.familyMembers.map(fm => ({
              name: fm.name || '',
              relationship: fm.relationship || '',
              dateOfBirth: fm.dateOfBirth ? (typeof fm.dateOfBirth === 'string' ? fm.dateOfBirth.split('T')[0] : '') : '',
            }))
          : [{ name: '', relationship: '', dateOfBirth: '' }],
        baptismDate: data.sacraments?.baptism?.date ? data.sacraments.baptism.date.split('T')[0] : '',
        baptismLocation: data.sacraments?.baptism?.location || '',
        firstCommunionDate: data.sacraments?.firstCommunion?.date ? data.sacraments.firstCommunion.date.split('T')[0] : '',
        firstCommunionLocation: data.sacraments?.firstCommunion?.location || '',
        confirmationDate: data.sacraments?.confirmation?.date ? data.sacraments.confirmation.date.split('T')[0] : '',
        confirmationLocation: data.sacraments?.confirmation?.location || '',
        marriageDate: data.sacraments?.marriage?.date ? data.sacraments.marriage.date.split('T')[0] : '',
        marriageLocation: data.sacraments?.marriage?.location || '',
        selectedApostolates: data.apostolates
          ? data.apostolates.map(m => typeof m === 'object' && m !== null ? m._id : m as string)
          : [],
        notes: data.notes || '',
      });
      setLoading(false);
    } catch (error: any) {
      setError('Profile not found. Please check your email or registration ID.');
      setLoading(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const handleFamilyMemberChange = (index: number, field: string, value: string) => {
    const updated = [...formData.familyMembers];
    updated[index] = { ...updated[index], [field]: value };
    setFormData({ ...formData, familyMembers: updated });
  };

  const addFamilyMember = () => {
    setFormData({
      ...formData,
      familyMembers: [...formData.familyMembers, { name: '', relationship: '', dateOfBirth: '' }],
    });
  };

  const removeFamilyMember = (index: number) => {
    setFormData({
      ...formData,
      familyMembers: formData.familyMembers.filter((_, i) => i !== index),
    });
  };

  const handleApostolateChange = (apostolateId: string) => {
    setFormData({
      ...formData,
      selectedApostolates: formData.selectedApostolates.includes(apostolateId)
        ? formData.selectedApostolates.filter(id => id !== apostolateId)
        : [...formData.selectedApostolates, apostolateId],
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!parishioner) return;
    
    setSaving(true);
    setError('');
    setSuccess(false);

    try {
      const updateData = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        phone: formData.phone || undefined,
        dateOfBirth: formData.dateOfBirth || undefined,
        address: {
          street: formData.street || undefined,
          city: formData.city || undefined,
          state: formData.state || undefined,
          zipCode: formData.zipCode || undefined,
          country: formData.country || undefined,
        },
        missionStation: formData.missionStation || undefined,
        familyMembers: formData.familyMembers
          .filter(fm => fm.name.trim() !== '')
          .map(fm => ({
            name: fm.name,
            relationship: fm.relationship,
            dateOfBirth: fm.dateOfBirth || undefined,
          })),
        sacraments: {
          baptism: formData.baptismDate
            ? { date: formData.baptismDate, location: formData.baptismLocation || undefined }
            : undefined,
          firstCommunion: formData.firstCommunionDate
            ? { date: formData.firstCommunionDate, location: formData.firstCommunionLocation || undefined }
            : undefined,
          confirmation: formData.confirmationDate
            ? { date: formData.confirmationDate, location: formData.confirmationLocation || undefined }
            : undefined,
          marriage: formData.marriageDate
            ? { date: formData.marriageDate, location: formData.marriageLocation || undefined }
            : undefined,
        },
        apostolates: formData.selectedApostolates.length > 0 ? formData.selectedApostolates : undefined,
        notes: formData.notes || undefined,
      };

      const updated = await parishionersAPI.updateProfile(parishioner._id, updateData);
      setParishioner(updated);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const sacramentRows: { key: 'baptism' | 'firstCommunion' | 'confirmation' | 'marriage'; label: string }[] = [
    { key: 'baptism', label: 'Baptism' },
    { key: 'firstCommunion', label: 'First Holy Communion' },
    { key: 'confirmation', label: 'Confirmation' },
    { key: 'marriage', label: 'Marriage' },
  ];

  const Message = ({ title, children }: { title: string; children: React.ReactNode }) => (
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

  if (needsSignIn) {
    return (
      <Message title="Sign in to see your profile">
        <p>Your parishioner profile is private. Sign in with the email address the parish has for you.</p>
        <Link to="/login" className={`mt-8 ${primaryButton}`}>
          Sign in
        </Link>
        {parish.allowSelfRegistration && (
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

  if (!parishioner) {
    return (
      <Message title="Profile not found">
        <p>{error || 'We couldn’t find this profile.'}</p>
      </Message>
    );
  }

  const sacramentValue = (key: string, part: 'Date' | 'Location') =>
    (formData as unknown as Record<string, string>)[`${key}${part}`] ?? '';

  return (
    <Layout>
      <PageHeader
        eyebrow={id ? 'Parish register' : 'Your profile'}
        title={id ? `Edit ${formData.firstName || 'profile'}` : 'Edit your profile'}
        intro={
          id
            ? 'Update this parishioner’s details in the register.'
            : 'Keep your details up to date so the parish office can reach you and keep the register accurate.'
        }
      >
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to={`/profile${id ? `/${id}` : ''}`} className={secondaryButton}>
            View profile
          </Link>
          {!id && (
            <Link to="/profile/change-password" className={secondaryButton}>
              Change password
            </Link>
          )}
        </div>
      </PageHeader>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <form onSubmit={handleSubmit} className="max-w-4xl space-y-6">
          {success && <Alert tone="success">Your profile has been saved.</Alert>}
          {error && <Alert tone="error">{error}</Alert>}

          <FormSection title="About you">
            <div className="grid sm:grid-cols-2 gap-5">
              <Field id="firstName" label="First name">
                <input type="text" id="firstName" name="firstName" required autoComplete="given-name" value={formData.firstName} onChange={handleChange} className={input} />
              </Field>
              <Field id="lastName" label="Last name">
                <input type="text" id="lastName" name="lastName" required autoComplete="family-name" value={formData.lastName} onChange={handleChange} className={input} />
              </Field>
              <Field id="email" label="Email" hint="Linked to your account. To change it, ask the parish office.">
                <input type="email" id="email" name="email" value={formData.email} onChange={handleChange} disabled aria-describedby="email-hint" className={input} />
              </Field>
              <Field id="phone" label="Phone" optional>
                <input type="tel" id="phone" name="phone" autoComplete="tel" value={formData.phone} onChange={handleChange} className={input} />
              </Field>
              <Field id="dateOfBirth" label="Date of birth" optional>
                <input type="date" id="dateOfBirth" name="dateOfBirth" autoComplete="bday" value={formData.dateOfBirth} onChange={handleChange} className={input} />
              </Field>
            </div>
          </FormSection>

          <FormSection title="Address">
            <div className="grid sm:grid-cols-2 gap-5">
              <Field id="street" label="Street" optional className="sm:col-span-2">
                <input type="text" id="street" name="street" autoComplete="street-address" value={formData.street} onChange={handleChange} className={input} />
              </Field>
              <Field id="city" label="Town or city" optional>
                <input type="text" id="city" name="city" autoComplete="address-level2" value={formData.city} onChange={handleChange} className={input} />
              </Field>
              <Field id="state" label="Region" optional>
                <input type="text" id="state" name="state" autoComplete="address-level1" value={formData.state} onChange={handleChange} className={input} />
              </Field>
              <Field id="zipCode" label="Postcode" optional>
                <input type="text" id="zipCode" name="zipCode" autoComplete="postal-code" value={formData.zipCode} onChange={handleChange} className={input} />
              </Field>
              <Field id="country" label="Country" optional>
                <input type="text" id="country" name="country" autoComplete="country-name" value={formData.country} onChange={handleChange} className={input} />
              </Field>
            </div>
          </FormSection>

          <FormSection title="Your parish">
            <Field id="missionStation" label="Where you usually attend Mass" optional>
              <select id="missionStation" name="missionStation" value={formData.missionStation} onChange={handleChange} className={input}>
                <option value="">Choose a church or mission station</option>
                {missionStations.map((station) => (
                  <option key={station._id} value={station._id}>
                    {station.name}
                  </option>
                ))}
              </select>
            </Field>
          </FormSection>

          <FormSection
            title="Family"
            description="Members of your household."
            action={
              <button type="button" onClick={addFamilyMember} className={`text-sm font-semibold text-primary-800 hover:underline underline-offset-2 rounded ${focusRing}`}>
                + Add someone
              </button>
            }
          >
            <ul className="space-y-4">
              {formData.familyMembers.map((member, index) => (
                <li key={index} className="grid sm:grid-cols-[1fr_1fr_11rem_auto] gap-4 items-end rounded-xl bg-ivory-2/60 border border-line p-4">
                  <Field id={`fm-name-${index}`} label="Name">
                    <input type="text" id={`fm-name-${index}`} value={member.name} onChange={(e) => handleFamilyMemberChange(index, 'name', e.target.value)} className={input} />
                  </Field>
                  <Field id={`fm-rel-${index}`} label="Relationship">
                    <input
                      type="text"
                      id={`fm-rel-${index}`}
                      value={member.relationship}
                      onChange={(e) => handleFamilyMemberChange(index, 'relationship', e.target.value)}
                      placeholder="e.g. Daughter"
                      className={input}
                    />
                  </Field>
                  <Field id={`fm-dob-${index}`} label="Date of birth">
                    <input type="date" id={`fm-dob-${index}`} value={member.dateOfBirth} onChange={(e) => handleFamilyMemberChange(index, 'dateOfBirth', e.target.value)} className={input} />
                  </Field>
                  {formData.familyMembers.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeFamilyMember(index)}
                      aria-label={`Remove ${member.name || `family member ${index + 1}`}`}
                      className={`h-12 px-4 rounded-xl text-sm font-semibold text-red-700 hover:bg-red-50 ${focusRing}`}
                    >
                      Remove
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </FormSection>

          <FormSection title="Sacraments received" description="Leave any you haven't received blank.">
            <div className="space-y-4">
              {sacramentRows.map((row) => (
                <div key={row.key} className="grid sm:grid-cols-[12rem_1fr_1fr] gap-4 items-end">
                  <p className="font-serif font-semibold text-lg text-ink sm:pb-3">{row.label}</p>
                  <Field id={`${row.key}Date`} label="Date">
                    <input type="date" id={`${row.key}Date`} name={`${row.key}Date`} value={sacramentValue(row.key, 'Date')} onChange={handleChange} className={input} />
                  </Field>
                  <Field id={`${row.key}Location`} label="Church">
                    <input type="text" id={`${row.key}Location`} name={`${row.key}Location`} value={sacramentValue(row.key, 'Location')} onChange={handleChange} className={input} />
                  </Field>
                </div>
              ))}
            </div>
          </FormSection>

          {apostolates.length > 0 && (
            <FormSection title="Apostolates" description="Groups you belong to or would like to hear from.">
              <div className="grid sm:grid-cols-2 gap-3">
                {apostolates.map((apostolate) => (
                  <label key={apostolate._id} className="flex items-center gap-3 rounded-xl border border-line px-4 py-3 cursor-pointer hover:border-primary-600 focus-within:ring-2 focus-within:ring-primary-500">
                    <input
                      type="checkbox"
                      checked={formData.selectedApostolates.includes(apostolate._id)}
                      onChange={() => handleApostolateChange(apostolate._id)}
                      className="w-5 h-5 rounded border-line text-primary-600 focus:ring-primary-500"
                    />
                    <span className="text-ink">{apostolate.name}</span>
                  </label>
                ))}
              </div>
            </FormSection>
          )}

          <FormSection title="Anything else">
            <Field id="notes" label="A note for the parish office" optional>
              <textarea id="notes" name="notes" value={formData.notes} onChange={handleChange} rows={4} className={`${input} resize-y`} />
            </Field>
          </FormSection>

          <div className="flex flex-wrap justify-end gap-3">
            <Link to={`/profile${id ? `/${id}` : ''}`} className={secondaryButton}>
              Cancel
            </Link>
            <button type="submit" disabled={saving} className={`${primaryButton} disabled:opacity-60 disabled:cursor-not-allowed`}>
              {saving ? 'Saving…' : 'Save profile'}
            </button>
          </div>
        </form>
      </div>
    </Layout>
  );
}
