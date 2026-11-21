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
        'Department': r.employees?.department || 'N/A',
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
            <h2 className="text-2xl font-black text-slate-800 dark:text-white tracking-tight">
              Biometric Attendance Monitor
            </h2>
            <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live Feed
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Realtime employee check-in & check-out logs with automated working-hour computations
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExportExcel}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/60 transition-all shadow-sm"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            <span>Export Excel</span>
          </button>

          <button
            onClick={() => setIsManualModalOpen(true)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs text-white bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-600/30 transition-all active:scale-95"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Manual Override</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="glass-card rounded-2xl p-4 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Date Picker */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Select Date:
            </label>
            <input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Department Filter */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Department:
            </label>
            <select
              value={filterDepartment}
              onChange={(e) => setFilterDepartment(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Departments</option>
              <option value="Production">Production</option>
              <option value="Quality Assurance">Quality Assurance</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Logistics">Logistics</option>
              <option value="Administration">Administration</option>
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Attendance Status:
            </label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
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
      <div className="glass-card rounded-3xl overflow-hidden bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
        {loading ? (
          <div className="p-6">
            <LoadingSkeleton count={6} type="table" />
          </div>
        ) : attendance.length === 0 ? (
          <div className="text-center py-16 px-4">
            <CalendarCheck className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
            <h4 className="text-sm font-bold text-slate-700 dark:text-slate-200">No attendance punches recorded</h4>
            <p className="text-xs text-slate-400 mt-1">There are no records for the selected date and filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 font-semibold border-b border-slate-200/80 dark:border-slate-800">
                <tr>
                  <th className="px-5 py-3.5">Employee</th>
                  <th className="px-5 py-3.5">Department</th>
                  <th className="px-5 py-3.5">Check In</th>
                  <th className="px-5 py-3.5">Check Out</th>
                  <th className="px-5 py-3.5">Working Hours</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Method</th>
                  <th className="px-5 py-3.5">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {attendance.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="font-bold text-slate-800 dark:text-white">
                        {rec.employees?.name || 'Staff Member'}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        {rec.employee_id}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300 font-medium">
                      {rec.employees?.department || '-'}
                    </td>
                    <td className="px-5 py-3.5">
                      {rec.check_in ? (
                        <div>
                          <div className="font-semibold text-slate-800 dark:text-slate-200">
                            {new Date(rec.check_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                          {rec.is_late && (
                            <span className="text-[10px] text-amber-500 font-bold uppercase">Late</span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      {rec.check_out ? (
                        <div>
                          <div className="font-semibold text-slate-800 dark:text-slate-200">
                            {new Date(rec.check_out).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                          {rec.is_early_leave && (
                            <span className="text-[10px] text-blue-500 font-bold uppercase">Early Leave</span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">In Progress</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="font-black text-blue-600 dark:text-blue-400 text-sm">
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
                          ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400'
                          : 'bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-400'
                      }`}>
                        {rec.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 capitalize">
                        {rec.method === 'biometric' ? <Fingerprint className="w-3.5 h-3.5 text-blue-500" /> : <Clock className="w-3.5 h-3.5 text-slate-400" />}
                        {rec.method}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-slate-500 dark:text-slate-400 text-[11px] max-w-[200px] truncate">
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
