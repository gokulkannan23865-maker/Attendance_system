import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { useTheme } from '../../context/ThemeContext';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

export default function AttendanceChart({ dailyData = [] }) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const labels = dailyData.map(d => d.label || d.date);
  const presentData = dailyData.map(d => d.present || 0);
  const lateData = dailyData.map(d => d.late || 0);
  const halfDayData = dailyData.map(d => d.halfDay || 0);
  const absentData = dailyData.map(d => d.absent || 0);

  const data = {
    labels,
    datasets: [
      {
        label: 'Present',
        data: presentData,
        backgroundColor: '#10b981',
        borderRadius: 6,
        stack: 'attendance'
      },
      {
        label: 'Late Arrival',
        data: lateData,
        backgroundColor: '#f59e0b',
        borderRadius: 6,
        stack: 'attendance'
      },
      {
        label: 'Half Day',
        data: halfDayData,
        backgroundColor: '#3b82f6',
        borderRadius: 6,
        stack: 'attendance'
      },
      {
        label: 'Absent',
        data: absentData,
        backgroundColor: isDark ? '#ef444488' : '#fca5a5',
        borderRadius: 6,
        stack: 'attendance'
      }
    ]
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          color: isDark ? '#cbd5e1' : '#475569',
          font: { family: 'Inter', size: 12, weight: 500 },
          boxWidth: 12,
          boxHeight: 12,
          usePointStyle: true,
          pointStyle: 'circle'
        }
      },
      tooltip: {
        backgroundColor: isDark ? '#1e293b' : '#ffffff',
        titleColor: isDark ? '#f8fafc' : '#0f172a',
        bodyColor: isDark ? '#cbd5e1' : '#334155',
        borderColor: isDark ? '#334155' : '#e2e8f0',
        borderWidth: 1,
        padding: 12,
        boxPadding: 6,
        usePointStyle: true
      }
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: isDark ? '#94a3b8' : '#64748b', font: { size: 11 } }
      },
      y: {
        stacked: true,
        beginAtZero: true,
        grid: { color: isDark ? 'rgba(51, 65, 85, 0.4)' : 'rgba(226, 232, 240, 0.8)' },
        ticks: { color: isDark ? '#94a3b8' : '#64748b', stepSize: 1 }
      }
    }
  };

  return (
    <div className="w-full h-72">
      <Bar data={data} options={options} />
    </div>
  );
}
