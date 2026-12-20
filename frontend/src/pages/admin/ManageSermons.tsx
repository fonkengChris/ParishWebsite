import { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { sermonsAPI } from '../../services/api';
import { getStoredUser } from '../../utils/auth';
import ImageUploadField from '../../components/admin/ImageUploadField';
import type { Sermon } from '../../types';
import AdminHeader from '../../components/admin/AdminHeader';

export default function ManageSermons() {
  const navigate = useNavigate();
  const [user, setUser] = useState(getStoredUser());
  const [sermons, setSermons] = useState<Sermon[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Sermon | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    preacher: '',
    date: new Date().toISOString().split('T')[0],
    reading: '',
    audioUrl: '',
    videoUrl: '',
    image: '',
    type: 'sermon' as 'sermon' | 'catechisis',
    isActive: true,
  });
  const hasFetchedRef = useRef(false);

  const fetchSermons = useCallback(async () => {
    try {
      setLoading(true);
      const data = await sermonsAPI.getAllAdmin();
      setSermons(data);
    } catch (error) {
      console.error('Error fetching sermons:', error);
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
      fetchSermons();
    }
  }, [navigate, fetchSermons]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await sermonsAPI.update(editing._id, formData);
      } else {
        await sermonsAPI.create(formData);
      }
      setShowForm(false);
      setEditing(null);
      setFormData({
        title: '',
        content: '',
        preacher: '',
        date: new Date().toISOString().split('T')[0],
        reading: '',
        audioUrl: '',
        videoUrl: '',
        image: '',
        type: 'sermon' as 'sermon' | 'catechisis',
        isActive: true,
      });
      fetchSermons();
    } catch (error) {
      console.error('Error saving sermon:', error);
      alert('Failed to save sermon');
    }
  };

  const handleEdit = (sermon: Sermon) => {
    setEditing(sermon);
    setFormData({
      title: sermon.title,
      content: sermon.content,
      preacher: sermon.preacher || '',
      date: sermon.date ? new Date(sermon.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      reading: sermon.reading || '',
      audioUrl: sermon.audioUrl || '',
      videoUrl: sermon.videoUrl || '',
      image: sermon.image || '',
      type: sermon.type || 'sermon',
      isActive: sermon.isActive ?? true,
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this sermon?')) return;
    try {
      await sermonsAPI.delete(id);
      fetchSermons();
    } catch (error) {
      console.error('Error deleting sermon:', error);
      alert('Failed to delete sermon');
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-ivory text-ink">
      {/* Header */}
      <AdminHeader title="Sermons" description="Manage sermon and catechisis content" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Action Bar */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="font-serif text-xl font-semibold text-ink">
              {showForm ? (editing ? 'Edit Sermon' : 'Create New Sermon') : 'All Sermons'}
            </h2>
            <p className="text-sm text-ink-soft mt-1">
              {sermons.length} {sermons.length === 1 ? 'sermon' : 'sermons'} total
            </p>
          </div>
          {!showForm && (
            <button
              onClick={() => {
                setShowForm(true);
                setEditing(null);
                setFormData({
                  title: '',
                  content: '',
                  preacher: '',
                  date: new Date().toISOString().split('T')[0],
                  reading: '',
                  audioUrl: '',
                  videoUrl: '',
                  image: '',
                  type: 'sermon' as 'sermon' | 'catechisis',
                  isActive: true,
                });
              }}
              className="inline-flex items-center px-5 py-2.5 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 shadow-sm transition-all duration-200"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              New Sermon
            </button>
          )}
        </div>

        {/* Form */}
        {showForm && (
          <div className="bg-white rounded-2xl shadow-card border border-line p-6 mb-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-serif text-xl font-semibold text-ink">
                {editing ? 'Edit Sermon' : 'Create New Sermon'}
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
                <label htmlFor="sermons-type" className="block text-sm font-semibold text-ink mb-2">
                  Type <span className="text-red-500">*</span>
                </label>
                <select
                  id="sermons-type"
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value as 'sermon' | 'catechisis' })}
                  className="w-full px-4 py-2.5 border border-line rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-600 transition-colors"
                  required
                >
                  <option value="sermon">Sermon</option>
                  <option value="catechisis">Catechisis</option>
                </select>
              </div>
              <div>
                <label htmlFor="sermons-title" className="block text-sm font-semibold text-ink mb-2">
                  Title <span className="text-red-500">*</span>
                </label>
                <input
                  id="sermons-title"
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-4 py-2.5 border border-line rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-600 transition-colors"
                  placeholder="Sermon title"
                />
              </div>
              <div>
                <label htmlFor="sermons-content" className="block text-sm font-semibold text-ink mb-2">
                  Content <span className="text-red-500">*</span>
                </label>
                <textarea
                  id="sermons-content"
                  required
                  rows={10}
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  className="w-full px-4 py-2.5 border border-line rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-600 transition-colors resize-none"
                  placeholder="Sermon content"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="sermons-preacher" className="block text-sm font-semibold text-ink mb-2">Preacher</label>
                  <input
                  id="sermons-preacher"
                    type="text"
                    value={formData.preacher}
                    onChange={(e) => setFormData({ ...formData, preacher: e.target.value })}
                    className="w-full px-4 py-2.5 border border-line rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-600 transition-colors"
                    placeholder="Preacher name"
                  />
                </div>
                <div>
                  <label htmlFor="sermons-date" className="block text-sm font-semibold text-ink mb-2">
                    Date <span className="text-red-500">*</span>
                  </label>
                  <input
                  id="sermons-date"
                    type="date"
                    required
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full px-4 py-2.5 border border-line rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-600 transition-colors"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="sermons-reading-passage" className="block text-sm font-semibold text-ink mb-2">Reading/Passage</label>
                <input
                  id="sermons-reading-passage"
                  type="text"
                  value={formData.reading}
                  onChange={(e) => setFormData({ ...formData, reading: e.target.value })}
                  placeholder="e.g., John 3:16-21"
                  className="w-full px-4 py-2.5 border border-line rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-600 transition-colors"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="sermons-audio-url" className="block text-sm font-semibold text-ink mb-2">Audio URL</label>
                  <input
                  id="sermons-audio-url"
                    type="url"
                    value={formData.audioUrl}
                    onChange={(e) => setFormData({ ...formData, audioUrl: e.target.value })}
                    className="w-full px-4 py-2.5 border border-line rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-600 transition-colors"
                    placeholder="https://example.com/audio.mp3"
                  />
                </div>
                <div>
                  <label htmlFor="sermons-video-url" className="block text-sm font-semibold text-ink mb-2">Video URL</label>
                  <input
                  id="sermons-video-url"
                    type="url"
                    value={formData.videoUrl}
                    onChange={(e) => setFormData({ ...formData, videoUrl: e.target.value })}
                    className="w-full px-4 py-2.5 border border-line rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-600 transition-colors"
                    placeholder="https://example.com/video.mp4"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-ink mb-2">Image</label>
                <ImageUploadField
                  value={formData.image}
                  onChange={(url) => setFormData({ ...formData, image: url })}
                />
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
                  {editing ? 'Update Sermon' : 'Create Sermon'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Content */}
        {loading ? (
          <div className="bg-white rounded-2xl shadow-card border border-line p-12 text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
            <p className="mt-4 text-ink-soft font-medium">Loading sermons...</p>
          </div>
        ) : sermons.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-card border border-line p-12 text-center">
            <svg className="mx-auto h-12 w-12 text-ink-soft" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <h3 className="mt-4 text-lg font-medium text-ink">No sermons found</h3>
            <p className="mt-2 text-sm text-ink-soft">Get started by creating a new sermon.</p>
            <button
              onClick={() => {
                setShowForm(true);
                setEditing(null);
                setFormData({
                  title: '',
                  content: '',
                  preacher: '',
                  date: new Date().toISOString().split('T')[0],
                  reading: '',
                  audioUrl: '',
                  videoUrl: '',
                  image: '',
                  type: 'sermon' as 'sermon' | 'catechisis',
                  isActive: true,
                });
              }}
              className="mt-6 inline-flex items-center px-5 py-2.5 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 shadow-sm transition-all duration-200"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              New Sermon
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-card border border-line overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-line">
                <thead className="bg-ivory-2/60">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-ink uppercase tracking-wider">
                      Type
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-ink uppercase tracking-wider">
                      Title
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-ink uppercase tracking-wider">
                      Preacher
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-ink uppercase tracking-wider">
                      Date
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
                  {sermons.map((sermon) => (
                    <tr key={sermon._id} className="hover:bg-ivory-2/60 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${
                          sermon.type === 'catechisis'
                            ? 'bg-ivory-2 text-ink ring-1 ring-inset ring-line'
                            : 'bg-primary-100 text-primary-900'
                        }`}>
                          {sermon.type === 'catechisis' ? 'Catechisis' : 'Sermon'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-semibold text-ink">{sermon.title}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-ink-soft">{sermon.preacher || '-'}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-ink-soft">
                          {new Date(sermon.date).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${
                            sermon.isActive
                              ? 'bg-green-100 text-primary-800'
                              : 'bg-ivory-2 text-ink-soft ring-1 ring-inset ring-line'
                          }`}
                        >
                          {sermon.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex justify-end space-x-3">
                          <button
                            onClick={() => handleEdit(sermon)}
                            className="text-primary-600 hover:text-primary-900 transition-colors font-medium"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(sermon._id)}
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

