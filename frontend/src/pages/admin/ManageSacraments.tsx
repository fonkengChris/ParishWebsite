import { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { sacramentsAPI } from '../../services/api';
import { getStoredUser } from '../../utils/auth';
import type { Sacrament } from '../../types';
import AdminHeader from '../../components/admin/AdminHeader';

const emptyForm = {
  name: '',
  description: '',
  availability: '',
  procedure: '',
  order: 0,
  isActive: true,
};

export default function ManageSacraments() {
  const navigate = useNavigate();
  const [user, setUser] = useState(getStoredUser());
  const [sacraments, setSacraments] = useState<Sacrament[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Sacrament | null>(null);
  const [formData, setFormData] = useState(emptyForm);
  const hasFetchedRef = useRef(false);

  const fetchSacraments = useCallback(async () => {
    try {
      setLoading(true);
      const data = await sacramentsAPI.getAllAdmin();
      setSacraments(data);
    } catch (error) {
      console.error('Error fetching sacraments:', error);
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
      fetchSacraments();
    }
  }, [navigate, fetchSacraments]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const submitData = {
        ...formData,
        description: formData.description || undefined,
        availability: formData.availability || undefined,
        procedure: formData.procedure || undefined,
        order: Number(formData.order) || 0,
      };
      if (editing) {
        await sacramentsAPI.update(editing._id, submitData);
      } else {
        await sacramentsAPI.create(submitData);
      }
      setShowForm(false);
      setEditing(null);
      setFormData(emptyForm);
      fetchSacraments();
    } catch (error) {
      console.error('Error saving sacrament:', error);
      alert('Failed to save sacrament');
    }
  };

  const handleEdit = (sacrament: Sacrament) => {
    setEditing(sacrament);
    setFormData({
      name: sacrament.name,
      description: sacrament.description || '',
      availability: sacrament.availability || '',
      procedure: sacrament.procedure || '',
      order: sacrament.order ?? 0,
      isActive: sacrament.isActive ?? true,
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this sacrament?')) return;
    try {
      await sacramentsAPI.delete(id);
      fetchSacraments();
    } catch (error) {
      console.error('Error deleting sacrament:', error);
      alert('Failed to delete sacrament');
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-ivory text-ink">
      {/* Header */}
      <AdminHeader title="Sacraments" description="Set how each sacrament is offered at your parish" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Action Bar */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="font-serif text-xl font-semibold text-ink">
              {showForm ? (editing ? 'Edit Sacrament' : 'Create New Sacrament') : 'All Sacraments'}
            </h2>
            <p className="text-sm text-ink-soft mt-1">
              {sacraments.length} {sacraments.length === 1 ? 'sacrament' : 'sacraments'} total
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
              New Sacrament
            </button>
          )}
        </div>

        {/* Form */}
        {showForm && (
          <div className="bg-white rounded-2xl shadow-card border border-line p-6 mb-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-serif text-xl font-semibold text-ink">
                {editing ? 'Edit Sacrament' : 'Create New Sacrament'}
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
                  <label htmlFor="sacraments-name" className="block text-sm font-semibold text-ink mb-2">
                    Name <span className="text-red-500">*</span>
                  </label>
                  <input
                  id="sacraments-name"
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-2.5 border border-line rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-600 transition-colors"
                    placeholder="e.g. Baptism"
                  />
                </div>
                <div>
                  <label htmlFor="sacraments-order" className="block text-sm font-semibold text-ink mb-2">Order</label>
                  <input
                  id="sacraments-order"
                    type="number"
                    value={formData.order}
                    onChange={(e) => setFormData({ ...formData, order: Number(e.target.value) })}
                    className="w-full px-4 py-2.5 border border-line rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-600 transition-colors"
                    placeholder="0"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="sacraments-description" className="block text-sm font-semibold text-ink mb-2">Description</label>
                <textarea
                  id="sacraments-description"
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-2.5 border border-line rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-600 transition-colors resize-none"
                  placeholder="A short description of the sacrament"
                />
              </div>

              <div>
                <label htmlFor="sacraments-availability" className="block text-sm font-semibold text-ink mb-2">Availability</label>
                <textarea
                  id="sacraments-availability"
                  rows={3}
                  value={formData.availability}
                  onChange={(e) => setFormData({ ...formData, availability: e.target.value })}
                  className="w-full px-4 py-2.5 border border-line rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-600 transition-colors resize-none"
                  placeholder="When and how this sacrament is offered at your parish"
                />
              </div>

              <div>
                <label htmlFor="sacraments-procedure-how-to-prepare" className="block text-sm font-semibold text-ink mb-2">Procedure / How to prepare</label>
                <textarea
                  id="sacraments-procedure-how-to-prepare"
                  rows={6}
                  value={formData.procedure}
                  onChange={(e) => setFormData({ ...formData, procedure: e.target.value })}
                  className="w-full px-4 py-2.5 border border-line rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-600 transition-colors resize-none"
                  placeholder="One step per line — each line is shown as a separate bullet on the public page."
                />
                <p className="text-xs text-ink-soft mt-1">
                  Put each requirement or step on its own line.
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
                  {editing ? 'Update Sacrament' : 'Create Sacrament'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Content */}
        {loading ? (
          <div className="bg-white rounded-2xl shadow-card border border-line p-12 text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
            <p className="mt-4 text-ink-soft font-medium">Loading sacraments...</p>
          </div>
        ) : sacraments.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-card border border-line p-12 text-center">
            <div className="mx-auto h-12 w-12 flex items-center justify-center text-4xl text-gold" aria-hidden="true">✝</div>
            <h3 className="mt-4 text-lg font-medium text-ink">No sacraments found</h3>
            <p className="mt-2 text-sm text-ink-soft">
              Add sacraments here, or run <code className="px-1 bg-ivory-2 rounded">npm run seed-sacraments</code> to load a starter set.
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
              New Sacrament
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
                      Availability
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
                  {sacraments.map((sacrament) => (
                    <tr key={sacrament._id} className="hover:bg-ivory-2/60 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-ink-soft">{sacrament.order ?? 0}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-semibold text-ink">{sacrament.name}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-ink-soft max-w-md truncate">
                          {sacrament.availability || '-'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${
                            sacrament.isActive
                              ? 'bg-primary-100 text-primary-800'
                              : 'bg-ivory-2 text-ink-soft ring-1 ring-inset ring-line'
                          }`}
                        >
                          {sacrament.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex justify-end space-x-3">
                          <button
                            onClick={() => handleEdit(sacrament)}
                            className="text-primary-600 hover:text-primary-900 transition-colors font-medium"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(sacrament._id)}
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
