import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { adminAPI } from '../../api/endpoints';
import Modal from '../../components/common/Modal';
import Pagination from '../../components/common/Pagination';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const DEPARTMENTS = ['Computer Science', 'Information Technology', 'Electronics', 'Mechanical', 'Civil', 'Electrical'];
const DESIGNATIONS = ['Assistant Professor', 'Associate Professor', 'Professor', 'Lecturer', 'HOD'];
const emptyForm = { name: '', email: '', password: '', employeeId: '', department: '', designation: 'Assistant Professor', qualification: '', experience: 0, phone: '' };

export default function AdminFaculty() {
  const [faculty, setFaculty] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  const fetchFaculty = async (page = 1) => {
    setLoading(true);
    try {
      const res = await adminAPI.getFaculty({ search, page, limit: 12 });
      setFaculty(res.data.data);
      setPagination(res.data.pagination);
    } catch { toast.error('Failed to load faculty'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchFaculty(); }, []);

  const openCreate = () => { setEditingId(null); setForm(emptyForm); setShowModal(true); };

  const openEdit = (f) => {
    setEditingId(f._id);
    setForm({ name: f.user?.name, email: f.user?.email, password: '', employeeId: f.employeeId, department: f.department, designation: f.designation, qualification: f.qualification || '', experience: f.experience || 0, phone: f.user?.phone || '' });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      if (editingId) await adminAPI.updateFaculty(editingId, form);
      else await adminAPI.createFaculty(form);
      toast.success(editingId ? 'Faculty updated' : 'Faculty created');
      setShowModal(false); fetchFaculty();
    } catch (err) { toast.error(err.response?.data?.message || 'Save failed'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete faculty member ${name}?`)) return;
    try { await adminAPI.deleteFaculty(id); toast.success('Faculty deleted'); fetchFaculty(); }
    catch { toast.error('Failed to delete'); }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="card flex gap-3 items-end flex-wrap">
        <div className="flex-1 min-w-48">
          <label className="label">Search Faculty</label>
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && fetchFaculty()} placeholder="Name or email..." className="input" />
        </div>
        <button onClick={() => fetchFaculty()} className="btn-primary">Search</button>
        <button onClick={openCreate} className="btn-secondary ml-auto">+ Add Faculty</button>
      </div>

      <div className="card">
        <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Faculty Members</h3>
        {loading ? <div className="flex justify-center py-12"><LoadingSpinner /></div> : faculty.length === 0 ? (
          <div className="text-center py-12 text-gray-400"><div className="text-5xl mb-3">👨‍🏫</div><p>No faculty found</p></div>
        ) : (
          <>
            <div className="table-wrapper">
              <table className="table">
                <thead><tr><th>Faculty</th><th>Employee ID</th><th>Department</th><th>Designation</th><th>Subjects</th><th>Actions</th></tr></thead>
                <tbody>
                  {faculty.map((f) => (
                    <tr key={f._id}>
                      <td><div><p className="font-medium">{f.user?.name}</p><p className="text-xs text-gray-400">{f.user?.email}</p></div></td>
                      <td className="font-mono text-sm">{f.employeeId}</td>
                      <td>{f.department}</td>
                      <td className="text-sm">{f.designation}</td>
                      <td>{f.subjects?.length || 0}</td>
                      <td>
                        <div className="flex gap-2">
                          <button onClick={() => openEdit(f)} className="text-xs text-primary-600 hover:underline">Edit</button>
                          <button onClick={() => handleDelete(f._id, f.user?.name)} className="text-xs text-red-600 hover:underline">Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={fetchFaculty} />
          </>
        )}
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingId ? 'Edit Faculty' : 'Add Faculty'} size="lg">
        <form onSubmit={handleSave} className="grid grid-cols-2 gap-4">
          <div><label className="label">Full Name *</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" required /></div>
          <div><label className="label">Email *</label><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input" required disabled={!!editingId} /></div>
          {!editingId && <div><label className="label">Password *</label><input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input" required /></div>}
          <div><label className="label">Employee ID *</label><input value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })} className="input" required disabled={!!editingId} /></div>
          <div><label className="label">Department *</label>
            <select value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="input" required>
              <option value="">Select...</option>{DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
            </select>
          </div>
          <div><label className="label">Designation</label>
            <select value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} className="input">
              {DESIGNATIONS.map((d) => <option key={d}>{d}</option>)}
            </select>
          </div>
          <div><label className="label">Qualification</label><input value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} placeholder="Ph.D / M.Tech" className="input" /></div>
          <div><label className="label">Experience (years)</label><input type="number" value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} min="0" className="input" /></div>
          <div className="col-span-2 flex gap-3 pt-2">
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : editingId ? 'Update' : 'Create Faculty'}</button>
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
