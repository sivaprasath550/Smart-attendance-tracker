import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { facultyAPI } from '../../api/endpoints';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function FacultySession() {
  const [subjects, setSubjects] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    subject: '',
    class: '',
    date: new Date().toISOString().split('T')[0],
    attendanceMethod: 'face',
    notes: '',
  });
  const navigate = useNavigate();

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const [subRes, clsRes] = await Promise.all([
          facultyAPI.getSubjects(),
          facultyAPI.getClasses(),
        ]);
        setSubjects(subRes.data.data || []);
        setClasses(clsRes.data.data || []);
      } catch {
        toast.error('Failed to load subjects/classes');
      } finally {
        setLoadingData(false);
      }
    };
    fetchOptions();
  }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.subject || !form.class || !form.date) {
      toast.error('Please fill in all required fields');
      return;
    }
    setCreating(true);
    try {
      const res = await facultyAPI.createSession(form);
      const session = res.data.data;
      toast.success('Session created successfully!');

      navigate(`/faculty/session/${session._id}/attendance`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create session');
    } finally {
      setCreating(false);
    }
  };

  if (loadingData) return <div className="flex justify-center mt-16"><LoadingSpinner size="lg" /></div>;

  return (
    <div className="max-w-2xl animate-fade-in">
      <div className="card">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-1">Create Attendance Session</h2>
        <p className="text-gray-500 text-sm mb-6">Set up an attendance session for your class</p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Subject *</label>
              <select name="subject" value={form.subject} onChange={handleChange} className="input" required>
                <option value="">Select Subject</option>
                {subjects.map((s) => (
                  <option key={s._id} value={s._id}>{s.name} ({s.code})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Class *</label>
              <select name="class" value={form.class} onChange={handleChange} className="input" required>
                <option value="">Select Class</option>
                {classes.map((c) => (
                  <option key={c._id} value={c._id}>{c.name} — {c.department}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Date *</label>
              <input
                type="date"
                name="date"
                value={form.date}
                onChange={handleChange}
                className="input"
                required
              />
            </div>
            <div>
              <label className="label">Attendance Method</label>
              <select name="attendanceMethod" value={form.attendanceMethod} onChange={handleChange} className="input">
                <option value="face">Face Recognition</option>
                <option value="qr">QR Code</option>
                <option value="manual">Manual</option>
              </select>
            </div>
          </div>

          <div>
            <label className="label">Notes (optional)</label>
            <textarea
              name="notes"
              value={form.notes}
              onChange={handleChange}
              rows={3}
              placeholder="Any notes about this session..."
              className="input resize-none"
            />
          </div>

          {/* Method info cards */}
          <div className={`p-4 rounded-xl border text-sm ${
            form.attendanceMethod === 'face'
              ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300'
              : form.attendanceMethod === 'qr'
              ? 'bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300'
              : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
          }`}>
            {form.attendanceMethod === 'face' && '🎯 Face recognition — webcam will scan students in real-time. Requires Python face service to be running.'}
            {form.attendanceMethod === 'qr' && '📱 QR code — a 30-second rotating QR will be displayed. Students scan it with their phones.'}
            {form.attendanceMethod === 'manual' && '📝 Manual — you will mark attendance for each student individually.'}
          </div>

          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={creating} className="btn-primary">
              {creating ? 'Creating...' : 'Create Session'}
            </button>
            <button type="button" onClick={() => navigate(-1)} className="btn-secondary">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
