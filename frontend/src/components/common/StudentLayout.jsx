import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';

const navItems = [
  { to: '/student/dashboard', icon: '🏠', label: 'Dashboard' },
  { to: '/student/attendance', icon: '📅', label: 'Attendance' },
  { to: '/student/analytics', icon: '📊', label: 'Analytics' },
  { to: '/student/face-register', icon: '🤖', label: 'Register Face' },
  { to: '/student/qr-scan', icon: '📷', label: 'Scan QR' },
  { to: '/student/notifications', icon: '🔔', label: 'Notifications' },
  { to: '/student/profile', icon: '👤', label: 'Profile' },
];

const pageTitles = {
  '/student/dashboard': 'Dashboard',
  '/student/attendance': 'Attendance History',
  '/student/analytics': 'Analytics',
  '/student/face-register': 'Register Face',
  '/student/qr-scan': 'QR Scanner',
  '/student/notifications': 'Notifications',
  '/student/profile': 'My Profile',
};

const StudentLayout = () => {
  const { pathname } = useLocation();
  const title = pageTitles[pathname] || 'Student Portal';

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-gray-950">
      <Sidebar navItems={navItems} roleLabel="Student Portal" />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Navbar title={title} />
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default StudentLayout;
