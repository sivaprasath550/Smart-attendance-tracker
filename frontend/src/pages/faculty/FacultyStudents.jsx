import { useState } from 'react';
import toast from 'react-hot-toast';
import { facultyAPI } from '../../api/endpoints';
import Pagination from '../../components/common/Pagination';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { getAttendanceColor } from '../../utils/helpers';

export default function FacultyStudents() {
  const [students, setStudents] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searched, setSearched] = useState(false);

  const search = async (page = 1) => {
    setLoading(true);
    setSearched(true);
    try {
      const res = await facultyAPI.searchStudents({ search: searchQuery, page, limit: 15 });
      setStudents(res.data.data);
      setPagination(res.data.pagination);
    } catch {
      toast.error('Search failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Search */}
      <div className="card">
        <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Search Students</h3>
        <div className="flex gap-3">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && search()}
            placeholder="Search by name, email, or roll number..."
            className="input flex-1"
          />
          <button onClick={() => search()} disabled={loading} className="btn-primary">
            {loading ? 'Searching...' : '🔍 Search'}
          </button>
        </div>
      </div>

      {/* Results */}
      {searched && (
        <div className="card">
          {loading ? (
            <div className="flex justify-center py-12"><LoadingSpinner /></div>
          ) : students.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <div className="text-5xl mb-3">🔍</div>
              <p>No students found</p>
            </div>
          ) : (
            <>
              <div className="table-wrapper">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Roll No</th>
                      <th>Department</th>
                      <th>Class</th>
                      <th>Attendance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((s) => (
                      <tr key={s._id}>
                        <td>
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 bg-primary-100 dark:bg-primary-900 rounded-full flex items-center justify-center text-primary-600 text-xs font-bold">
                              {s.user?.name?.[0]?.toUpperCase()}
                            </div>
                            <div>
                              <p className="font-medium text-sm">{s.user?.name}</p>
                              <p className="text-xs text-gray-400">{s.user?.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="font-mono text-sm">{s.rollNumber}</td>
                        <td>{s.department}</td>
                        <td>{s.class?.name || '—'}</td>
                        <td>
                          <span className={`font-bold ${getAttendanceColor(s.overallAttendancePercentage)}`}>
                            {s.overallAttendancePercentage || 0}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination pagination={pagination} onPageChange={search} />
            </>
          )}
        </div>
      )}
    </div>
  );
}
