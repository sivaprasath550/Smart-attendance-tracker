import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { facultyAPI, reportAPI } from '../../api/endpoints';
import Pagination from '../../components/common/Pagination';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatDate, downloadBlob } from '../../utils/helpers';

export default function FacultySessionList() {
  const [sessions, setSessions] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ page: 1, limit: 10, status: '' });
  const [downloading, setDownloading] = useState(null);

  const fetchSessions = async (params = filters) => {
    setLoading(true);
    try {
      const res = await facultyAPI.getSessions(params);
      setSessions(res.data.data);
      setPagination(res.data.pagination);
    } catch {
      toast.error('Failed to load sessions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchSessions(); }, []);

  const handleDownload = async (sessionId, type) => {
    setDownloading(`${sessionId}-${type}`);
    try {
      let res;
      if (type === 'pdf') res = await reportAPI.downloadPDF(sessionId);
      else if (type === 'excel') res = await reportAPI.downloadExcel(sessionId);
      else res = await reportAPI.downloadCSV(sessionId);

      const extMap = { pdf: 'pdf', excel: 'xlsx', csv: 'csv' };
      downloadBlob(res.data, `attendance_${sessionId}.${extMap[type]}`);
    } catch {
      toast.error('Failed to download report');
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Filters */}
      <div className="card flex flex-wrap gap-3 items-end">
        <div>
          <label className="label">Status</label>
          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
            className="input w-36"
          >
            <option value="">All</option>
            <option value="draft">Draft</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
          </select>
        </div>
        <button onClick={() => fetchSessions(filters)} className="btn-primary">Search</button>
        <Link to="/faculty/session/new" className="btn-secondary ml-auto">
          ➕ New Session
        </Link>
      </div>

      {/* Table */}
      <div className="card">
        <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Attendance Sessions</h3>

        {loading ? (
          <div className="flex justify-center py-12"><LoadingSpinner /></div>
        ) : sessions.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <div className="text-5xl mb-3">📋</div>
            <p>No sessions found</p>
            <Link to="/faculty/session/new" className="btn-primary mt-4 inline-flex">Create First Session</Link>
          </div>
        ) : (
          <>
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Subject</th>
                    <th>Class</th>
                    <th>Present</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.map((s) => (
                    <tr key={s._id}>
                      <td>{formatDate(s.date)}</td>
                      <td>
                        <div className="font-medium">{s.subject?.name}</div>
                        <div className="text-xs text-gray-400">{s.subject?.code}</div>
                      </td>
                      <td>{s.class?.name}</td>
                      <td>{s.presentCount}/{s.totalStudents}</td>
                      <td>
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${
                          s.status === 'completed' ? 'bg-green-100 text-green-700' :
                          s.status === 'active' ? 'bg-blue-100 text-blue-700' :
                          'bg-gray-100 text-gray-600'
                        }`}>
                          {s.status}
                        </span>
                      </td>
                      <td>
                        <div className="flex items-center gap-1.5">
                          {s.status === 'draft' || s.status === 'active' ? (
                            <Link to={`/faculty/session/${s._id}/attendance`} className="text-xs btn-secondary py-1 px-2">
                              Open
                            </Link>
                          ) : null}
                          {s.status === 'completed' && (
                            <>
                              <button
                                onClick={() => handleDownload(s._id, 'pdf')}
                                disabled={downloading === `${s._id}-pdf`}
                                className="text-xs btn-secondary py-1 px-2"
                                title="Download PDF"
                              >PDF</button>
                              <button
                                onClick={() => handleDownload(s._id, 'excel')}
                                disabled={downloading === `${s._id}-excel`}
                                className="text-xs btn-secondary py-1 px-2"
                                title="Download Excel"
                              >XLS</button>
                              <button
                                onClick={() => handleDownload(s._id, 'csv')}
                                disabled={downloading === `${s._id}-csv`}
                                className="text-xs btn-secondary py-1 px-2"
                                title="Download CSV"
                              >CSV</button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={(p) => { const f = { ...filters, page: p }; setFilters(f); fetchSessions(f); }} />
          </>
        )}
      </div>
    </div>
  );
}
