import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { adminAPI } from '../../api/endpoints';
import Modal from '../../components/common/Modal';
import Pagination from '../../components/common/Pagination';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { getAttendanceColor } from '../../utils/helpers';

const DEPARTMENTS = ['Computer Science', 'Information Technology', 'Electronics', 'Mechanical', 'Civil', 'Electrical'];

const emptyForm = { name: '', email: '', password: '', rollNumber: '', department: '', year: 1, semester: 1, section: 'A', phone: '', parentEmail: '' };

export default function AdminStudents() {
  const [students, setStudents] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [filters, setFilters] = useState({ page: 1, search: '', department: '', lowAttendance: '' });

  const fetchStudents = async (f = filters) => {
    setLoading(true);
    try {
      const res = await adminAPI.getStudents({ ...f, limit: 15 });
      setStudents(res.data.data);
      setPagination(res.data.pagination);
    } catch {
      toast.error('Failed to load students');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
    adminAPI.getClasses().then((r) => setClasses(r.data.data)).catch(() => {});
  }, []);

  const openCreate = () => { setEditingId(null); setForm(emptyForm); setShowModal(true); };

  const openEdit = (s) => {
    setEditingId(s._id);
    setForm({
      name: s.user?.name || '',
      email: s.user?.email || '',
      password: '',
      rollNumber: s.rollNumber,
      department: s.department,
      year: s.year || 1,
      semester: s.semester || 1,
      section: s.section || 'A',
      phone: s.user?.phone || '',
      parentEmail: s.parentEmail || '',
      class: s.class?._id || '',
    });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await adminAPI.updateStudent(editingId, form);
        toast.success('Student updated');
      } else {
        await adminAPI.createStudent(form);
        toast.success('Student created — welcome email sent');
      }
      setShowModal(false);
      fetchStudents();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete student ${name}? This cannot be undone.`)) return;
    try {
      await adminAPI.deleteStudent(id);
      toast.success('Student deleted');
      fetchStudents();
    } catch {
      toast.error('Failed to delete student');
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Filters bar */}
      <div className="card flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-48">
          <label className="label">Search</label>
          <input
            type="text"
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
            onKeyDown={(e) => e.key === 'Enter' && fetchStudents({ ...filters, page: 1 })}
            placeholder="Name, email, roll number..."
            className="input"
          />
        </div>
        <div>
          <label className="label">Department</label>
          <select value={filters.department} onChange={(e) => setFilters({ ...filters, department: e.target.value, page: 1 })} className="input w-48">
            <option value="">All Departments</option>
            {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Attendance</label>
          <select value={filters.lowAttendance} onChange={(e) => setFilters({ ...filters, lowAttendance: e.target.value, page: 1 })} className="input w-40">
            <option value="">All</option>
            <option value="true">Low (&lt;75%)</option>
          </select>
        </div>
        <button onClick={() => fetchStudents({ ...filters, page: 1 })} className="btn-primary">Search</button>
        <button onClick={openCreate} className="btn-secondary ml-auto">+ Add Student</button>
      </div>

      {/* Table */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-900 dark:text-white">Students</h3>
          {pagination && <span className="text-sm text-gray-400">{pagination.total} total</span>}
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><LoadingSpinner /></div>
        ) : students.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <div className="text-5xl mb-3">🎓</div>
            <p>No students found</p>
          </div>
        ) : (
          <>
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Roll No</th>
                    <th>Department</th>
                    <th>Class</th>
                    <th>Attendance</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((s) => (
                    <tr key={s._id}>
                      <td>
                        <div>
                          <p className="font-medium">{s.user?.name}</p>
                          <p className="text-xs text-gray-400">{s.user?.email}</p>
                        </div>
                      </td>
                      <td className="font-mono text-sm">{s.rollNumber}</td>
                      <td>{s.department}</td>
                      <td>{s.class?.name || '—'}</td>
                      <td>
                        <span className={`font-bold ${getAttendanceColor(s.overallAttendancePercentage)}`}>
                          {s.overallAttendancePercentage || 0}%
                        </span>
                      </td>
                      <td>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${s.user?.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {s.user?.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>
                        <div className="flex gap-2">
                          <button onClick={() => openEdit(s)} className="text-xs text-primary-600 hover:underline">Edit</button>
                          <button onClick={() => handleDelete(s._id, s.user?.name)} className="text-xs text-red-600 hover:underline">Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={(p) => { const f = { ...filters, page: p }; setFilters(f); fetchStudents(f); }} />
          </>
        )}
      </div>

      {/* Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingId ? 'Edit Student' : 'Add Student'} size="lg">
        <form onSubmit={handleSave} className="grid grid-cols-2 gap-4">
          <div className="col-span-2 sm:col-span-1">
            <label className="label">Full Name *</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" required />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <label className="label">Email *</label>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input" required disabled={!!editingId} />
          </div>
          {!editingId && (
            <div className="col-span-2 sm:col-span-1">
              <label className="label">Password *</label>
              <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Min 6 chars" className="input" required />
            </div>
          )}
          <div className="col-span-2 sm:col-span-1">
            <label className="label">Roll Number *</label>
            <input value={form.rollNumber} onChange={(e) => setForm({ ...form, rollNumber: e.target.value })} className="input" required />
          </div>
          <div>
            <label className="label">Department *</label>
            <select value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="input" required>
              <option value="">Select...</option>
              {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Class</label>
            <select value={form.class || ''} onChange={(e) => setForm({ ...form, class: e.target.value })} className="input">
              <option value="">— None —</option>
              {classes.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Year</label>
            <select value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} className="input">
              {[1,2,3,4].map((y) => <option key={y}>{y}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Semester</label>
            <select value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })} className="input">
              {[1,2,3,4,5,6,7,8].map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Phone</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input" />
          </div>
          <div>
            <label className="label">Parent Email</label>
            <input type="email" value={form.parentEmail} onChange={(e) => setForm({ ...form, parentEmail: e.target.value })} className="input" />
          </div>
          <div className="col-span-2 flex gap-3 pt-2">
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editingId ? 'Update Student' : 'Create Student'}
            </button>
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
