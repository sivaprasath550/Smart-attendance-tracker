import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { studentAPI } from '../../api/endpoints';
import AttendanceBarChart from '../../components/charts/AttendanceBarChart';
import SubjectAttendanceChart from '../../components/charts/SubjectAttendanceChart';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export default function StudentAnalytics() {
  const [monthlyData, setMonthlyData] = useState(null);
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [monthlyRes, dashRes] = await Promise.all([
          studentAPI.getMonthlyAnalytics(),
          studentAPI.getDashboard(),
        ]);
        setMonthlyData(monthlyRes.data.data);
        setDashboardData(dashRes.data.data);
      } catch {
        toast.error('Failed to load analytics');
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  if (loading) return <div className="flex justify-center mt-16"><LoadingSpinner size="lg" /></div>;

  const labels = monthlyData?.map((m) => `${MONTH_NAMES[m._id.month - 1]} ${m._id.year}`) || [];
  const presentData = monthlyData?.map((m) => m.present) || [];
  const absentData = monthlyData?.map((m) => m.total - m.present) || [];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Monthly trend */}
      <div className="card">
        <h3 className="font-semibold text-gray-900 dark:text-white mb-5">Monthly Attendance Trend (Last 6 Months)</h3>
        {labels.length > 0 ? (
          <AttendanceBarChart labels={labels} presentData={presentData} absentData={absentData} />
        ) : (
          <p className="text-center text-gray-400 py-10">No data available for the last 6 months</p>
        )}
      </div>

      {/* Subject-wise */}
      {dashboardData?.subjectStats?.length > 0 && (
        <div className="card">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-5">Subject-wise Attendance</h3>
          <SubjectAttendanceChart subjects={dashboardData.subjectStats} />
        </div>
      )}

      {/* Summary table */}
      {dashboardData?.subjectStats?.length > 0 && (
        <div className="card">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Detailed Subject Report</h3>
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Code</th>
                  <th>Total</th>
                  <th>Present</th>
                  <th>Absent</th>
                  <th>Percentage</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {dashboardData.subjectStats.map((s) => (
                  <tr key={s._id}>
                    <td className="font-medium">{s.subjectName}</td>
                    <td>{s.subjectCode}</td>
                    <td>{s.total}</td>
                    <td className="text-green-600">{s.present}</td>
                    <td className="text-red-500">{s.absent}</td>
                    <td className="font-bold">{s.percentage}%</td>
                    <td>
                      {s.percentage >= 75 ? (
                        <span className="badge-present">Safe</span>
                      ) : (
                        <span className="badge-absent">Low</span>
                      )}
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
