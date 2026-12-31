import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Users,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Banknote,
  Clock,
  TrendingUp,
  Percent,
  RefreshCw,
  Fingerprint,
  UserPlus,
  ArrowUpRight
} from 'lucide-react';
import { Link } from 'react-router-dom';
import StatCard from '../components/common/StatCard';
import AttendanceChart from '../components/charts/AttendanceChart';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import { useSocket } from '../context/SocketContext';
import api from '../services/api';
import toast from 'react-hot-toast';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { lastAttendance, isConnected } = useSocket();

  const fetchDashboardData = async (showToast = false) => {
    try {
      if (showToast) setRefreshing(true);
      const res = await api.get('/dashboard/summary');
      if (res.data.success) {
        setData(res.data.data);
        if (showToast) toast.success('Dashboard synced with latest biometric records');
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // When a new attendance event arrives via Socket.IO, refresh dashboard silently
  useEffect(() => {
    if (lastAttendance) {
      fetchDashboardData(false);
    }
  }, [lastAttendance]);

  if (loading) {
    return (
      <div className="space-y-6">
        <LoadingSkeleton count={7} type="card" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-80 rounded-2xl bg-stone-200 dark:bg-stone-800 animate-pulse" />
          <div className="h-80 rounded-2xl bg-stone-200 dark:bg-stone-800 animate-pulse" />
        </div>
      </div>
    );
  }

  const { cards, charts, recentAttendance } = data || {};
  const curr = cards?.currency || '₹';

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6 pb-12"
    >
      {/* Top Juicy Hut Shopfront Hero & Quick Controls */}
      <div className="flex flex-col lg:flex-row items-start lg:items-end justify-between gap-4 sm:gap-5 p-4 sm:p-8 min-h-[190px] sm:min-h-[250px] rounded-2xl sm:rounded-3xl bg-stone-950 text-white shadow-xl shadow-black/40 relative overflow-hidden border border-amber-400/35 group">
        {/* Real Shop Front Photo - Clear & Vivid with smooth zoom on hover */}
        <div
          className="absolute inset-0 bg-cover bg-center opacity-95 group-hover:scale-105 transition-transform duration-1000 ease-out pointer-events-none"
          style={{ backgroundImage: "url('/assets/juicy-hut-shopfront.jpg')" }}
        />
        {/* Subtle warm charcoal gradient only on left & bottom so shop lights and signboard stay bright & clear */}
        <div className="absolute inset-0 bg-gradient-to-t from-stone-950/90 via-stone-950/40 to-stone-950/15 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-r from-stone-950/85 via-stone-950/35 to-transparent pointer-events-none" />

        <div className="relative z-10 flex items-center gap-3 sm:gap-4">
          <motion.div
            whileHover={{ rotate: 6, scale: 1.05 }}
            transition={{ type: 'spring', stiffness: 300 }}
            className="flex w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-white p-0.5 sm:p-1 shadow-xl ring-2 sm:ring-4 ring-amber-400/60 overflow-hidden flex-shrink-0"
          >
            <img
              src="/assets/juicy-hut-logo.png"
              alt="Juicy Hut"
              className="w-full h-full object-contain rounded-full"
            />
          </motion.div>
          <div>
            <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full bg-stone-950/75 backdrop-blur-md text-[10px] sm:text-xs font-semibold text-amber-300 mb-1.5 sm:mb-2 border border-amber-400/40 shadow-md">
              <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-emerald-400 animate-pulse" />
              Juicy Hut • Fight with taste
            </div>
            <h2 className="font-display text-2xl sm:text-4xl lg:text-5xl font-bold tracking-wide text-white drop-shadow-md leading-tight">
              Staff Attendance & Payroll Center
            </h2>
            <p className="text-[11px] sm:text-xs text-stone-200 max-w-xl mt-0.5 sm:mt-1 drop-shadow">
              Live ESP32 biometric check-in/out sync, automated shift tracking, and monthly payroll.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 relative z-10">
          {/* Signature Shake Mini Card */}
          <div className="hidden xl:flex items-center gap-2.5 pr-3 pl-1.5 py-1.5 rounded-2xl bg-stone-950/75 backdrop-blur-md border border-amber-400/30 shadow-lg">
            <img
              src="/assets/juicy-hut-shake.jpg"
              alt="Juicy Hut Shake"
              className="w-10 h-10 rounded-xl object-cover border border-amber-400/50"
            />
            <div className="text-[11px]">
              <p className="font-bold text-amber-300">Juicy Hut</p>
              <p className="text-stone-200">Store Active</p>
            </div>
          </div>

          <button
            onClick={() => fetchDashboardData(true)}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-stone-950/75 hover:bg-stone-900/90 backdrop-blur-md text-xs font-semibold text-white border border-white/25 transition-all active:scale-95 disabled:opacity-50 shadow-lg"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Syncing...' : 'Sync Data'}</span>
          </button>

          <Link
            to="/enrollment"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-stone-950 hover:from-amber-300 hover:to-orange-400 text-xs font-bold shadow-lg transition-all active:scale-95"
          >
            <Fingerprint className="w-4 h-4" />
            <span>Enroll Fingerprint</span>
          </Link>
        </div>
      </div>

      {/* 7 Required Glassmorphic Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          title="Total Employees"
          value={cards?.totalEmployees || 0}
          subtext="Active registered staff"
          icon={Users}
          color="blue"
          badge={{ label: 'Status', value: '100% active' }}
        />
        <StatCard
          title="Present Today"
          value={cards?.presentToday || 0}
          subtext="On-time + verified punches"
          icon={CheckCircle2}
          color="emerald"
          badge={{ label: 'On Shift', value: `${cards?.presentToday || 0} staff` }}
        />
        <StatCard
          title="Absent Today"
          value={cards?.absentToday || 0}
          subtext="No check-in recorded"
          icon={XCircle}
          color="rose"
          badge={{ label: 'Unattended', value: `${cards?.absentToday || 0} staff` }}
        />
        <StatCard
          title="Late Employees"
          value={cards?.lateToday || 0}
          subtext="Punched after start time"
          icon={AlertTriangle}
          color="amber"
          badge={{ label: 'Tolerance', value: '15m grace' }}
        />
      </div>

      {/* Daily Attendance Trend (Stacked Bar Chart) */}
      <div className="glass-card rounded-3xl p-6 bg-white/90 dark:bg-stone-900/85 backdrop-blur-xl border border-stone-200/80 dark:border-stone-800 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-stone-800 dark:text-white">
                Daily Attendance Trend
              </h3>
              <p className="text-xs text-stone-400">
                Punches over the past 7 days (Present, Late, Half Day, Absent)
              </p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-300 border border-amber-200/50 dark:border-amber-700/40">
              Last 7 Days
            </span>
          </div>

          <AttendanceChart dailyData={charts?.dailyTrend || []} />
      </div>

      {/* Lower Row: Recent Attendance Feed */}
      <div className="glass-card rounded-3xl p-6 bg-white/90 dark:bg-stone-900/85 backdrop-blur-xl border border-stone-200/80 dark:border-stone-800 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </span>
              <div>
                <h3 className="text-base font-bold text-stone-800 dark:text-white">
                  Live Attendance Feed
                </h3>
                <p className="text-xs text-stone-400">Realtime punches streamed from ESP32</p>
              </div>
            </div>

            <Link
              to="/attendance"
              className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline"
            >
              View Full Log
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 dark:bg-stone-800/60 text-stone-500 font-semibold rounded-xl">
                <tr>
                  <th className="px-4 py-3 rounded-l-xl">Employee</th>
                  <th className="px-4 py-3">Check In</th>
                  <th className="px-4 py-3">Check Out</th>
                  <th className="px-4 py-3">Working Hours</th>
                  <th className="px-4 py-3 rounded-r-xl">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                {recentAttendance && recentAttendance.length > 0 ? (
                  recentAttendance.map((rec) => (
                    <tr key={rec.id} className="hover:bg-stone-50/60 dark:hover:bg-stone-800/40 transition-colors">
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-stone-800 dark:text-white">
                          {rec.employees?.name || 'Staff Member'}
                        </div>
                        <div className="text-[11px] text-stone-400 font-mono">
                          {rec.employee_id}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-stone-700 dark:text-stone-200">
                        {rec.check_in ? new Date(rec.check_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-stone-700 dark:text-stone-200">
                        {rec.check_out ? new Date(rec.check_out).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-amber-600 dark:text-amber-400">
                        {rec.working_hours ? `${rec.working_hours}h` : '-'}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          rec.status === 'Present'
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                            : rec.status === 'Late'
                            ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400'
                            : rec.status === 'Half Day'
                            ? 'bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-400'
                            : 'bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-400'
                        }`}>
                          {rec.status}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="text-center py-8 text-stone-400 text-xs">
                      No attendance punches recorded yet today.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
      </div>
    </motion.div>
  );
}
