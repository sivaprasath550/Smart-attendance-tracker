import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { adminAPI } from '../../api/endpoints';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const DEPARTMENTS = ['Computer Science', 'Information Technology', 'Electronics', 'Mechanical', 'Civil', 'Electrical'];
const emptyForm = { name: '', department: '', year: 1, semester: 1, section: 'A', academicYear: '2024-25', classTeacher: '' };

export default function AdminClasses() {
  const [classes, setClasses] = useState([]);
  const [facultyList, setFacultyList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [clsRes, facRes] = await Promise.all([adminAPI.getClasses(), adminAPI.getFaculty()]);
      setClasses(clsRes.data.data);
      setFacultyList(facRes.data.data);
    } catch { toast.error('Failed to load data'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); }, []);

  const openCreate = () => { setEditingId(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (c) => {
    setEditingId(c._id);
    setForm({ name: c.name, department: c.department, year: c.year, semester: c.semester, section: c.section, academicYear: c.academicYear, classTeacher: c.classTeacher?._id || '' });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      if (editingId) await adminAPI.updateClass(editingId, form);
      else await adminAPI.createClass(form);
      toast.success(editingId ? 'Class updated' : 'Class created');
      setShowModal(false); fetchAll();
    } catch (err) { toast.error(err.response?.data?.message || 'Save failed'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete class "${name}"?`)) return;
    try { await adminAPI.deleteClass(id); toast.success('Class deleted'); fetchAll(); }
    catch { toast.error('Failed to delete'); }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex justify-end"><button onClick={openCreate} className="btn-primary">+ Add Class</button></div>
      <div className="card">
        <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Classes</h3>
        {loading ? <div className="flex justify-center py-12"><LoadingSpinner /></div> : (
          <div className="table-wrapper">
            <table className="table">
              <thead><tr><th>Class Name</th><th>Department</th><th>Year / Sem</th><th>Section</th><th>Students</th><th>Class Teacher</th><th>Actions</th></tr></thead>
              <tbody>
                {classes.map((c) => (
                  <tr key={c._id}>
                    <td className="font-medium">{c.name}</td>
                    <td>{c.department}</td>
                    <td>Y{c.year} / S{c.semester}</td>
                    <td>{c.section}</td>
                    <td>{c.students?.length || 0}</td>
                    <td>{c.classTeacher?.user?.name || '—'}</td>
                    <td>
                      <div className="flex gap-2">
                        <button onClick={() => openEdit(c)} className="text-xs text-primary-600 hover:underline">Edit</button>
                        <button onClick={() => handleDelete(c._id, c.name)} className="text-xs text-red-600 hover:underline">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingId ? 'Edit Class' : 'Add Class'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div><label className="label">Class Name *</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="CS-3A" className="input" required /></div>
          <div><label className="label">Department *</label>
            <select value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="input" required>
              <option value="">Select...</option>{DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div><label className="label">Year</label><select value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} className="input">{[1,2,3,4].map((y) => <option key={y}>{y}</option>)}</select></div>
            <div><label className="label">Semester</label><select value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })} className="input">{[1,2,3,4,5,6,7,8].map((s) => <option key={s}>{s}</option>)}</select></div>
            <div><label className="label">Section</label><input value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value.toUpperCase() })} maxLength={2} className="input" /></div>
          </div>
          <div><label className="label">Academic Year</label><input value={form.academicYear} onChange={(e) => setForm({ ...form, academicYear: e.target.value })} placeholder="2024-25" className="input" /></div>
          <div><label className="label">Class Teacher</label>
            <select value={form.classTeacher} onChange={(e) => setForm({ ...form, classTeacher: e.target.value })} className="input">
              <option value="">— Unassigned —</option>
              {facultyList.map((f) => <option key={f._id} value={f._id}>{f.user?.name} ({f.employeeId})</option>)}
            </select>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : editingId ? 'Update' : 'Create Class'}</button>
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
