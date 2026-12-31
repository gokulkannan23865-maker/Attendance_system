import React, { useState, useEffect } from 'react';
import { Menu, Clock } from 'lucide-react';
import { useSocket } from '../../context/SocketContext';

export const Navbar = ({ onOpenSidebar, onToggleCollapse, isCollapsed, title }) => {
  const { isConnected } = useSocket();
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="sticky top-0 z-30 h-16 sm:h-20 bg-white/85 dark:bg-stone-900/85 backdrop-blur-xl border-b border-stone-200/70 dark:border-stone-800/70 px-3 sm:px-6 flex items-center justify-between gap-2">
      <div className="flex items-center gap-2.5 sm:gap-4 flex-1 min-w-0">
        <button
          onClick={onOpenSidebar}
          className="lg:hidden p-2 rounded-xl text-stone-500 dark:text-stone-300 hover:text-amber-500 hover:bg-stone-100 dark:hover:bg-stone-800 focus:outline-none flex-shrink-0"
          title="Open Menu"
        >
          <Menu className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>
        <button
          onClick={onToggleCollapse}
          className="hidden lg:flex p-2 rounded-xl text-stone-500 dark:text-stone-300 hover:text-amber-500 hover:bg-stone-100 dark:hover:bg-stone-800 focus:outline-none transition-colors flex-shrink-0"
          title={isCollapsed ? 'Show Menu' : 'Hide Menu'}
        >
          <Menu className="w-6 h-6" />
        </button>

        <div className="min-w-0">
          <h2 className="font-display text-lg sm:text-3xl font-bold text-stone-800 dark:text-white tracking-wide truncate leading-tight">
            {title}
          </h2>
          <div className="flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs text-stone-400 font-medium">
            <span className="text-amber-600 dark:text-amber-400 font-semibold">Juicy Hut</span>
            <span>•</span>
            <span className="flex items-center gap-1 truncate">
              <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-500 flex-shrink-0" />
              <span className="hidden sm:inline">
                {currentTime.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}{' '}
              </span>
              {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Device Status Indicator */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-stone-100 dark:bg-stone-800/80 border border-stone-200/50 dark:border-stone-700/50 text-xs font-medium text-stone-600 dark:text-stone-300">
          <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-500 ring-2 ring-emerald-500/20' : 'bg-rose-500 ring-2 ring-rose-500/20'}`} />
          <span className="hidden md:inline">{isConnected ? 'Server Live' : 'Disconnected'}</span>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
