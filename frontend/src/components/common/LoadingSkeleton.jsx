import React from 'react';

export default function LoadingSkeleton({ count = 4, type = 'card' }) {
  if (type === 'table') {
    return (
      <div className="w-full space-y-3 animate-pulse">
        <div className="h-10 bg-slate-200 dark:bg-slate-800 rounded-xl w-full" />
        {[...Array(count)].map((_, i) => (
          <div key={i} className="h-14 bg-slate-100 dark:bg-slate-800/60 rounded-xl w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
      {[...Array(count)].map((_, i) => (
        <div
          key={i}
          className="h-32 rounded-2xl bg-slate-200/80 dark:bg-slate-800/60 border border-slate-200/50 dark:border-slate-700/40 p-5 flex flex-col justify-between"
        >
          <div className="h-4 bg-slate-300 dark:bg-slate-700 rounded-md w-2/5" />
          <div className="h-8 bg-slate-300 dark:bg-slate-700 rounded-lg w-3/5" />
          <div className="h-3 bg-slate-300 dark:bg-slate-700 rounded-md w-4/5" />
        </div>
      ))}
    </div>
  );
}
