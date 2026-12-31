import React from 'react';
import Modal from '../common/Modal';
import { User, Phone, Mail, Building, Calendar, Fingerprint, Banknote, Clock, CheckCircle2, AlertTriangle } from 'lucide-react';

export default function EmployeeDetailModal({ isOpen, onClose, employee, recentAttendance = [] }) {
  if (!employee) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Employee Profile"
      maxWidth="max-w-3xl"
    >
      <div className="space-y-6">
        {/* Top Header Profile Banner */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-transparent border border-amber-200/40 dark:border-amber-800/40">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-600 to-orange-600 text-white flex items-center justify-center font-black text-2xl shadow-lg shadow-amber-500/25">
              {employee.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-bold text-stone-800 dark:text-white">
                  {employee.name}
                </h3>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  employee.status === 'active'
                    ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                    : 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400'
                }`}>
                  {employee.status}
                </span>
              </div>
              <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 mt-0.5">
                ID: {employee.employee_id}
              </p>
              <p className="text-xs text-stone-400 mt-1">
                Joined: {new Date(employee.joining_date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <p className="text-[11px] font-semibold uppercase text-stone-400">Compensation</p>
            <p className="text-lg font-black text-stone-800 dark:text-white">
              {employee.salary_type === 'monthly' ? `₹${Number(employee.monthly_salary).toLocaleString()} / mo` : `₹${Number(employee.daily_salary).toLocaleString()} / day`}
            </p>
            <p className="text-xs font-medium text-stone-500 capitalize">
              {employee.salary_type} Wage Structure
            </p>
          </div>
        </div>

        {/* Detailed Info Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-stone-50 dark:bg-stone-800/40 border border-stone-200/60 dark:border-stone-700/40 space-y-1">
            <span className="flex items-center gap-1.5 text-xs text-stone-400 font-medium">
              <Phone className="w-3.5 h-3.5" /> Phone
            </span>
            <p className="text-sm font-semibold text-stone-800 dark:text-white">
              {employee.phone || 'Not provided'}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-stone-50 dark:bg-stone-800/40 border border-stone-200/60 dark:border-stone-700/40 space-y-1">
            <span className="flex items-center gap-1.5 text-xs text-stone-400 font-medium">
              <Mail className="w-3.5 h-3.5" /> Email
            </span>
            <p className="text-sm font-semibold text-stone-800 dark:text-white truncate">
              {employee.email || 'Not provided'}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-stone-50 dark:bg-stone-800/40 border border-stone-200/60 dark:border-stone-700/40 space-y-1">
            <span className="flex items-center gap-1.5 text-xs text-stone-400 font-medium">
              <Fingerprint className="w-3.5 h-3.5 text-amber-500" /> Biometric Slot
            </span>
            <p className="text-sm font-bold text-amber-600 dark:text-amber-400">
              {employee.fingerprint_id ? `Sensor Slot #${employee.fingerprint_id}` : 'Unregistered'}
            </p>
          </div>
        </div>

        {/* Recent Attendance Logs */}
        <div>
          <h4 className="text-sm font-bold text-stone-800 dark:text-white mb-3 flex items-center justify-between">
            <span>Recent Attendance Records</span>
            <span className="text-xs font-normal text-stone-400">Last 10 entries</span>
          </h4>

          {recentAttendance.length === 0 ? (
            <p className="text-xs text-stone-400 py-4 text-center">No attendance punches recorded yet.</p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-stone-200/60 dark:border-stone-700/60">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 dark:bg-stone-800/80 text-stone-500 border-b border-stone-200/60 dark:border-stone-700/60">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold">Date</th>
                    <th className="px-3 py-2.5 font-semibold">Check In</th>
                    <th className="px-3 py-2.5 font-semibold">Check Out</th>
                    <th className="px-3 py-2.5 font-semibold">Hours</th>
                    <th className="px-3 py-2.5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                  {recentAttendance.map((rec) => (
                    <tr key={rec.id} className="hover:bg-stone-50/50 dark:hover:bg-stone-800/30">
                      <td className="px-3 py-2.5 font-medium">{rec.date}</td>
                      <td className="px-3 py-2.5 text-stone-600 dark:text-stone-300">
                        {rec.check_in ? new Date(rec.check_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                      </td>
                      <td className="px-3 py-2.5 text-stone-600 dark:text-stone-300">
                        {rec.check_out ? new Date(rec.check_out).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                      </td>
                      <td className="px-3 py-2.5 font-semibold">{rec.working_hours || 0}h</td>
                      <td className="px-3 py-2.5">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
