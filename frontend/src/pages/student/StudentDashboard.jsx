import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { studentAPI } from '../../api/endpoints';
import StatCard from '../../components/common/StatCard';
import AttendancePieChart from '../../components/charts/AttendancePieChart';
import SubjectAttendanceChart from '../../components/charts/SubjectAttendanceChart';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatDate, getAttendanceColor, getProgressColor } from '../../utils/helpers';
import { useAuth } from '../../context/AuthContext';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await studentAPI.getDashboard();
        setData(res.data.data);
      } catch {
        toast.error('Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  if (loading) return <div className="flex justify-center mt-16"><LoadingSpinner size="lg" /></div>;
  if (!data) return null;

  const { subjectStats, overallPercentage, totalClasses, totalPresent, totalAbsent, recentAttendance, student } = data;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Welcome banner */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-800 rounded-2xl p-6 text-white">
        <h2 className="text-xl font-bold mb-1">Welcome back, {user?.name?.split(' ')[0]}! 👋</h2>
        <p className="text-primary-200 text-sm">
          {student?.rollNumber} • {student?.department} • Year {student?.year}, Sem {student?.semester}
        </p>
        {overallPercentage < 75 && (
          <div className="mt-3 bg-red-500/30 border border-red-400 rounded-xl px-4 py-2 text-sm">
            ⚠️ Your attendance is at <strong>{overallPercentage}%</strong> — below the required 75%. Please attend classes regularly.
          </div>
        )}
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon="📅" label="Total Classes" value={totalClasses} color="blue" />
        <StatCard icon="✅" label="Present" value={totalPresent} color="green" />
        <StatCard icon="❌" label="Absent" value={totalAbsent} color="red" />
        <StatCard
          icon="📊"
          label="Overall %"
          value={`${overallPercentage}%`}
          color={overallPercentage >= 75 ? 'green' : 'red'}
          subtitle={overallPercentage >= 75 ? 'On track' : 'Below threshold'}
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pie chart */}
        <div className="card">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Overall Attendance</h3>
          <AttendancePieChart present={totalPresent} absent={totalAbsent} percentage={overallPercentage} />
        </div>

        {/* Subject breakdown */}
        <div className="card">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Subject-wise Attendance</h3>
          <SubjectAttendanceChart subjects={subjectStats} />
        </div>
      </div>

      {/* Subject progress list */}
      {subjectStats?.length > 0 && (
        <div className="card">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Subject Details</h3>
          <div className="space-y-4">
            {subjectStats.map((s) => (
              <div key={s._id}>
                <div className="flex justify-between items-center mb-1">
                  <div>
                    <span className="text-sm font-medium text-gray-800 dark:text-gray-200">{s.subjectName}</span>
                    <span className="text-xs text-gray-400 ml-2">({s.subjectCode})</span>
                  </div>
                  <span className={`text-sm font-bold ${getAttendanceColor(s.percentage)}`}>
                    {s.percentage}% ({s.present}/{s.total})
                  </span>
                </div>
                <div className="h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${getProgressColor(s.percentage)}`}
                    style={{ width: `${s.percentage}%` }}
                  />
                </div>
                {s.percentage < 75 && (
                  <p className="text-xs text-red-500 mt-1">
                    Need {Math.ceil((0.75 * s.total - s.present) / (1 - 0.75))} more classes to reach 75%
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent attendance */}
      {recentAttendance?.length > 0 && (
        <div className="card">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Recent Attendance</h3>
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Subject</th>
                  <th>Status</th>
                  <th>Method</th>
                </tr>
              </thead>
              <tbody>
                {recentAttendance.map((r) => (
                  <tr key={r._id}>
                    <td>{formatDate(r.date)}</td>
                    <td>{r.subject?.name || '—'}</td>
                    <td>
                      <span className={`badge-${r.status}`}>{r.status}</span>
                    </td>
                    <td className="capitalize">{r.markedBy}</td>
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
