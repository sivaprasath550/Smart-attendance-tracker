import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

const departments = ['Computer Science', 'Information Technology', 'Electronics', 'Mechanical', 'Civil', 'Electrical'];

export default function RegisterPage() {
  const [form, setForm] = useState({
    name: '', email: '', password: '', rollNumber: '', department: '', year: '1', semester: '1', phone: '',
  });
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { authAPI } = await import('../../api/endpoints');
      await authAPI.register(form);
      toast.success('Registration successful! Logging you in...');
      const user = await login(form.email, form.password);
      navigate(`/${user.role}/dashboard`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 p-6">
      <div className="w-full max-w-lg animate-fade-in">
        <div className="text-center mb-6">
          <div className="text-5xl mb-3">📋</div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Student Registration</h1>
          <p className="text-gray-500 text-sm mt-1">Create your account to track attendance</p>
        </div>

        <div className="card">
          <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="label">Full Name</label>
              <input name="name" value={form.name} onChange={handleChange} placeholder="Arjun Patel" className="input" required />
            </div>
            <div className="col-span-2">
              <label className="label">Email</label>
              <input name="email" type="email" value={form.email} onChange={handleChange} placeholder="you@student.edu" className="input" required />
            </div>
            <div>
              <label className="label">Password</label>
              <input name="password" type="password" value={form.password} onChange={handleChange} placeholder="Min 6 chars" className="input" required />
            </div>
            <div>
              <label className="label">Phone</label>
              <input name="phone" value={form.phone} onChange={handleChange} placeholder="9876543210" className="input" />
            </div>
            <div>
              <label className="label">Roll Number</label>
              <input name="rollNumber" value={form.rollNumber} onChange={handleChange} placeholder="CS2001" className="input" required />
            </div>
            <div>
              <label className="label">Department</label>
              <select name="department" value={form.department} onChange={handleChange} className="input" required>
                <option value="">Select...</option>
                {departments.map((d) => <option key={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Year</label>
              <select name="year" value={form.year} onChange={handleChange} className="input">
                {[1,2,3,4].map((y) => <option key={y}>{y}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Semester</label>
              <select name="semester" value={form.semester} onChange={handleChange} className="input">
                {[1,2,3,4,5,6,7,8].map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>

            <div className="col-span-2 pt-2">
              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? 'Creating account...' : 'Create Account'}
              </button>
            </div>
          </form>

          <p className="text-center text-sm text-gray-500 mt-4">
            Already registered?{' '}
            <Link to="/login" className="text-primary-600 font-medium hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
