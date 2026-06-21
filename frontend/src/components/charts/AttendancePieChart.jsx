import { Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';

ChartJS.register(ArcElement, Tooltip, Legend);

const AttendancePieChart = ({ present = 0, absent = 0, percentage = 0 }) => {
  const data = {
    labels: ['Present', 'Absent'],
    datasets: [
      {
        data: [present || 0.01, absent || 0.01], // avoid empty chart
        backgroundColor: ['#22c55e', '#ef4444'],
        borderColor: ['#16a34a', '#dc2626'],
        borderWidth: 2,
        hoverOffset: 6,
      },
    ],
  };

  const options = {
    cutout: '72%',
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: { padding: 16, font: { size: 12, family: 'Inter' } },
      },
      tooltip: {
        callbacks: {
          label: (ctx) => ` ${ctx.label}: ${ctx.raw} classes`,
        },
      },
    },
  };

  return (
    <div className="relative h-56">
      <Doughnut data={data} options={options} />
      {/* Center percentage text */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none" style={{ marginBottom: 28 }}>
        <div className="text-center">
          <p className="text-3xl font-bold text-gray-900 dark:text-white">{percentage}%</p>
          <p className="text-xs text-gray-500">Attendance</p>
        </div>
      </div>
    </div>
  );
};

export default AttendancePieChart;
