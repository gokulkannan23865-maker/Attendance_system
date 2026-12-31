import React, { useState, useEffect } from 'react';
import {
  CalendarCheck,
  Search,
  Filter,
  Download,
  Printer,
  PlusCircle,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Fingerprint,
  RefreshCw
} from 'lucide-react';
import ManualAttendanceModal from '../components/attendance/ManualAttendanceModal';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import { useSocket } from '../context/SocketContext';
import api from '../services/api';
import * as XLSX from 'xlsx';
import toast from 'react-hot-toast';

export default function Attendance() {
  const [attendance, setAttendance] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterDate, setFilterDate] = useState(new Date().toISOString().split('T')[0]);
  const [filterDepartment, setFilterDepartment] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const { lastAttendance, isConnected } = useSocket();

  const fetchAttendance = async () => {
    try {
      setLoading(true);
      const params = {
        ...(filterDate && { date: filterDate }),
        ...(filterStatus && { status: filterStatus }),
        ...(filterDepartment && { department: filterDepartment })
      };

      const [attRes, empRes] = await Promise.all([
        api.get('/attendance/history', { params }),
        api.get('/employees')
      ]);

      if (attRes.data.success) {
        setAttendance(attRes.data.data);
      }
      if (empRes.data.success) {
        setEmployees(empRes.data.data);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load attendance records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendance();
  }, [filterDate, filterStatus, filterDepartment]);

  // Realtime updates
  useEffect(() => {
    if (lastAttendance) {
      fetchAttendance();
    }
  }, [lastAttendance]);

  const handleExportExcel = () => {
    try {
      if (attendance.length === 0) {
        toast.error('No records to export');
        return;
      }

      const rows = attendance.map(r => ({
        'Date': r.date,
        'Employee ID': r.employee_id,
        'Employee Name': r.employees?.name || 'N/A',
        'Check In Time': r.check_in ? new Date(r.check_in).toLocaleTimeString() : '-',
        'Check Out Time': r.check_out ? new Date(r.check_out).toLocaleTimeString() : '-',
        'Working Hours': r.working_hours || 0,
        'Attendance Status': r.status,
        'Late Arrival': r.is_late ? 'YES' : 'NO',
        'Verification Method': r.method,
        'Remarks': r.remarks || ''
      }));

      const worksheet = XLSX.utils.json_to_sheet(rows);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Attendance Records');
      XLSX.writeFile(workbook, `Attendance_Report_${filterDate || 'All'}.xlsx`);

      toast.success('Excel spreadsheet exported successfully!');
    } catch (err) {
      toast.error('Failed to export Excel');
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-black text-stone-800 dark:text-white tracking-tight">
              Biometric Attendance Monitor
            </h2>
            <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live Feed
            </span>
          </div>
          <p className="text-xs text-stone-400 mt-0.5">
            Realtime employee check-in & check-out logs with automated working-hour computations
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExportExcel}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs text-stone-700 dark:text-stone-200 bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-700/60 transition-all shadow-sm"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            <span>Export Excel</span>
          </button>

          <button
            onClick={() => setIsManualModalOpen(true)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs text-stone-950 bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 shadow-lg shadow-amber-500/25 transition-all active:scale-95"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Manual Override</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="glass-card rounded-2xl p-4 bg-white/80 dark:bg-stone-900/80 backdrop-blur-xl border border-stone-200/80 dark:border-stone-800 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Date Picker */}
          <div>
            <label className="block text-[11px] font-semibold text-stone-500 dark:text-stone-400 mb-1">
              Select Date:
            </label>
            <input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-xs bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-[11px] font-semibold text-stone-500 dark:text-stone-400 mb-1">
              Attendance Status:
            </label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-xs bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="">All Statuses</option>
              <option value="Present">Present</option>
              <option value="Late">Late Arrival</option>
              <option value="Half Day">Half Day</option>
              <option value="Absent">Absent</option>
            </select>
          </div>
        </div>
      </div>

      {/* Attendance Table */}
      <div className="glass-card rounded-3xl overflow-hidden bg-white/80 dark:bg-stone-900/80 backdrop-blur-xl border border-stone-200/80 dark:border-stone-800 shadow-sm">
        {loading ? (
          <div className="p-6">
            <LoadingSkeleton count={6} type="table" />
          </div>
        ) : attendance.length === 0 ? (
          <div className="text-center py-16 px-4">
            <CalendarCheck className="w-12 h-12 text-stone-300 dark:text-stone-700 mx-auto mb-3" />
            <h4 className="text-sm font-bold text-stone-700 dark:text-stone-200">No attendance punches recorded</h4>
            <p className="text-xs text-stone-400 mt-1">There are no records for the selected date and filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 dark:bg-stone-800/60 text-stone-500 font-semibold border-b border-stone-200/80 dark:border-stone-800">
                <tr>
                  <th className="px-5 py-3.5">Employee</th>
                  <th className="px-5 py-3.5">Check In</th>
                  <th className="px-5 py-3.5">Check Out</th>
                  <th className="px-5 py-3.5">Working Hours</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Method</th>
                  <th className="px-5 py-3.5">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                {attendance.map((rec) => (
                  <tr key={rec.id} className="hover:bg-stone-50/60 dark:hover:bg-stone-800/40 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="font-bold text-stone-800 dark:text-white">
                        {rec.employees?.name || 'Staff Member'}
                      </div>
                      <div className="text-[11px] text-stone-400 font-mono">
                        {rec.employee_id}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      {rec.check_in ? (
                        <div>
                          <div className="font-semibold text-stone-800 dark:text-stone-200">
                            {new Date(rec.check_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                          {rec.is_late && (
                            <span className="text-[10px] text-amber-500 font-bold uppercase">Late</span>
                          )}
                        </div>
                      ) : (
                        <span className="text-stone-400">-</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      {rec.check_out ? (
                        <div>
                          <div className="font-semibold text-stone-800 dark:text-stone-200">
                            {new Date(rec.check_out).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                          {rec.is_early_leave && (
                            <span className="text-[10px] text-amber-500 font-bold uppercase">Early Leave</span>
                          )}
                        </div>
                      ) : (
                        <span className="text-stone-400 italic">In Progress</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="font-black text-amber-600 dark:text-amber-400 text-sm">
                        {rec.working_hours ? `${rec.working_hours}h` : '-'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        rec.status === 'Present'
                          ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                          : rec.status === 'Late'
                          ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400'
                          : rec.status === 'Half Day'
                          ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400'
                          : 'bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-400'
                      }`}>
                        {rec.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-500 capitalize">
                        {rec.method === 'biometric' ? <Fingerprint className="w-3.5 h-3.5 text-amber-500" /> : <Clock className="w-3.5 h-3.5 text-stone-400" />}
                        {rec.method}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-stone-500 dark:text-stone-400 text-[11px] max-w-[200px] truncate">
                      {rec.remarks || '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Manual Attendance Modal */}
      <ManualAttendanceModal
        isOpen={isManualModalOpen}
        onClose={() => setIsManualModalOpen(false)}
        onSaved={fetchAttendance}
        employees={employees}
      />
    </div>
  );
}
