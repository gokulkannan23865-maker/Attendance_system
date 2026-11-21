import React from 'react';
import { motion } from 'framer-motion';

const colorStyles = {
  blue: {
    bg: 'from-blue-500/10 to-indigo-500/10',
    iconBg: 'bg-blue-500 text-white',
    border: 'border-blue-200/50 dark:border-blue-800/40',
    accentText: 'text-blue-600 dark:text-blue-400'
  },
  emerald: {
    bg: 'from-emerald-500/10 to-teal-500/10',
    iconBg: 'bg-emerald-500 text-white',
    border: 'border-emerald-200/50 dark:border-emerald-800/40',
    accentText: 'text-emerald-600 dark:text-emerald-400'
  },
  amber: {
    bg: 'from-amber-500/10 to-orange-500/10',
    iconBg: 'bg-amber-500 text-white',
    border: 'border-amber-200/50 dark:border-amber-800/40',
    accentText: 'text-amber-600 dark:text-amber-400'
  },
  rose: {
    bg: 'from-rose-500/10 to-red-500/10',
    iconBg: 'bg-rose-500 text-white',
    border: 'border-rose-200/50 dark:border-rose-800/40',
    accentText: 'text-rose-600 dark:text-rose-400'
  },
  indigo: {
    bg: 'from-indigo-500/10 to-purple-500/10',
    iconBg: 'bg-indigo-500 text-white',
    border: 'border-indigo-200/50 dark:border-indigo-800/40',
    accentText: 'text-indigo-600 dark:text-indigo-400'
  },
  violet: {
    bg: 'from-violet-500/10 to-fuchsia-500/10',
    iconBg: 'bg-violet-500 text-white',
    border: 'border-violet-200/50 dark:border-violet-800/40',
    accentText: 'text-violet-600 dark:text-violet-400'
  },
  cyan: {
    bg: 'from-cyan-500/10 to-sky-500/10',
    iconBg: 'bg-cyan-500 text-white',
    border: 'border-cyan-200/50 dark:border-cyan-800/40',
    accentText: 'text-cyan-600 dark:text-cyan-400'
  }
};

export default function StatCard({
  title,
  value,
  subtext,
  icon: Icon,
  color = 'blue',
  badge
}) {
  const scheme = colorStyles[color] || colorStyles.blue;

  return (
    <motion.div
      whileHover={{ y: -3, transition: { duration: 0.2 } }}
      className={`relative overflow-hidden rounded-2xl p-5 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border ${scheme.border} shadow-lg shadow-slate-900/5 transition-all`}
    >
      <div className={`absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-gradient-to-br ${scheme.bg} blur-2xl pointer-events-none`} />

      <div className="flex items-start justify-between relative z-10">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <h3 className="text-2xl font-black text-slate-800 dark:text-white mt-1 tracking-tight">
            {value}
          </h3>
          {subtext && (
            <p className="text-xs font-medium text-slate-400 dark:text-slate-500 mt-1">
              {subtext}
            </p>
          )}
        </div>

        <div className={`w-12 h-12 rounded-2xl ${scheme.iconBg} flex items-center justify-center shadow-lg shadow-slate-900/10 flex-shrink-0`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>

      {badge && (
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/60 flex items-center justify-between text-xs">
          <span className="text-slate-500 dark:text-slate-400">{badge.label}</span>
          <span className={`font-bold ${scheme.accentText}`}>{badge.value}</span>
        </div>
      )}
    </motion.div>
  );
}
