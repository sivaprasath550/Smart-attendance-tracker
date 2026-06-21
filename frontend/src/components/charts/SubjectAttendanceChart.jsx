import { Bar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip, Legend } from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

const SubjectAttendanceChart = ({ subjects = [] }) => {
  const labels = subjects.map((s) => s.subjectCode || s.subjectName || 'Unknown');
  const percentages = subjects.map((s) => s.percentage || 0);

  const backgroundColors = percentages.map((p) =>
    p >= 85 ? 'rgba(34,197,94,0.85)' : p >= 75 ? 'rgba(245,158,11,0.85)' : 'rgba(239,68,68,0.85)'
  );

  const data = {
    labels,
    datasets: [
      {
        label: 'Attendance %',
        data: percentages,
        backgroundColor: backgroundColors,
        borderRadius: 6,
        borderSkipped: false,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    indexAxis: 'y', // Horizontal bar
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) => ` ${ctx.raw}% attendance`,
        },
      },
    },
    scales: {
      x: {
        min: 0,
        max: 100,
        ticks: {
          callback: (v) => `${v}%`,
          font: { family: 'Inter', size: 11 },
        },
        grid: { color: 'rgba(0,0,0,0.05)' },
      },
      y: {
        grid: { display: false },
        ticks: { font: { family: 'Inter', size: 12 } },
      },
    },
  };

  return (
    <div style={{ height: Math.max(180, subjects.length * 44) }}>
      <Bar data={data} options={options} />
    </div>
  );
};

export default SubjectAttendanceChart;
