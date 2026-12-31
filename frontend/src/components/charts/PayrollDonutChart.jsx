import React from 'react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import { useTheme } from '../../context/ThemeContext';

ChartJS.register(ArcElement, Tooltip, Legend);

export default function PayrollDonutChart({ paid = 0, pending = 0, currency = '₹' }) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const total = paid + pending;
  const isZero = total === 0;

  const data = {
    labels: ['Paid Salary', 'Pending Salary'],
    datasets: [
      {
        data: isZero ? [1] : [paid, pending],
        backgroundColor: isZero ? ['#94a3b8'] : ['#10b981', '#f59e0b'],
        borderWidth: 0,
        hoverOffset: 6
      }
    ]
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '72%',
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: isDark ? '#cbd5e1' : '#475569',
          font: { family: 'Inter', size: 12 },
          usePointStyle: true,
          pointStyle: 'circle'
        }
      },
      tooltip: {
        callbacks: {
          label: (context) => {
            if (isZero) return 'No salary calculated';
            return ` ${context.label}: ${currency}${context.raw.toLocaleString()}`;
          }
        }
      }
    }
  };

  return (
    <div className="relative w-full h-64 flex items-center justify-center">
      <Doughnut data={data} options={options} />
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pb-6">
        <span className="text-[11px] font-semibold uppercase text-stone-400">Total Payroll</span>
        <span className="text-xl font-black text-stone-800 dark:text-white">
          {currency}{total.toLocaleString()}
        </span>
      </div>
    </div>
  );
}
