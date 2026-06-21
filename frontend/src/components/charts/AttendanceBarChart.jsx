import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const AttendanceBarChart = ({ labels = [], presentData = [], absentData = [] }) => {
  const data = {
    labels,
    datasets: [
      {
        label: 'Present',
        data: presentData,
        backgroundColor: 'rgba(34, 197, 94, 0.8)',
        borderColor: '#16a34a',
        borderWidth: 1,
        borderRadius: 6,
      },
      {
        label: 'Absent',
        data: absentData,
        backgroundColor: 'rgba(239, 68, 68, 0.8)',
        borderColor: '#dc2626',
        borderWidth: 1,
        borderRadius: 6,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: { font: { family: 'Inter', size: 12 }, padding: 12 },
      },
      tooltip: {
        backgroundColor: '#1e293b',
        titleFont: { family: 'Inter' },
        bodyFont: { family: 'Inter' },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { font: { family: 'Inter', size: 11 } },
      },
      y: {
        beginAtZero: true,
        ticks: { precision: 0, font: { family: 'Inter', size: 11 } },
        grid: { color: 'rgba(0,0,0,0.05)' },
      },
    },
  };

  return (
    <div className="h-64">
      <Bar data={data} options={options} />
    </div>
  );
};

export default AttendanceBarChart;
