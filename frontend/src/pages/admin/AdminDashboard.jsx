import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { adminAPI } from '../../api/endpoints';
import StatCard from '../../components/common/StatCard';
import AttendanceBarChart from '../../components/charts/AttendanceBarChart';
import AttendancePieChart from '../../components/charts/AttendancePieChart';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminAPI.getDashboard()
      .then((res) => setData(res.data.data))
      .catch(() => toast.error('Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center mt-16"><LoadingSpinner size="lg" /></div>;
  if (!data) return null;

  const { totals, monthlyStats, lowAttendanceCount, departmentStats, dailyTrend } = data;

  const trendLabels = dailyTrend.map((d) => d._id.slice(5)); // MM-DD
  const trendPresent = dailyTrend.map((d) => d.present);
  const trendAbsent = dailyTrend.map((d) => d.total - d.present);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Banner */}
      <div className="bg-gradient-to-r from-slate-800 to-slate-900 rounded-2xl p-6 text-white">
        <h2 className="text-xl font-bold mb-1">Admin Dashboard</h2>
        <p className="text-slate-400 text-sm">System overview and analytics</p>
      </div>

      {/* Top stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon="🎓" label="Total Students" value={totals.totalStudents} color="blue" />
        <StatCard icon="👨‍🏫" label="Faculty Members" value={totals.totalFaculty} color="purple" />
        <StatCard icon="📚" label="Active Subjects" value={totals.totalSubjects} color="green" />
        <StatCard icon="🏫" label="Active Classes" value={totals.totalClasses} color="yellow" />
      </div>

      {/* Alert row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard icon="📊" label="Monthly Attendance %" value={`${monthlyStats.monthlyPercentage}%`} color={monthlyStats.monthlyPercentage >= 75 ? 'green' : 'red'} subtitle="This month" />
        <StatCard icon="⚠️" label="Low Attendance" value={lowAttendanceCount} color="red" subtitle="Students below 75%" />
        <StatCard icon="✅" label="Present This Month" value={monthlyStats.monthlyPresent} color="green" subtitle={`of ${monthlyStats.monthlyTotal} total`} />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily trend */}
        <div className="card">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">7-Day Attendance Trend</h3>
          <AttendanceBarChart labels={trendLabels} presentData={trendPresent} absentData={trendAbsent} />
        </div>

        {/* Monthly pie */}
        <div className="card">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Monthly Overview</h3>
          <AttendancePieChart
            present={monthlyStats.monthlyPresent}
            absent={monthlyStats.monthlyTotal - monthlyStats.monthlyPresent}
            percentage={monthlyStats.monthlyPercentage}
          />
        </div>
      </div>

      {/* Department distribution */}
      {departmentStats.length > 0 && (
        <div className="card">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Students by Department</h3>
          <div className="space-y-3">
            {departmentStats.map((d) => {
              const pct = totals.totalStudents > 0 ? Math.round((d.count / totals.totalStudents) * 100) : 0;
              return (
                <div key={d._id}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-medium text-gray-700 dark:text-gray-300">{d._id}</span>
                    <span className="text-gray-500">{d.count} students ({pct}%)</span>
                  </div>
                  <div className="h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                    <div className="h-full bg-primary-500 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
