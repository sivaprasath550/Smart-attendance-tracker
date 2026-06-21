import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';

const navItems = [
  { to: '/faculty/dashboard', icon: '🏠', label: 'Dashboard' },
  { to: '/faculty/session/new', icon: '➕', label: 'New Session' },
  { to: '/faculty/sessions', icon: '📋', label: 'Sessions' },
  { to: '/faculty/students', icon: '👥', label: 'Students' },
];

const pageTitles = {
  '/faculty/dashboard': 'Faculty Dashboard',
  '/faculty/session/new': 'Create Session',
  '/faculty/sessions': 'Attendance Sessions',
  '/faculty/students': 'Student Search',
};

const FacultyLayout = () => {
  const { pathname } = useLocation();
  const title = pageTitles[pathname] || 'Faculty Portal';

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-gray-950">
      <Sidebar navItems={navItems} roleLabel="Faculty Portal" />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Navbar title={title} />
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default FacultyLayout;
