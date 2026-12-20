import { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { eventsAPI } from '../../services/api';
import { getStoredUser } from '../../utils/auth';
import ImageUploadField from '../../components/admin/ImageUploadField';
import type { Event } from '../../types';
import AdminHeader from '../../components/admin/AdminHeader';

export default function ManageEvents() {
  const navigate = useNavigate();
  const [user, setUser] = useState(getStoredUser());
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Event | null>(null);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    startDate: '',
    endDate: '',
    location: '',
    image: '',
    isSeasonalService: false,
    isActive: true,
  });
  const hasFetchedRef = useRef(false);

  const fetchEvents = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await eventsAPI.getAllAdmin();
      setEvents(data);
    } catch (err: any) {
      console.error('Error fetching events:', err);
      setError(err.response?.data?.message || 'Failed to load events. Please try again.');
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

    // Only fetch once on mount
    if (!hasFetchedRef.current) {
      hasFetchedRef.current = true;
      fetchEvents();
    }
  }, [navigate, fetchEvents]);

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    
    if (!formData.title.trim()) {
      errors.title = 'Title is required';
    }
    
    if (!formData.startDate) {
      errors.startDate = 'Start date is required';
    }
    
    if (formData.endDate && formData.startDate && new Date(formData.endDate) < new Date(formData.startDate)) {
      errors.endDate = 'End date must be after start date';
    }
    
    if (formData.image && formData.image.trim()) {
      try {
        new URL(formData.image);
      } catch {
        errors.image = 'Please enter a valid URL';
      }
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErrors({});
    
    if (!validateForm()) {
      return;
    }

    try {
      setSubmitLoading(true);
      const submitData = {
        ...formData,
        endDate: formData.endDate || undefined,
        location: formData.location || undefined,
        image: formData.image || undefined,
      };
      if (editing) {
        await eventsAPI.update(editing._id, submitData);
      } else {
        await eventsAPI.create(submitData);
      }
      setShowForm(false);
      setEditing(null);
      setFormData({
        title: '',
        description: '',
        startDate: '',
        endDate: '',
        location: '',
        image: '',
        isSeasonalService: false,
        isActive: true,
      });
      await fetchEvents();
    } catch (err: any) {
      console.error('Error saving event:', err);
      const errorMessage = err.response?.data?.message || err.response?.data?.errors?.join(', ') || 'Failed to save event';
      setFormErrors({ submit: errorMessage });
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleEdit = (event: Event) => {
    setEditing(event);
    setFormData({
      title: event.title,
      description: event.description || '',
      startDate: event.startDate ? new Date(event.startDate).toISOString().slice(0, 16) : '',
      endDate: event.endDate ? new Date(event.endDate).toISOString().slice(0, 16) : '',
      location: event.location || '',
      image: event.image || '',
      isSeasonalService: event.isSeasonalService ?? false,
      isActive: event.isActive ?? true,
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this event?')) return;
    try {
      setDeleteLoading(id);
      await eventsAPI.delete(id);
      await fetchEvents();
    } catch (err: any) {
      console.error('Error deleting event:', err);
      alert(err.response?.data?.message || 'Failed to delete event');
    } finally {
      setDeleteLoading(null);
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-ivory text-ink">
      {/* Header */}
      <AdminHeader title="Events" description="Schedule and manage parish events" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Action Bar */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="font-serif text-xl font-semibold text-ink">
              {showForm ? (editing ? 'Edit Event' : 'Create New Event') : 'All Events'}
            </h2>
            <p className="text-sm text-ink-soft mt-1">
              {events.length} {events.length === 1 ? 'event' : 'events'} total
            </p>
          </div>
          {!showForm && (
            <button
              onClick={() => {
                setShowForm(true);
                setEditing(null);
                setFormData({
                  title: '',
                  description: '',
                  startDate: '',
                  endDate: '',
                  location: '',
                  image: '',
                  isSeasonalService: false,
                  isActive: true,
                });
              }}
              className="inline-flex items-center px-5 py-2.5 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 shadow-sm transition-all duration-200"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              New Event
            </button>
          )}
        </div>

        {/* Form */}
        {showForm && (
          <div className="bg-white rounded-2xl shadow-card border border-line p-6 mb-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-serif text-xl font-semibold text-ink">
                {editing ? 'Edit Event' : 'Create New Event'}
              </h2>
              <button aria-label="Close the form"
                onClick={() => {
                  setShowForm(false);
                  setEditing(null);
                  setFormErrors({});
                }}
                className="text-ink-soft hover:text-ink-soft transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            {formErrors.submit && (
              <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 rounded-lg">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm font-medium text-red-800">{formErrors.submit}</p>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="events-title" className="block text-sm font-semibold text-ink mb-2">
                    Title <span className="text-red-500">*</span>
                  </label>
                  <input
                  id="events-title"
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => {
                      setFormData({ ...formData, title: e.target.value });
                      if (formErrors.title) setFormErrors({ ...formErrors, title: '' });
                    }}
                    className={`w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-600 transition-colors ${
                      formErrors.title ? 'border-red-500' : 'border-line'
                    }`}
                    placeholder="Event title"
                  />
                  {formErrors.title && (
                    <p className="mt-1 text-sm text-red-600">{formErrors.title}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="events-location" className="block text-sm font-semibold text-ink mb-2">Location</label>
                  <input
                  id="events-location"
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="w-full px-4 py-2.5 border border-line rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-600 transition-colors"
                    placeholder="Event location"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="events-description" className="block text-sm font-semibold text-ink mb-2">
                  Description <span className="font-normal text-ink-soft">(optional)</span>
                </label>
                <textarea
                  id="events-description"
                  rows={6}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-2.5 border border-line rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-600 transition-colors resize-none"
                  placeholder="Event description"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="events-start-date-time" className="block text-sm font-semibold text-ink mb-2">
                    Start Date & Time <span className="text-red-500">*</span>
                  </label>
                  <input
                  id="events-start-date-time"
                    type="datetime-local"
                    required
                    value={formData.startDate}
                    onChange={(e) => {
                      setFormData({ ...formData, startDate: e.target.value });
                      if (formErrors.startDate) setFormErrors({ ...formErrors, startDate: '' });
                    }}
                    className={`w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-600 transition-colors ${
                      formErrors.startDate ? 'border-red-500' : 'border-line'
                    }`}
                  />
                  {formErrors.startDate && (
                    <p className="mt-1 text-sm text-red-600">{formErrors.startDate}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="events-end-date-time" className="block text-sm font-semibold text-ink mb-2">End Date & Time</label>
                  <input
                  id="events-end-date-time"
                    type="datetime-local"
                    value={formData.endDate}
                    onChange={(e) => {
                      setFormData({ ...formData, endDate: e.target.value });
                      if (formErrors.endDate) setFormErrors({ ...formErrors, endDate: '' });
                    }}
                    className={`w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-600 transition-colors ${
                      formErrors.endDate ? 'border-red-500' : 'border-line'
                    }`}
                  />
                  {formErrors.endDate && (
                    <p className="mt-1 text-sm text-red-600">{formErrors.endDate}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-ink mb-2">Image</label>
                <ImageUploadField
                  value={formData.image}
                  onChange={(url) => {
                    setFormData({ ...formData, image: url });
                    if (formErrors.image) setFormErrors({ ...formErrors, image: '' });
                  }}
                />
                {formErrors.image && (
                  <p className="mt-1 text-sm text-red-600">{formErrors.image}</p>
                )}
              </div>

              <div className="flex items-start p-4 bg-ivory-2/60 rounded-lg">
                <input
                  type="checkbox"
                  id="isSeasonalService"
                  checked={formData.isSeasonalService}
                  onChange={(e) => setFormData({ ...formData, isSeasonalService: e.target.checked })}
                  className="mt-0.5 w-4 h-4 text-primary-600 border-line rounded focus:ring-primary-500"
                />
                <label htmlFor="isSeasonalService" className="ml-3 text-sm text-ink">
                  <span className="font-medium">Seasonal service</span>
                  <span className="block text-ink-soft">
                    A special liturgy such as Christmas Eve, the Night Mass or Holy Week. Shown in the Home page's season band.
                  </span>
                </label>
              </div>

              <div className="flex items-center p-4 bg-ivory-2/60 rounded-lg">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="w-4 h-4 text-primary-600 border-line rounded focus:ring-primary-500"
                />
                <label htmlFor="isActive" className="ml-3 text-sm font-medium text-ink">
                  Active (visible to visitors)
                </label>
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-line">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditing(null);
                    setFormErrors({});
                  }}
                  className="px-6 py-2.5 text-sm font-medium text-ink bg-white border border-line rounded-lg hover:bg-ivory-2/60 transition-colors duration-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitLoading}
                  className="px-6 py-2.5 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                >
                  {submitLoading ? (
                    <span className="flex items-center">
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Saving...
                    </span>
                  ) : (
                    editing ? 'Update Event' : 'Create Event'
                  )}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Content */}
        {loading ? (
          <div className="bg-white rounded-2xl shadow-card border border-line p-12 text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
            <p className="mt-4 text-ink-soft font-medium">Loading events...</p>
          </div>
        ) : error ? (
          <div className="bg-white rounded-2xl shadow-card border border-line p-6">
            <div className="bg-red-50 border-l-4 border-red-500 rounded-lg p-4">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3 flex-1">
                  <p className="text-sm font-medium text-red-800">Error loading events</p>
                  <p className="mt-1 text-sm text-red-700">{error}</p>
                  <button
                    onClick={fetchEvents}
                    className="mt-3 inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors"
                  >
                    Retry
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : events.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-card border border-line p-12 text-center">
            <svg className="mx-auto h-12 w-12 text-ink-soft" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <h3 className="mt-4 text-lg font-medium text-ink">No events found</h3>
            <p className="mt-2 text-sm text-ink-soft">Get started by creating a new event.</p>
            <button
              onClick={() => {
                setShowForm(true);
                setEditing(null);
                setFormData({
                  title: '',
                  description: '',
                  startDate: '',
                  endDate: '',
                  location: '',
                  image: '',
                  isSeasonalService: false,
                  isActive: true,
                });
              }}
              className="mt-6 inline-flex items-center px-5 py-2.5 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 shadow-sm transition-all duration-200"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              New Event
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-card border border-line overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-line">
                <thead className="bg-ivory-2/60">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-ink uppercase tracking-wider">
                      Title
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-ink uppercase tracking-wider">
                      Start Date
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-ink uppercase tracking-wider">
                      End Date
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-ink uppercase tracking-wider">
                      Location
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-ink uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-ink uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-line">
                  {events.map((event) => (
                    <tr key={event._id} className="hover:bg-ivory-2/60 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-semibold text-ink">{event.title}</div>
                        {event.isSeasonalService && (
                          <span className="inline-flex mt-1 px-2 py-0.5 text-xs font-semibold rounded-full bg-primary-100 text-primary-900">
                            Seasonal service
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-ink-soft">
                          {new Date(event.startDate).toLocaleString()}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-ink-soft">
                          {event.endDate ? new Date(event.endDate).toLocaleString() : '-'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-ink-soft">
                          {event.location || '-'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${
                            event.isActive
                              ? 'bg-green-100 text-primary-800'
                              : 'bg-ivory-2 text-ink-soft ring-1 ring-inset ring-line'
                          }`}
                        >
                          {event.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex justify-end space-x-3">
                          <button
                            onClick={() => handleEdit(event)}
                            disabled={deleteLoading === event._id}
                            className="text-primary-600 hover:text-primary-900 disabled:opacity-50 transition-colors font-medium"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(event._id)}
                            disabled={deleteLoading === event._id}
                            className="text-red-600 hover:text-red-900 disabled:opacity-50 transition-colors font-medium"
                          >
                            {deleteLoading === event._id ? 'Deleting...' : 'Delete'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

