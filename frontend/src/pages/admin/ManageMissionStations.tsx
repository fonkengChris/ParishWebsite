import { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { missionStationsAPI } from '../../services/api';
import { getStoredUser } from '../../utils/auth';
import type { MissionStation } from '../../types';
import AdminHeader from '../../components/admin/AdminHeader';

export default function ManageMissionStations() {
  const navigate = useNavigate();
  const [user, setUser] = useState(getStoredUser());
  const [stations, setStations] = useState<MissionStation[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<MissionStation | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    location: '',
    description: '',
    isParishChurch: false,
    isActive: true,
  });
  const hasFetchedRef = useRef(false);

  const fetchStations = useCallback(async () => {
    try {
      setLoading(true);
      const data = await missionStationsAPI.getAllAdmin();
      setStations(data);
    } catch (error) {
      console.error('Error fetching mission stations:', error);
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
      fetchStations();
    }
  }, [navigate, fetchStations]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const submitData = {
        ...formData,
        location: formData.location || undefined,
        description: formData.description || undefined,
      };
      if (editing) {
        await missionStationsAPI.update(editing._id, submitData);
      } else {
        await missionStationsAPI.create(submitData);
      }
      setShowForm(false);
      setEditing(null);
      setFormData({
        name: '',
        location: '',
        description: '',
        isParishChurch: false,
        isActive: true,
      });
      fetchStations();
    } catch (error) {
      console.error('Error saving mission station:', error);
      alert('Failed to save mission station');
    }
  };

  const handleEdit = (station: MissionStation) => {
    setEditing(station);
    setFormData({
      name: station.name,
      location: station.location || '',
      description: station.description || '',
      isParishChurch: station.isParishChurch ?? false,
      isActive: station.isActive ?? true,
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this mission station?')) return;
    try {
      await missionStationsAPI.delete(id);
      fetchStations();
    } catch (error) {
      console.error('Error deleting mission station:', error);
      alert('Failed to delete mission station');
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-ivory text-ink">
      {/* Header */}
      <AdminHeader title="Mission stations" description="Manage parish mission stations" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Action Bar */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="font-serif text-xl font-semibold text-ink">
              {showForm ? (editing ? 'Edit Mission Station' : 'Create New Mission Station') : 'All Mission Stations'}
            </h2>
            <p className="text-sm text-ink-soft mt-1">
              {stations.length} {stations.length === 1 ? 'station' : 'stations'} total
            </p>
          </div>
          {!showForm && (
            <button
              onClick={() => {
                setShowForm(true);
                setEditing(null);
                setFormData({
                  name: '',
                  location: '',
                  description: '',
                  isParishChurch: false,
                  isActive: true,
                });
              }}
              className="inline-flex items-center px-5 py-2.5 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 shadow-sm transition-all duration-200"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              New Mission Station
            </button>
          )}
        </div>

        {/* Form */}
        {showForm && (
          <div className="bg-white rounded-2xl shadow-card border border-line p-6 mb-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-serif text-xl font-semibold text-ink">
                {editing ? 'Edit Mission Station' : 'Create New Mission Station'}
              </h2>
              <button aria-label="Close the form"
                onClick={() => {
                  setShowForm(false);
                  setEditing(null);
                }}
                className="text-ink-soft hover:text-ink-soft transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label htmlFor="missionstations-name" className="block text-sm font-semibold text-ink mb-2">
                  Name <span className="text-red-500">*</span>
                </label>
                <input
                  id="missionstations-name"
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2.5 border border-line rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-600 transition-colors"
                  placeholder="Mission station name"
                />
              </div>

              <div>
                <label htmlFor="missionstations-location" className="block text-sm font-semibold text-ink mb-2">Location</label>
                <input
                  id="missionstations-location"
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="w-full px-4 py-2.5 border border-line rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-600 transition-colors"
                  placeholder="Station location"
                />
              </div>

              <div>
                <label htmlFor="missionstations-description" className="block text-sm font-semibold text-ink mb-2">Description</label>
                <textarea
                  id="missionstations-description"
                  rows={6}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-2.5 border border-line rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-600 transition-colors resize-none"
                  placeholder="Station description"
                />
              </div>

              <div className="flex items-start p-4 bg-ivory-2/60 rounded-lg">
                <input
                  type="checkbox"
                  id="isParishChurch"
                  checked={formData.isParishChurch}
                  onChange={(e) => setFormData({ ...formData, isParishChurch: e.target.checked })}
                  className="mt-0.5 w-4 h-4 text-primary-600 border-line rounded focus:ring-primary-500"
                />
                <label htmlFor="isParishChurch" className="ml-3 text-sm text-ink">
                  <span className="font-medium">This is the parish church</span>
                  <span className="block text-ink-soft">
                    Its Mass, Confession and Adoration times are the ones shown on the Home page. Only one station can be the parish church.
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
                  }}
                  className="px-6 py-2.5 text-sm font-medium text-ink bg-white border border-line rounded-lg hover:bg-ivory-2/60 transition-colors duration-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 shadow-sm transition-all duration-200"
                >
                  {editing ? 'Update Mission Station' : 'Create Mission Station'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Content */}
        {loading ? (
          <div className="bg-white rounded-2xl shadow-card border border-line p-12 text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
            <p className="mt-4 text-ink-soft font-medium">Loading mission stations...</p>
          </div>
        ) : stations.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-card border border-line p-12 text-center">
            <svg className="mx-auto h-12 w-12 text-ink-soft" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <h3 className="mt-4 text-lg font-medium text-ink">No mission stations found</h3>
            <p className="mt-2 text-sm text-ink-soft">Get started by creating a new mission station.</p>
            <button
              onClick={() => {
                setShowForm(true);
                setEditing(null);
                setFormData({
                  name: '',
                  location: '',
                  description: '',
                  isParishChurch: false,
                  isActive: true,
                });
              }}
              className="mt-6 inline-flex items-center px-5 py-2.5 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 shadow-sm transition-all duration-200"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              New Mission Station
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-card border border-line overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-line">
                <thead className="bg-ivory-2/60">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-ink uppercase tracking-wider">
                      Name
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-ink uppercase tracking-wider">
                      Location
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-ink uppercase tracking-wider">
                      Description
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
                  {stations.map((station) => (
                    <tr key={station._id} className="hover:bg-ivory-2/60 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-semibold text-ink">{station.name}</div>
                        {station.isParishChurch && (
                          <span className="inline-flex mt-1 px-2 py-0.5 text-xs font-semibold rounded-full bg-primary-100 text-primary-800">
                            Parish church
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-ink-soft">
                          {station.location || '-'}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-ink-soft line-clamp-2 max-w-md">
                          {station.description || '-'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${
                            station.isActive
                              ? 'bg-primary-100 text-primary-800'
                              : 'bg-ivory-2 text-ink-soft ring-1 ring-inset ring-line'
                          }`}
                        >
                          {station.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex justify-end space-x-3">
                          <button
                            onClick={() => handleEdit(station)}
                            className="text-primary-600 hover:text-primary-900 transition-colors font-medium"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(station._id)}
                            className="text-red-600 hover:text-red-900 transition-colors font-medium"
                          >
                            Delete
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

