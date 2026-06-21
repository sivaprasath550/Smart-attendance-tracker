import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

const DEMO_CREDS = [
  { role: 'Admin',   email: 'admin@college.edu',  password: 'Admin@123'   },
  { role: 'Faculty', email: 'priya@college.edu',  password: 'Faculty@123' },
  { role: 'Student', email: 'arjun@student.edu',  password: 'Student@123' },
];

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  // Fill form from demo credentials — bypasses any autofill/state issues
  const fillDemo = (cred) => {
    setForm({ email: cred.email, password: cred.password });
    setShowPassword(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) {
      toast.error('Please fill in all fields');
      return;
    }
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      toast.success(`Welcome back, ${user.name.split(' ')[0]}!`);
      navigate(`/${user.role}/dashboard`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-gray-50 dark:bg-gray-950">
      {/* Left — branding panel */}
      <div className="hidden lg:flex w-1/2 bg-gradient-to-br from-primary-700 to-primary-900 flex-col justify-center p-16 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-20 w-64 h-64 bg-white rounded-full" />
          <div className="absolute bottom-32 right-16 w-96 h-96 bg-white rounded-full" />
        </div>
        <div className="relative z-10">
          <div className="text-6xl mb-6">📋</div>
          <h1 className="text-4xl font-bold text-white mb-4 leading-tight">
            Smart Attendance<br />Management System
          </h1>
          <p className="text-primary-200 text-lg leading-relaxed">
            AI-powered face recognition attendance for modern colleges.
            Eliminate proxy attendance and manual tracking forever.
          </p>
          <div className="mt-10 grid grid-cols-2 gap-6">
            {[
              { icon: '🎯', label: 'Face Recognition', desc: 'Real-time AI detection' },
              { icon: '📱', label: 'QR Backup', desc: '30-second dynamic codes' },
              { icon: '📊', label: 'Analytics', desc: 'Subject-wise insights' },
              { icon: '📧', label: 'Auto Alerts', desc: 'Low attendance emails' },
            ].map((f) => (
              <div key={f.label} className="bg-white/10 rounded-2xl p-4">
                <div className="text-2xl mb-1">{f.icon}</div>
                <p className="text-white font-semibold text-sm">{f.label}</p>
                <p className="text-primary-200 text-xs">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right — login form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <div className="text-center mb-8 lg:hidden">
            <div className="text-5xl mb-3">📋</div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Smart Attendance</h1>
          </div>

          <div className="card animate-fade-in">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">Sign in</h2>
            <p className="text-gray-500 dark:text-gray-400 text-sm mb-6">
              Enter your credentials to access your portal
            </p>

            {/* Demo credentials — click to auto-fill */}
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-3 mb-5 text-xs">
              <p className="font-semibold text-blue-700 dark:text-blue-400 mb-2">Demo Credentials — click to fill</p>
              <div className="space-y-1.5">
                {DEMO_CREDS.map((c) => (
                  <button
                    key={c.role}
                    type="button"
                    onClick={() => fillDemo(c)}
                    className="w-full text-left flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-800/40 transition-colors group"
                  >
                    <span className="text-blue-600 dark:text-blue-300">
                      <span className="font-medium">{c.role}:</span> {c.email} / {c.password}
                    </span>
                    <span className="text-blue-400 text-xs opacity-0 group-hover:opacity-100 transition-opacity ml-2 shrink-0">
                      Fill ↗
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label">Email Address</label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  onInput={handleChange}
                  placeholder="you@college.edu"
                  className="input"
                  autoComplete="username"
                  required
                />
              </div>

              <div>
                <label className="label">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    onInput={handleChange}
                    placeholder="••••••••"
                    className="input pr-12"
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-sm"
                  >
                    {showPassword ? '🙈' : '👁'}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={loading} className="btn-primary w-full mt-2">
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Signing in...
                  </span>
                ) : (
                  'Sign In'
                )}
              </button>
            </form>

            <p className="text-center text-sm text-gray-500 dark:text-gray-400 mt-5">
              New student?{' '}
              <Link to="/register" className="text-primary-600 dark:text-primary-400 font-medium hover:underline">
                Register here
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
