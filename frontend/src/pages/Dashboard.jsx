import React, { useState, useEffect } from 'react';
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
import PayrollDonutChart from '../components/charts/PayrollDonutChart';
import DepartmentChart from '../components/charts/DepartmentChart';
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
          <div className="lg:col-span-2 h-80 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          <div className="h-80 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
        </div>
      </div>
    );
  }

  const { cards, charts, recentAttendance } = data || {};
  const curr = cards?.currency || '₹';

  return (
    <div className="space-y-6 pb-12">
      {/* Top Banner & Quick Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 text-white shadow-xl shadow-blue-600/20 relative overflow-hidden">
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-xs font-semibold text-blue-100 mb-2 border border-white/20">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Live Biometric Automation Engine
          </div>
          <h2 className="text-2xl font-black tracking-tight">
            Industrial Attendance & Payroll Center
          </h2>
          <p className="text-xs text-blue-100 max-w-xl mt-1">
            Automating shifts, real-time ESP32 punch sync, wage calculations, and compliance reports.
          </p>
        </div>

        <div className="flex items-center gap-3 relative z-10">
          <button
            onClick={() => fetchDashboardData(true)}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-md text-xs font-semibold text-white border border-white/20 transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Syncing...' : 'Sync Data'}</span>
          </button>

          <Link
            to="/enrollment"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-blue-600 hover:bg-blue-50 text-xs font-bold shadow-lg transition-all"
          >
            <Fingerprint className="w-4 h-4" />
            <span>Enroll Fingerprint</span>
          </Link>
        </div>

        {/* Ambient background decoration */}
        <div className="absolute right-0 top-0 bottom-0 w-80 bg-white/5 transform skew-x-12 pointer-events-none" />
      </div>

      {/* 7 Required Glassmorphic Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
        <StatCard
          title="Attendance Rate"
          value={`${cards?.attendancePercentage || 0}%`}
          subtext="Today's workforce presence"
          icon={Percent}
          color="cyan"
          badge={{ label: 'Target', value: '95% standard' }}
        />
        <StatCard
          title="Salary This Month"
          value={`${curr}${(cards?.totalSalaryThisMonth || 0).toLocaleString()}`}
          subtext="Calculated monthly liability"
          icon={Banknote}
          color="indigo"
          badge={{ label: 'Model', value: 'Daily + Monthly' }}
        />
        <StatCard
          title="Pending Salary"
          value={`${curr}${(cards?.pendingSalary || 0).toLocaleString()}`}
          subtext="Awaiting disbursement"
          icon={Clock}
          color="violet"
          badge={{ label: 'Paid', value: `${curr}${(cards?.paidSalary || 0).toLocaleString()}` }}
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Daily Attendance Trend (Stacked Bar Chart) */}
        <div className="lg:col-span-2 glass-card rounded-3xl p-6 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-800 dark:text-white">
                Daily Attendance Trend
              </h3>
              <p className="text-xs text-slate-400">
                Punches over the past 7 days (Present, Late, Half Day, Absent)
              </p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-300">
              Last 7 Days
            </span>
          </div>

          <AttendanceChart dailyData={charts?.dailyTrend || []} />
        </div>

        {/* Monthly Payroll Donut Chart */}
        <div className="glass-card rounded-3xl p-6 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-800 dark:text-white">
              Payroll Analytics
            </h3>
            <p className="text-xs text-slate-400">
              Paid vs Pending salary disbursement this month
            </p>
          </div>

          <PayrollDonutChart
            paid={charts?.payrollSplit?.paid || 0}
            pending={charts?.payrollSplit?.pending || 0}
            currency={curr}
          />

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-center">
            <Link
              to="/payroll"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              <span>Manage & Download Payroll Payslips</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Lower Row: Recent Attendance Feed & Department Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Realtime Attendance Table */}
        <div className="lg:col-span-2 glass-card rounded-3xl p-6 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </span>
              <div>
                <h3 className="text-base font-bold text-slate-800 dark:text-white">
                  Live Attendance Feed
                </h3>
                <p className="text-xs text-slate-400">Realtime punches streamed from ESP32</p>
              </div>
            </div>

            <Link
              to="/attendance"
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              View Full Log
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 font-semibold rounded-xl">
                <tr>
                  <th className="px-4 py-3 rounded-l-xl">Employee</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Check In</th>
                  <th className="px-4 py-3">Check Out</th>
                  <th className="px-4 py-3">Working Hours</th>
                  <th className="px-4 py-3 rounded-r-xl">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {recentAttendance && recentAttendance.length > 0 ? (
                  recentAttendance.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-slate-800 dark:text-white">
                          {rec.employees?.name || 'Staff Member'}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          {rec.employee_id}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">
                        {rec.employees?.department || 'General'}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-slate-700 dark:text-slate-200">
                        {rec.check_in ? new Date(rec.check_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-slate-700 dark:text-slate-200">
                        {rec.check_out ? new Date(rec.check_out).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-blue-600 dark:text-blue-400">
                        {rec.working_hours ? `${rec.working_hours}h` : '-'}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          rec.status === 'Present'
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                            : rec.status === 'Late'
                            ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400'
                            : rec.status === 'Half Day'
                            ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400'
                            : 'bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-400'
                        }`}>
                          {rec.status}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="text-center py-8 text-slate-400 text-xs">
                      No attendance punches recorded yet today.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Department Distribution */}
        <div className="glass-card rounded-3xl p-6 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-800 dark:text-white">
              Staff by Department
            </h3>
            <p className="text-xs text-slate-400">Active workforce allocation</p>
          </div>

          <DepartmentChart distribution={charts?.departmentDistribution || {}} />

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-center">
            <Link
              to="/employees"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              <span>Manage Employee Directory</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
