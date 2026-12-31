import React from 'react';
import { motion } from 'framer-motion';

const colorStyles = {
  amber: {
    bg: 'from-amber-500/15 to-orange-500/15',
    iconBg: 'bg-gradient-to-br from-amber-500 to-orange-500 text-stone-950',
    border: 'border-amber-200/60 dark:border-amber-500/20',
    accentText: 'text-amber-600 dark:text-amber-400'
  },
  orange: {
    bg: 'from-orange-500/15 to-rose-500/15',
    iconBg: 'bg-gradient-to-br from-orange-500 to-rose-500 text-white',
    border: 'border-orange-200/60 dark:border-orange-500/20',
    accentText: 'text-orange-600 dark:text-orange-400'
  },
  emerald: {
    bg: 'from-emerald-500/15 to-teal-500/15',
    iconBg: 'bg-emerald-500 text-white',
    border: 'border-emerald-200/60 dark:border-emerald-500/20',
    accentText: 'text-emerald-600 dark:text-emerald-400'
  },
  rose: {
    bg: 'from-rose-500/15 to-red-500/15',
    iconBg: 'bg-rose-500 text-white',
    border: 'border-rose-200/60 dark:border-rose-500/20',
    accentText: 'text-rose-600 dark:text-rose-400'
  },
  pink: {
    bg: 'from-pink-500/15 to-rose-500/15',
    iconBg: 'bg-pink-500 text-white',
    border: 'border-pink-200/60 dark:border-pink-500/20',
    accentText: 'text-pink-600 dark:text-pink-400'
  },
  yellow: {
    bg: 'from-yellow-500/15 to-amber-500/15',
    iconBg: 'bg-yellow-500 text-stone-950',
    border: 'border-yellow-200/60 dark:border-yellow-500/20',
    accentText: 'text-yellow-600 dark:text-yellow-400'
  },
  // Map legacy color names cleanly to warm Juicy Hut palette (no blue!)
  blue: {
    bg: 'from-amber-500/15 to-orange-500/15',
    iconBg: 'bg-gradient-to-br from-amber-400 to-orange-500 text-stone-950',
    border: 'border-amber-200/60 dark:border-amber-500/20',
    accentText: 'text-amber-600 dark:text-amber-400'
  },
  cyan: {
    bg: 'from-orange-500/15 to-amber-500/15',
    iconBg: 'bg-gradient-to-br from-orange-500 to-amber-500 text-white',
    border: 'border-orange-200/60 dark:border-orange-500/20',
    accentText: 'text-orange-600 dark:text-orange-400'
  },
  indigo: {
    bg: 'from-yellow-500/15 to-orange-500/15',
    iconBg: 'bg-gradient-to-br from-yellow-400 to-amber-500 text-stone-950',
    border: 'border-yellow-200/60 dark:border-yellow-500/20',
    accentText: 'text-yellow-600 dark:text-yellow-400'
  },
  violet: {
    bg: 'from-pink-500/15 to-rose-500/15',
    iconBg: 'bg-gradient-to-br from-pink-500 to-rose-500 text-white',
    border: 'border-pink-200/60 dark:border-pink-500/20',
    accentText: 'text-pink-600 dark:text-pink-400'
  }
};

export default function StatCard({
  title,
  value,
  subtext,
  icon: Icon,
  color = 'amber',
  badge
}) {
  const scheme = colorStyles[color] || colorStyles.amber;

  return (
    <motion.div
      whileHover={{ y: -4, transition: { duration: 0.22, ease: 'easeOut' } }}
      className={`relative overflow-hidden rounded-2xl p-3.5 sm:p-5 bg-white/90 dark:bg-stone-900/85 backdrop-blur-xl border ${scheme.border} shadow-lg shadow-black/10 transition-all`}
    >
      <div className={`absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-gradient-to-br ${scheme.bg} blur-2xl pointer-events-none`} />

      <div className="flex items-start justify-between gap-2 relative z-10">
        <div className="min-w-0">
          <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 truncate">
            {title}
          </p>
          <h3 className="text-lg sm:text-2xl font-black text-stone-800 dark:text-white mt-0.5 sm:mt-1 tracking-tight truncate">
            {value}
          </h3>
          {subtext && (
            <p className="text-[10px] sm:text-xs font-medium text-stone-400 dark:text-stone-500 mt-0.5 sm:mt-1 line-clamp-1">
              {subtext}
            </p>
          )}
        </div>

        <div className={`w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl ${scheme.iconBg} flex items-center justify-center shadow-lg shadow-black/15 flex-shrink-0`}>
          <Icon className="w-4 h-4 sm:w-6 sm:h-6" />
        </div>
      </div>

      {badge && (
        <div className="mt-2.5 sm:mt-3 pt-2.5 sm:pt-3 border-t border-stone-100 dark:border-stone-800/70 flex items-center justify-between text-[10px] sm:text-xs gap-1">
          <span className="text-stone-500 dark:text-stone-400 truncate">{badge.label}</span>
          <span className={`font-bold ${scheme.accentText} flex-shrink-0`}>{badge.value}</span>
        </div>
      )}
    </motion.div>
  );
}
