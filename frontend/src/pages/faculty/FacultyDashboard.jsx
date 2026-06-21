import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { facultyAPI } from '../../api/endpoints';
import StatCard from '../../components/common/StatCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useAuth } from '../../context/AuthContext';
import { formatDate, formatTime } from '../../utils/helpers';

export default function FacultyDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [dashRes, sessRes] = await Promise.all([
          facultyAPI.getDashboard(),
          facultyAPI.getSessions({ limit: 5, page: 1 }),
        ]);
        setData(dashRes.data.data);
        setSessions(sessRes.data.data);
      } catch {
        toast.error('Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  if (loading) return <div className="flex justify-center mt-16"><LoadingSpinner size="lg" /></div>;
  if (!data) return null;

  const { faculty, todaySessions, totalSessions } = data;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Welcome */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-700 rounded-2xl p-6 text-white">
        <h2 className="text-xl font-bold mb-1">Welcome, {user?.name?.split(' ')[0]}! 👨‍🏫</h2>
        <p className="text-indigo-200 text-sm">{faculty?.designation} • {faculty?.department}</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon="📅" label="Today's Sessions" value={todaySessions} color="blue" />
        <StatCard icon="📋" label="Total Sessions" value={totalSessions} color="purple" />
        <StatCard icon="📚" label="Subjects" value={faculty?.subjects?.length || 0} color="green" />
        <StatCard icon="🏫" label="Classes" value={faculty?.classes?.length || 0} color="yellow" />
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Link to="/faculty/session/new" className="card flex items-center gap-4 hover:shadow-md transition-shadow cursor-pointer group">
          <div className="stat-icon bg-green-100 dark:bg-green-900/40 text-green-600 group-hover:scale-110 transition-transform">➕</div>
          <div>
            <p className="font-semibold text-gray-900 dark:text-white">Create New Session</p>
            <p className="text-sm text-gray-500">Start attendance for a class</p>
          </div>
        </Link>
        <Link to="/faculty/students" className="card flex items-center gap-4 hover:shadow-md transition-shadow cursor-pointer group">
          <div className="stat-icon bg-blue-100 dark:bg-blue-900/40 text-blue-600 group-hover:scale-110 transition-transform">🔍</div>
          <div>
            <p className="font-semibold text-gray-900 dark:text-white">Search Students</p>
            <p className="text-sm text-gray-500">Find and view student records</p>
          </div>
        </Link>
      </div>

      {/* Subjects list */}
      {faculty?.subjects?.length > 0 && (
        <div className="card">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">My Subjects</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {faculty.subjects.map((s) => (
              <div key={s._id} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-xl">
                <div className="w-10 h-10 bg-primary-100 dark:bg-primary-900 rounded-lg flex items-center justify-center text-primary-600 font-bold text-xs">
                  {s.code?.slice(0, 3)}
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{s.name}</p>
                  <p className="text-xs text-gray-400">{s.code}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent sessions */}
      {sessions.length > 0 && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900 dark:text-white">Recent Sessions</h3>
            <Link to="/faculty/sessions" className="text-sm text-primary-600 hover:underline">View All</Link>
          </div>
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Subject</th>
                  <th>Class</th>
                  <th>Present</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((s) => (
                  <tr key={s._id}>
                    <td>{formatDate(s.date)}</td>
                    <td>{s.subject?.name || '—'}</td>
                    <td>{s.class?.name || '—'}</td>
                    <td>{s.presentCount}/{s.totalStudents}</td>
                    <td>
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${
                        s.status === 'completed' ? 'bg-green-100 text-green-700' :
                        s.status === 'active' ? 'bg-blue-100 text-blue-700 animate-pulse' :
                        'bg-gray-100 text-gray-600'
                      }`}>
                        {s.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
