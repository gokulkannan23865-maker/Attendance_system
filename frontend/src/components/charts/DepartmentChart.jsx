import React from 'react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Pie } from 'react-chartjs-2';
import { useTheme } from '../../context/ThemeContext';

ChartJS.register(ArcElement, Tooltip, Legend);

const PALETTE = ['#3b82f6', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ec4899'];

export default function DepartmentChart({ distribution = {} }) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const labels = Object.keys(distribution);
  const counts = Object.values(distribution);

  if (labels.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-slate-400 text-sm">
        No department data
      </div>
    );
  }

  const data = {
    labels,
    datasets: [
      {
        data: counts,
        backgroundColor: PALETTE.slice(0, labels.length),
        borderWidth: 0
      }
    ]
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: isDark ? '#cbd5e1' : '#475569',
          font: { family: 'Inter', size: 12 },
          usePointStyle: true,
          pointStyle: 'circle'
        }
      }
    }
  };

  return (
    <div className="w-full h-64">
      <Pie data={data} options={options} />
    </div>
  );
}
