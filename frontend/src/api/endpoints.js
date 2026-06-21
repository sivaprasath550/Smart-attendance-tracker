import api from './axios';

// ─── Auth ────────────────────────────────────────────────────────────────────
export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  getMe: () => api.get('/auth/me'),
  changePassword: (data) => api.put('/auth/change-password', data),
  logout: () => api.post('/auth/logout'),
};

// ─── Student ─────────────────────────────────────────────────────────────────
export const studentAPI = {
  getDashboard: () => api.get('/student/dashboard'),
  getAttendance: (params) => api.get('/student/attendance', { params }),
  getSubjectAttendance: (subjectId) => api.get(`/student/attendance/subject/${subjectId}`),
  getMonthlyAnalytics: () => api.get('/student/analytics/monthly'),
  getNotifications: () => api.get('/student/notifications'),
  markNotificationsRead: () => api.put('/student/notifications/read'),
  updateProfile: (data) => api.put('/student/profile', data),
};

// ─── Faculty ─────────────────────────────────────────────────────────────────
export const facultyAPI = {
  getDashboard: () => api.get('/faculty/dashboard'),
  getSubjects: () => api.get('/faculty/subjects'),
  getClasses: () => api.get('/faculty/classes'),
  searchStudents: (params) => api.get('/faculty/students', { params }),
  createSession: (data) => api.post('/faculty/session', data),
  getSessions: (params) => api.get('/faculty/sessions', { params }),
  getSessionRecords: (id) => api.get(`/faculty/session/${id}/records`),
  startSession: (id) => api.put(`/faculty/session/${id}/start`),
  stopSession: (id) => api.put(`/faculty/session/${id}/stop`),
  updateAttendance: (id, data) => api.put(`/faculty/attendance/${id}`, data),
};

// ─── Attendance ───────────────────────────────────────────────────────────────
export const attendanceAPI = {
  markByFace: (data) => api.post('/attendance/face', data),
  markManually: (data) => api.post('/attendance/manual', data),
  getSessionStatus: (sessionId) => api.get(`/attendance/session/${sessionId}/status`),
};

// ─── QR ──────────────────────────────────────────────────────────────────────
export const qrAPI = {
  generate: (sessionId) => api.post('/qr/generate', { sessionId }),
  scan: (token) => api.post('/qr/scan', { token }),
};

// ─── Reports ─────────────────────────────────────────────────────────────────
export const reportAPI = {
  downloadPDF: (sessionId) =>
    api.get(`/reports/pdf/${sessionId}`, { responseType: 'blob' }),
  downloadExcel: (sessionId) =>
    api.get(`/reports/excel/${sessionId}`, { responseType: 'blob' }),
  downloadCSV: (sessionId) =>
    api.get(`/reports/csv/${sessionId}`, { responseType: 'blob' }),
};

// ─── Admin ────────────────────────────────────────────────────────────────────
export const adminAPI = {
  getDashboard: () => api.get('/admin/dashboard'),
  getDepartments: () => api.get('/admin/departments'),

  getStudents: (params) => api.get('/admin/students', { params }),
  createStudent: (data) => api.post('/admin/students', data),
  updateStudent: (id, data) => api.put(`/admin/students/${id}`, data),
  deleteStudent: (id) => api.delete(`/admin/students/${id}`),

  getFaculty: (params) => api.get('/admin/faculty', { params }),
  createFaculty: (data) => api.post('/admin/faculty', data),
  updateFaculty: (id, data) => api.put(`/admin/faculty/${id}`, data),
  deleteFaculty: (id) => api.delete(`/admin/faculty/${id}`),

  getSubjects: (params) => api.get('/admin/subjects', { params }),
  createSubject: (data) => api.post('/admin/subjects', data),
  updateSubject: (id, data) => api.put(`/admin/subjects/${id}`, data),
  deleteSubject: (id) => api.delete(`/admin/subjects/${id}`),

  getClasses: (params) => api.get('/admin/classes', { params }),
  createClass: (data) => api.post('/admin/classes', data),
  updateClass: (id, data) => api.put(`/admin/classes/${id}`, data),
  deleteClass: (id) => api.delete(`/admin/classes/${id}`),

  getAttendanceReport: (params) => api.get('/admin/reports/attendance', { params }),
};
