import { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { parishServicesAPI } from '../../services/api';
import { getStoredUser } from '../../utils/auth';
import type { ParishService } from '../../types';
import AdminHeader from '../../components/admin/AdminHeader';

const emptyForm = {
  name: '',
  description: '',
  details: '',
  order: 0,
  isActive: true,
};

export default function ManageParishServices() {
  const navigate = useNavigate();
  const [user, setUser] = useState(getStoredUser());
  const [services, setServices] = useState<ParishService[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<ParishService | null>(null);
  const [formData, setFormData] = useState(emptyForm);
  const hasFetchedRef = useRef(false);

  const fetchServices = useCallback(async () => {
    try {
      setLoading(true);
      const data = await parishServicesAPI.getAllAdmin();
      setServices(data);
    } catch (error) {
      console.error('Error fetching parish services:', error);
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
      fetchServices();
    }
  }, [navigate, fetchServices]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const submitData = {
        ...formData,
        description: formData.description || undefined,
        details: formData.details || undefined,
        order: Number(formData.order) || 0,
      };
      if (editing) {
        await parishServicesAPI.update(editing._id, submitData);
      } else {
        await parishServicesAPI.create(submitData);
      }
      setShowForm(false);
      setEditing(null);
      setFormData(emptyForm);
      fetchServices();
    } catch (error) {
      console.error('Error saving parish service:', error);
      alert('Failed to save parish service');
    }
  };

  const handleEdit = (service: ParishService) => {
    setEditing(service);
    setFormData({
      name: service.name,
      description: service.description || '',
      details: service.details || '',
      order: service.order ?? 0,
      isActive: service.isActive ?? true,
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this parish service?')) return;
    try {
      await parishServicesAPI.delete(id);
      fetchServices();
    } catch (error) {
      console.error('Error deleting parish service:', error);
      alert('Failed to delete parish service');
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-ivory text-ink">
      {/* Header */}
      <AdminHeader title="Formation" description="Youth formation, small Christian communities & other services" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Action Bar */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="font-serif text-xl font-semibold text-ink">
              {showForm ? (editing ? 'Edit Service' : 'Create New Service') : 'All Services'}
            </h2>
            <p className="text-sm text-ink-soft mt-1">
              {services.length} {services.length === 1 ? 'service' : 'services'} total
            </p>
          </div>
          {!showForm && (
            <button
              onClick={() => {
                setShowForm(true);
                setEditing(null);
                setFormData(emptyForm);
              }}
              className="inline-flex items-center px-5 py-2.5 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 shadow-sm transition-all duration-200"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              New Service
            </button>
          )}
        </div>

        {/* Form */}
        {showForm && (
          <div className="bg-white rounded-2xl shadow-card border border-line p-6 mb-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-serif text-xl font-semibold text-ink">
                {editing ? 'Edit Service' : 'Create New Service'}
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
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="md:col-span-3">
                  <label htmlFor="parishservices-name" className="block text-sm font-semibold text-ink mb-2">
                    Name <span className="text-red-500">*</span>
                  </label>
                  <input
                  id="parishservices-name"
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-2.5 border border-line rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-600 transition-colors"
                    placeholder="e.g. Youth Formation"
                  />
                </div>
                <div>
                  <label htmlFor="parishservices-order" className="block text-sm font-semibold text-ink mb-2">Order</label>
                  <input
                  id="parishservices-order"
                    type="number"
                    value={formData.order}
                    onChange={(e) => setFormData({ ...formData, order: Number(e.target.value) })}
                    className="w-full px-4 py-2.5 border border-line rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-600 transition-colors"
                    placeholder="0"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="parishservices-description" className="block text-sm font-semibold text-ink mb-2">Description</label>
                <textarea
                  id="parishservices-description"
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-2.5 border border-line rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-600 transition-colors resize-none"
                  placeholder="A short one-line summary shown under the title"
                />
              </div>

              <div>
                <label htmlFor="parishservices-details" className="block text-sm font-semibold text-ink mb-2">Details</label>
                <textarea
                  id="parishservices-details"
                  rows={6}
                  value={formData.details}
                  onChange={(e) => setFormData({ ...formData, details: e.target.value })}
                  className="w-full px-4 py-2.5 border border-line rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-600 transition-colors resize-none"
                  placeholder="One point per line — each line is shown as a separate bullet on the public page."
                />
                <p className="text-xs text-ink-soft mt-1">
                  Put each point (who it's for, when it meets, how to join) on its own line.
                </p>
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
                  {editing ? 'Update Service' : 'Create Service'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Content */}
        {loading ? (
          <div className="bg-white rounded-2xl shadow-card border border-line p-12 text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
            <p className="mt-4 text-ink-soft font-medium">Loading services...</p>
          </div>
        ) : services.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-card border border-line p-12 text-center">
            <div className="mx-auto h-12 w-12 flex items-center justify-center text-4xl text-gold" aria-hidden="true">✝</div>
            <h3 className="mt-4 text-lg font-medium text-ink">No services found</h3>
            <p className="mt-2 text-sm text-ink-soft">
              Add services here, or run <code className="px-1 bg-ivory-2 rounded">npm run seed-parish-services</code> to load a starter set.
            </p>
            <button
              onClick={() => {
                setShowForm(true);
                setEditing(null);
                setFormData(emptyForm);
              }}
              className="mt-6 inline-flex items-center px-5 py-2.5 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 shadow-sm transition-all duration-200"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              New Service
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-card border border-line overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-line">
                <thead className="bg-ivory-2/60">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-ink uppercase tracking-wider">
                      Order
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-ink uppercase tracking-wider">
                      Name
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
                  {services.map((service) => (
                    <tr key={service._id} className="hover:bg-ivory-2/60 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-ink-soft">{service.order ?? 0}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-semibold text-ink">{service.name}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-ink-soft max-w-md truncate">
                          {service.description || '-'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${
                            service.isActive
                              ? 'bg-primary-100 text-primary-800'
                              : 'bg-ivory-2 text-ink-soft ring-1 ring-inset ring-line'
                          }`}
                        >
                          {service.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex justify-end space-x-3">
                          <button
                            onClick={() => handleEdit(service)}
                            className="text-primary-600 hover:text-primary-900 transition-colors font-medium"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(service._id)}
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
