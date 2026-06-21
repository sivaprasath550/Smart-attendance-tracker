import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { studentAPI } from '../../api/endpoints';
import Pagination from '../../components/common/Pagination';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatDate } from '../../utils/helpers';

export default function StudentAttendance() {
  const [records, setRecords] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ page: 1, limit: 20, status: '', startDate: '', endDate: '' });

  const fetchAttendance = async (params = filters) => {
    setLoading(true);
    try {
      const res = await studentAPI.getAttendance(params);
      setRecords(res.data.data);
      setPagination(res.data.pagination);
    } catch {
      toast.error('Failed to load attendance records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAttendance(); }, []);

  const handleFilterChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value, page: 1 });
  };

  const handleApplyFilters = () => fetchAttendance({ ...filters, page: 1 });

  const handlePageChange = (page) => {
    const newFilters = { ...filters, page };
    setFilters(newFilters);
    fetchAttendance(newFilters);
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Filters */}
      <div className="card">
        <div className="flex flex-wrap gap-3 items-end">
          <div>
            <label className="label">Status</label>
            <select name="status" value={filters.status} onChange={handleFilterChange} className="input w-36">
              <option value="">All</option>
              <option value="present">Present</option>
              <option value="absent">Absent</option>
              <option value="late">Late</option>
            </select>
          </div>
          <div>
            <label className="label">From Date</label>
            <input type="date" name="startDate" value={filters.startDate} onChange={handleFilterChange} className="input w-40" />
          </div>
          <div>
            <label className="label">To Date</label>
            <input type="date" name="endDate" value={filters.endDate} onChange={handleFilterChange} className="input w-40" />
          </div>
          <button onClick={handleApplyFilters} className="btn-primary">Apply Filters</button>
          <button
            onClick={() => {
              const reset = { page: 1, limit: 20, status: '', startDate: '', endDate: '' };
              setFilters(reset);
              fetchAttendance(reset);
            }}
            className="btn-secondary"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Records table */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-900 dark:text-white">Attendance History</h3>
          {pagination && (
            <span className="text-sm text-gray-500">{pagination.total} records found</span>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><LoadingSpinner /></div>
        ) : records.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <div className="text-5xl mb-3">📭</div>
            <p>No attendance records found</p>
          </div>
        ) : (
          <>
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Date</th>
                    <th>Subject</th>
                    <th>Status</th>
                    <th>Marked By</th>
                    <th>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((r, i) => (
                    <tr key={r._id}>
                      <td className="text-gray-400">{(filters.page - 1) * filters.limit + i + 1}</td>
                      <td>{formatDate(r.date)}</td>
                      <td>
                        <div className="font-medium">{r.subject?.name || '—'}</div>
                        <div className="text-xs text-gray-400">{r.subject?.code}</div>
                      </td>
                      <td>
                        <span className={`badge-${r.status}`}>
                          {r.status === 'present' ? '✓ Present' : r.status === 'absent' ? '✗ Absent' : '⏰ Late'}
                        </span>
                      </td>
                      <td className="capitalize text-gray-500">{r.markedBy}</td>
                      <td className="text-gray-500 text-xs">
                        {r.markedAt ? new Date(r.markedAt).toLocaleTimeString() : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={handlePageChange} />
          </>
        )}
      </div>
    </div>
  );
}
