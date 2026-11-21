import React, { useState, useEffect } from 'react';
import { Menu, Clock, PlayCircle, Fingerprint, Sparkles, RefreshCw } from 'lucide-react';
import { useSocket } from '../../context/SocketContext';
import api from '../../services/api';
import toast from 'react-hot-toast';

export const Navbar = ({ onOpenSidebar, title }) => {
  const { isConnected, deviceStatus } = useSocket();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isSimulating, setIsSimulating] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Quick biometric scan simulation for testing
  const handleQuickSimulate = async () => {
    try {
      setIsSimulating(true);
      // Pick random fingerprint ID between 1 and 5
      const randomFid = Math.floor(Math.random() * 5) + 1;
      const res = await api.post('/attendance/biometric', {
        fingerprint_id: randomFid
      });
      if (res.data.success) {
        toast.success(`Simulation: ${res.data.message}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Simulation error');
    } finally {
      setIsSimulating(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 h-20 bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border-b border-slate-200/60 dark:border-slate-800/60 px-6 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <button
          onClick={onOpenSidebar}
          className="lg:hidden p-2 rounded-xl text-slate-500 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-none"
        >
          <Menu className="w-6 h-6" />
        </button>

        <div>
          <h2 className="text-xl font-bold text-slate-800 dark:text-white tracking-tight">
            {title}
          </h2>
          <div className="flex items-center gap-2 text-xs text-slate-400 font-medium">
            <span>Admin Portal</span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-blue-500" />
              {currentTime.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
              {' '}{currentTime.toLocaleTimeString()}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Quick Simulation Trigger */}
        <button
          onClick={handleQuickSimulate}
          disabled={isSimulating}
          className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-blue-500/10 to-indigo-500/10 hover:from-blue-500/20 hover:to-indigo-500/20 text-blue-600 dark:text-blue-400 border border-blue-200/40 dark:border-blue-700/40 transition-all active:scale-95 disabled:opacity-50"
          title="Simulate a real fingerprint scan from employee ID 1-5"
        >
          <Fingerprint className={`w-4 h-4 ${isSimulating ? 'animate-pulse' : ''}`} />
          <span>{isSimulating ? 'Punching...' : 'Test Fingerprint Punch'}</span>
        </button>

        {/* Device Status Indicator */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800/80 border border-slate-200/50 dark:border-slate-700/50 text-xs font-medium text-slate-600 dark:text-slate-300">
          <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-500 ring-2 ring-emerald-500/20' : 'bg-rose-500 ring-2 ring-rose-500/20'}`} />
          <span className="hidden md:inline">{isConnected ? 'Server Live' : 'Disconnected'}</span>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
