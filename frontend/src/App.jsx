import React, { useState } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Toaster } from 'react-hot-toast';
import Sidebar from './components/common/Sidebar';
import Navbar from './components/common/Navbar';
import MobileBottomNav from './components/common/MobileBottomNav';
import Dashboard from './pages/Dashboard';
import Employees from './pages/Employees';
import Attendance from './pages/Attendance';
import Enrollment from './pages/Enrollment';
import Payroll from './pages/Payroll';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import Login from './pages/Login';
import { useAuth } from './context/AuthContext';
import { useTheme } from './context/ThemeContext';

const PAGE_TITLES = {
  '/': 'Juicy Hut • Attendance & Payroll Dashboard',
  '/employees': 'Juicy Hut • Employee Directory & Biometrics',
  '/attendance': 'Juicy Hut • Biometric Attendance Records',
  '/enrollment': 'Juicy Hut • Fingerprint Sensor Enrollment',
  '/payroll': 'Juicy Hut • Payroll & Salary Management',
  '/reports': 'Juicy Hut • Attendance & Payroll Reports',
  '/settings': 'Juicy Hut • System Settings & Hardware'
};

function ProtectedLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const location = useLocation();
  const title = PAGE_TITLES[location.pathname] || 'Juicy Hut • Attendance & Payroll';

  return (
    <div className="min-h-screen flex bg-stone-50 dark:bg-stone-950 text-stone-800 dark:text-stone-100 transition-colors duration-300 relative overflow-x-hidden">
      {/* Rich Juicy Hut Ambient Background (visible across all pages even when menu is closed) */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        {/* Subtle Shopfront Watermark Layer */}
        <div
          className="absolute inset-0 bg-cover bg-center opacity-[0.06] dark:opacity-[0.14] animate-ken-burns"
          style={{ backgroundImage: "url('/assets/juicy-hut-shopfront.jpg')" }}
        />
        {/* Warm Radial Vignette */}
        <div className="absolute inset-0 bg-gradient-to-br from-stone-50/90 via-amber-50/60 to-stone-100/90 dark:from-stone-950/90 dark:via-stone-950/80 dark:to-amber-950/40" />
        {/* Soft Glowing Orbs */}
        <div className="absolute -top-32 -right-32 w-[480px] h-[480px] rounded-full bg-amber-500/15 dark:bg-amber-500/10 blur-3xl" />
        <div className="absolute -bottom-32 -left-32 w-[480px] h-[480px] rounded-full bg-orange-500/10 dark:bg-rose-500/10 blur-3xl" />
      </div>

      {/* Sidebar Navigation */}
      <Sidebar
        isOpen={sidebarOpen}
        isCollapsed={sidebarCollapsed}
        onClose={() => setSidebarOpen(false)}
        onToggleCollapse={() => setSidebarCollapsed(prev => !prev)}
      />

      {/* Main Content Area */}
      <div className={`relative z-10 flex-1 flex flex-col min-w-0 transition-all duration-300 ease-in-out ${sidebarCollapsed ? 'lg:pl-0' : 'lg:pl-72'}`}>
        <Navbar
          onOpenSidebar={() => setSidebarOpen(true)}
          onToggleCollapse={() => setSidebarCollapsed(prev => !prev)}
          isCollapsed={sidebarCollapsed}
          title={title}
        />
        <main className="flex-1 p-3 sm:p-6 lg:p-8 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              <Routes location={location}>
                <Route path="/" element={<Dashboard />} />
                <Route path="/employees" element={<Employees />} />
                <Route path="/attendance" element={<Attendance />} />
                <Route path="/enrollment" element={<Enrollment />} />
                <Route path="/payroll" element={<Payroll />} />
                <Route path="/reports" element={<Reports />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav />
    </div>
  );
}

export default function App() {
  const { isAuthenticated, loading } = useAuth();
  const { theme } = useTheme();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-950 text-white">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-semibold text-stone-400">Loading Biometric System...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: theme === 'dark' ? '#0f172a' : '#ffffff',
            color: theme === 'dark' ? '#f8fafc' : '#0f172a',
            border: theme === 'dark' ? '1px solid #334155' : '1px solid #e2e8f0',
            borderRadius: '16px',
            fontSize: '13px',
            fontWeight: 500,
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)'
          }
        }}
      />

      <Routes>
        <Route
          path="/login"
          element={isAuthenticated ? <Navigate to="/" replace /> : <Login />}
        />
        <Route
          path="/*"
          element={isAuthenticated ? <ProtectedLayout /> : <Navigate to="/login" replace />}
        />
      </Routes>
    </>
  );
}
