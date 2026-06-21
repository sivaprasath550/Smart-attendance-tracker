import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';

const navItems = [
  { to: '/admin/dashboard', icon: '🏠', label: 'Dashboard' },
  { to: '/admin/students', icon: '🎓', label: 'Students' },
  { to: '/admin/faculty', icon: '👨‍🏫', label: 'Faculty' },
  { to: '/admin/subjects', icon: '📚', label: 'Subjects' },
  { to: '/admin/classes', icon: '🏫', label: 'Classes' },
];

const pageTitles = {
  '/admin/dashboard': 'Admin Dashboard',
  '/admin/students': 'Manage Students',
  '/admin/faculty': 'Manage Faculty',
  '/admin/subjects': 'Manage Subjects',
  '/admin/classes': 'Manage Classes',
};

const AdminLayout = () => {
  const { pathname } = useLocation();
  const title = pageTitles[pathname] || 'Admin Panel';

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-gray-950">
      <Sidebar navItems={navItems} roleLabel="Admin Panel" />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Navbar title={title} />
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
