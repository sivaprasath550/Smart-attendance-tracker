import { format, parseISO } from 'date-fns';

export const formatDate = (date) => {
  if (!date) return '—';
  try {
    return format(typeof date === 'string' ? parseISO(date) : date, 'dd MMM yyyy');
  } catch {
    return '—';
  }
};

export const formatDateTime = (date) => {
  if (!date) return '—';
  try {
    return format(typeof date === 'string' ? parseISO(date) : date, 'dd MMM yyyy, hh:mm a');
  } catch {
    return '—';
  }
};

export const formatTime = (date) => {
  if (!date) return '—';
  try {
    return format(typeof date === 'string' ? parseISO(date) : date, 'hh:mm a');
  } catch {
    return '—';
  }
};

// Attendance percentage color
export const getAttendanceColor = (percentage) => {
  if (percentage >= 85) return 'text-green-600 dark:text-green-400';
  if (percentage >= 75) return 'text-yellow-600 dark:text-yellow-400';
  return 'text-red-600 dark:text-red-400';
};

// Attendance badge color for progress bars
export const getProgressColor = (percentage) => {
  if (percentage >= 85) return 'bg-green-500';
  if (percentage >= 75) return 'bg-yellow-500';
  return 'bg-red-500';
};

// Download a blob as a file
export const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

// Capitalize first letter
export const capitalize = (str) =>
  str ? str.charAt(0).toUpperCase() + str.slice(1) : '';

// Build initials avatar from name
export const getInitials = (name = '') =>
  name.split(' ').slice(0, 2).map((n) => n[0]).join('').toUpperCase();
