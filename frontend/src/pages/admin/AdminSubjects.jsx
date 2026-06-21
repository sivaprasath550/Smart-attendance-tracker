import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { adminAPI } from '../../api/endpoints';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const DEPARTMENTS = ['Computer Science', 'Information Technology', 'Electronics', 'Mechanical', 'Civil', 'Electrical'];
const emptyForm = { name: '', code: '', department: '', semester: 1, credits: 3, faculty: '' };

export default function AdminSubjects() {
  const [subjects, setSubjects] = useState([]);
  const [facultyList, setFacultyList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [subRes, facRes] = await Promise.all([adminAPI.getSubjects(), adminAPI.getFaculty()]);
      setSubjects(subRes.data.data);
      setFacultyList(facRes.data.data);
    } catch { toast.error('Failed to load data'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); }, []);

  const openCreate = () => { setEditingId(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (s) => { setEditingId(s._id); setForm({ name: s.name, code: s.code, department: s.department, semester: s.semester, credits: s.credits, faculty: s.faculty?._id || '' }); setShowModal(true); };

  const handleSave = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      if (editingId) await adminAPI.updateSubject(editingId, form);
      else await adminAPI.createSubject(form);
      toast.success(editingId ? 'Subject updated' : 'Subject created');
      setShowModal(false); fetchAll();
    } catch (err) { toast.error(err.response?.data?.message || 'Save failed'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete subject "${name}"?`)) return;
    try { await adminAPI.deleteSubject(id); toast.success('Subject deleted'); fetchAll(); }
    catch { toast.error('Failed to delete'); }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex justify-end"><button onClick={openCreate} className="btn-primary">+ Add Subject</button></div>
      <div className="card">
        <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Subjects</h3>
        {loading ? <div className="flex justify-center py-12"><LoadingSpinner /></div> : (
          <div className="table-wrapper">
            <table className="table">
              <thead><tr><th>Name</th><th>Code</th><th>Department</th><th>Semester</th><th>Credits</th><th>Faculty</th><th>Actions</th></tr></thead>
              <tbody>
                {subjects.map((s) => (
                  <tr key={s._id}>
                    <td className="font-medium">{s.name}</td>
                    <td className="font-mono text-sm">{s.code}</td>
                    <td>{s.department}</td>
                    <td className="text-center">{s.semester}</td>
                    <td className="text-center">{s.credits}</td>
                    <td>{s.faculty?.user?.name || '—'}</td>
                    <td>
                      <div className="flex gap-2">
                        <button onClick={() => openEdit(s)} className="text-xs text-primary-600 hover:underline">Edit</button>
                        <button onClick={() => handleDelete(s._id, s.name)} className="text-xs text-red-600 hover:underline">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingId ? 'Edit Subject' : 'Add Subject'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div><label className="label">Subject Name *</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" required /></div>
          <div><label className="label">Subject Code *</label><input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="CS201" className="input" required disabled={!!editingId} /></div>
          <div><label className="label">Department *</label>
            <select value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="input" required>
              <option value="">Select...</option>{DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Semester</label><select value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })} className="input">{[1,2,3,4,5,6,7,8].map((s) => <option key={s}>{s}</option>)}</select></div>
            <div><label className="label">Credits</label><select value={form.credits} onChange={(e) => setForm({ ...form, credits: e.target.value })} className="input">{[1,2,3,4,5].map((c) => <option key={c}>{c}</option>)}</select></div>
          </div>
          <div><label className="label">Assign Faculty</label>
            <select value={form.faculty} onChange={(e) => setForm({ ...form, faculty: e.target.value })} className="input">
              <option value="">— Unassigned —</option>
              {facultyList.map((f) => <option key={f._id} value={f._id}>{f.user?.name} ({f.employeeId})</option>)}
            </select>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : editingId ? 'Update' : 'Create'}</button>
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
