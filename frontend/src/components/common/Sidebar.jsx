import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  Fingerprint,
  Banknote,
  BarChart3,
  Sliders,
  LogOut,
  Moon,
  Sun,
  Cpu,
  Wifi,
  ShieldCheck,
  X
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useSocket } from '../../context/SocketContext';

const navigation = [
  { name: 'Dashboard', to: '/', icon: LayoutDashboard },
  { name: 'Employees', to: '/employees', icon: Users },
  { name: 'Attendance', to: '/attendance', icon: CalendarCheck },
  { name: 'Enrollment', to: '/enrollment', icon: Fingerprint },
  { name: 'Payroll', to: '/payroll', icon: Banknote },
  { name: 'Reports', to: '/reports', icon: BarChart3 },
  { name: 'Settings', to: '/settings', icon: Sliders },
];

export default function Sidebar({ isOpen, isCollapsed, onClose, onToggleCollapse }) {
  const { admin, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { isConnected, deviceStatus } = useSocket();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-stone-900/60 backdrop-blur-sm lg:hidden transition-opacity"
        />
      )}

      {/* Sidebar container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-72 flex flex-col justify-between
          transition-transform duration-300 ease-in-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
          ${isCollapsed ? 'lg:-translate-x-full' : 'lg:translate-x-0'}
          bg-white/95 dark:bg-stone-900/95 backdrop-blur-xl border-r border-stone-200 dark:border-stone-800 shadow-2xl lg:shadow-none`}
      >
        {/* Top Header & Branding */}
        <div>
          <div className="flex items-center justify-between h-20 px-6 border-b border-stone-200/60 dark:border-stone-800/60">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-white border-2 border-amber-400/70 flex items-center justify-center shadow-md shadow-amber-500/20 overflow-hidden flex-shrink-0">
                <img
                  src="/assets/juicy-hut-logo.png"
                  alt="Juicy Hut"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <h1 className="font-display font-bold text-xl tracking-wider bg-gradient-to-r from-amber-600 to-orange-600 dark:from-amber-400 dark:to-yellow-300 bg-clip-text text-transparent leading-none">
                  JUICY HUT
                </h1>
                <p className="text-[10px] font-semibold text-stone-400 tracking-widest uppercase mt-1">
                  Fight with taste
                </p>
              </div>
            </div>

            {/* Mobile close button & Desktop hide button */}
            <button
              onClick={onClose}
              className="lg:hidden p-1.5 rounded-lg text-stone-400 hover:text-stone-600 hover:bg-stone-100 dark:hover:bg-stone-800"
              title="Close Menu"
            >
              <X className="w-5 h-5" />
            </button>
            <button
              onClick={onToggleCollapse}
              className="hidden lg:flex p-1.5 rounded-lg text-stone-400 hover:text-amber-500 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
              title="Hide Menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Device & Server Status Badge */}
          <div className="px-5 pt-4 pb-2">
            <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-stone-100/70 dark:bg-stone-800/60 border border-stone-200/50 dark:border-stone-700/50 text-xs">
              <div className="flex items-center gap-2">
                <span className={`relative flex h-2.5 w-2.5`}>
                  <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${deviceStatus.isOnline ? 'bg-emerald-400' : 'bg-amber-400'}`}></span>
                  <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${deviceStatus.isOnline ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
                </span>
                <span className="font-medium text-stone-600 dark:text-stone-300">
                  ESP32: {deviceStatus.isOnline ? 'Active' : 'Standby'}
                </span>
              </div>
              <div className="flex items-center gap-1 text-[11px] text-stone-400">
                <Wifi className="w-3.5 h-3.5" />
                <span>{isConnected ? 'Syncing' : 'Offline'}</span>
              </div>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="px-4 py-3 space-y-1.5">
            {navigation.map((item) => (
              <NavLink
                key={item.name}
                to={item.to}
                onClick={() => onClose && onClose()}
                className={({ isActive }) =>
                  `flex items-center gap-3.5 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 ${
                    isActive
                      ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-stone-950 shadow-lg shadow-amber-500/25 font-bold transtone-x-1'
                      : 'text-stone-600 dark:text-stone-300 hover:bg-amber-50 dark:hover:bg-stone-800/70 hover:text-amber-600 dark:hover:text-amber-400 hover:transtone-x-1'
                  }`
                }
              >
                <item.icon className="w-5 h-5 flex-shrink-0" />
                <span>{item.name}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Bottom Profile, Theme Toggle & Logout */}
        <div className="p-4 border-t border-stone-200/60 dark:border-stone-800/60 space-y-3">
          {/* Theme Toggle Button */}
          <button
            onClick={toggleTheme}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-stone-100 dark:bg-stone-800/60 text-stone-600 dark:text-stone-300 text-xs font-medium hover:bg-stone-200/60 dark:hover:bg-stone-700/60 transition-colors"
          >
            <span className="flex items-center gap-2">
              {theme === 'dark' ? <Moon className="w-4 h-4 text-orange-400" /> : <Sun className="w-4 h-4 text-amber-500" />}
              <span>{theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
            </span>
            <span className="text-[10px] uppercase font-semibold text-stone-400 tracking-wider">
              {theme}
            </span>
          </button>

          {/* Admin User Card */}
          <div className="flex items-center justify-between p-2 rounded-xl bg-stone-100/70 dark:bg-stone-800/50 border border-stone-200/50 dark:border-stone-700/50">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="w-9 h-9 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 flex items-center justify-center font-bold text-sm flex-shrink-0">
                {admin?.name ? admin.name.charAt(0).toUpperCase() : 'A'}
              </div>
              <div className="overflow-hidden">
                <p className="text-xs font-semibold text-stone-800 dark:text-stone-100 truncate">
                  {admin?.name || 'Administrator'}
                </p>
                <p className="text-[11px] text-stone-400 truncate">
                  {admin?.email || 'admin@system.com'}
                </p>
              </div>
            </div>

            <button
              onClick={handleLogout}
              title="Logout"
              className="p-2 text-stone-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors flex-shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
