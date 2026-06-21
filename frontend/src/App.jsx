import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useAuth } from './context/AuthContext';

// Auth pages
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

// Student pages
import StudentLayout from './components/common/StudentLayout';
import StudentDashboard from './pages/student/StudentDashboard';
import StudentAttendance from './pages/student/StudentAttendance';
import StudentAnalytics from './pages/student/StudentAnalytics';
import StudentProfile from './pages/student/StudentProfile';
import StudentNotifications from './pages/student/StudentNotifications';
import QRScanner from './pages/student/QRScanner';
import StudentFaceRegister from './pages/student/StudentFaceRegister';

// Faculty pages
import FacultyLayout from './components/common/FacultyLayout';
import FacultyDashboard from './pages/faculty/FacultyDashboard';
import FacultySession from './pages/faculty/FacultySession';
import FacultySessionList from './pages/faculty/FacultySessionList';
import FaceAttendance from './pages/faculty/FaceAttendance';
import FacultyStudents from './pages/faculty/FacultyStudents';

// Admin pages
import AdminLayout from './components/common/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminStudents from './pages/admin/AdminStudents';
import AdminFaculty from './pages/admin/AdminFaculty';
import AdminSubjects from './pages/admin/AdminSubjects';
import AdminClasses from './pages/admin/AdminClasses';

// Loading spinner
import LoadingSpinner from './components/common/LoadingSpinner';

// ─── Route Guards ─────────────────────────────────────────────────────────────
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner fullPage />;
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={`/${user.role}/dashboard`} replace />;
  }
  return children;
};

const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner fullPage />;
  if (user) return <Navigate to={`/${user.role}/dashboard`} replace />;
  return children;
};

export default function App() {
  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: { borderRadius: '12px', fontFamily: 'Inter, sans-serif' },
          success: { style: { background: '#16a34a', color: '#fff' } },
          error: { style: { background: '#dc2626', color: '#fff' } },
        }}
      />

      <Routes>
        {/* Public */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />

        {/* Student */}
        <Route path="/student" element={<ProtectedRoute allowedRoles={['student']}><StudentLayout /></ProtectedRoute>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<StudentDashboard />} />
          <Route path="attendance" element={<StudentAttendance />} />
          <Route path="analytics" element={<StudentAnalytics />} />
          <Route path="profile" element={<StudentProfile />} />
          <Route path="notifications" element={<StudentNotifications />} />
          <Route path="qr-scan" element={<QRScanner />} />
          <Route path="face-register" element={<StudentFaceRegister />} />
        </Route>

        {/* Faculty */}
        <Route path="/faculty" element={<ProtectedRoute allowedRoles={['faculty']}><FacultyLayout /></ProtectedRoute>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<FacultyDashboard />} />
          <Route path="session/new" element={<FacultySession />} />
          <Route path="sessions" element={<FacultySessionList />} />
          <Route path="session/:id/attendance" element={<FaceAttendance />} />
          <Route path="session/:id/face" element={<FaceAttendance />} />
          <Route path="students" element={<FacultyStudents />} />
        </Route>

        {/* Admin */}
        <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><AdminLayout /></ProtectedRoute>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="students" element={<AdminStudents />} />
          <Route path="faculty" element={<AdminFaculty />} />
          <Route path="subjects" element={<AdminSubjects />} />
          <Route path="classes" element={<AdminClasses />} />
        </Route>

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </>
  );
}
