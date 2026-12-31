import React, { useState, useEffect } from 'react';
import {
  Users,
  UserPlus,
  Search,
  Filter,
  MoreVertical,
  Edit2,
  Trash2,
  Eye,
  Fingerprint,
  ChevronLeft,
  ChevronRight,
  Building,
  DollarSign
} from 'lucide-react';
import EmployeeFormModal from '../components/employee/EmployeeFormModal';
import EmployeeDetailModal from '../components/employee/EmployeeDetailModal';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import api from '../services/api';
import toast from 'react-hot-toast';

const format12Hour = (time24 = '09:00') => {
  const [hStr = '09', mStr = '00'] = String(time24).split(':');
  let h = parseInt(hStr, 10);
  if (isNaN(h)) h = 9;
  const period = h >= 12 ? 'PM' : 'AM';
  let h12 = h % 12;
  if (h12 === 0) h12 = 12;
  return `${String(h12).padStart(2, '0')}:${String(parseInt(mStr, 10) || 0).padStart(2, '0')} ${period}`;
};

export default function Employees() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedSalaryType, setSelectedSalaryType] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });

  // Modals state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [detailEmployee, setDetailEmployee] = useState(null);
  const [recentAttendance, setRecentAttendance] = useState([]);

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit: 10,
        ...(search && { search }),
        ...(selectedDept && { department: selectedDept }),
        ...(selectedStatus && { status: selectedStatus }),
        ...(selectedSalaryType && { salary_type: selectedSalaryType })
      };

      const res = await api.get('/employees', { params });
      if (res.data.success) {
        setEmployees(res.data.data);
        setPagination(res.data.pagination);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load employees');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      fetchEmployees();
    }, 250);
    return () => clearTimeout(delayDebounce);
  }, [search, selectedDept, selectedStatus, selectedSalaryType, page]);

  const handleOpenAdd = () => {
    setSelectedEmployee(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (emp) => {
    setSelectedEmployee(emp);
    setIsFormOpen(true);
  };

  const handleOpenDetail = async (emp) => {
    try {
      const res = await api.get(`/employees/${emp.id}`);
      if (res.data.success) {
        setDetailEmployee(res.data.data);
        setRecentAttendance(res.data.recentAttendance || []);
        setIsDetailOpen(true);
      }
    } catch (err) {
      toast.error('Failed to load employee details');
    }
  };

  const handleDelete = async (emp) => {
    if (!window.confirm(`Are you sure you want to delete employee ${emp.name} (${emp.employee_id})?`)) {
      return;
    }

    try {
      const res = await api.delete(`/employees/${emp.id}`);
      if (res.data.success) {
        toast.success(res.data.message);
        fetchEmployees();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete employee');
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-stone-800 dark:text-white tracking-tight">
            Employee Directory
          </h2>
          <p className="text-xs text-stone-400 mt-0.5">
            Manage biometric profiles, shift timings, and compensation models
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs text-stone-950 bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 shadow-lg shadow-amber-500/25 transition-all active:scale-95"
        >
          <UserPlus className="w-4 h-4" />
          <span>Register Employee</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="glass-card rounded-2xl p-4 bg-white/80 dark:bg-stone-900/80 backdrop-blur-xl border border-stone-200/80 dark:border-stone-800 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Search Box */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-stone-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search by name, ID, phone..."
              className="w-full pl-9 pr-4 py-2 rounded-xl text-xs bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          {/* Salary Type Filter */}
          <select
            value={selectedSalaryType}
            onChange={(e) => { setSelectedSalaryType(e.target.value); setPage(1); }}
            className="w-full px-3 py-2 rounded-xl text-xs bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
          >
            <option value="">All Salary Models</option>
            <option value="monthly">Monthly Fixed Salary</option>
            <option value="daily">Daily Wage</option>
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => { setSelectedStatus(e.target.value); setPage(1); }}
            className="w-full px-3 py-2 rounded-xl text-xs bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
          >
            <option value="">All Statuses</option>
            <option value="active">Active Staff</option>
            <option value="inactive">Inactive Staff</option>
            <option value="terminated">Terminated</option>
          </select>
        </div>
      </div>

      {/* Employees Table */}
      <div className="glass-card rounded-3xl overflow-hidden bg-white/80 dark:bg-stone-900/80 backdrop-blur-xl border border-stone-200/80 dark:border-stone-800 shadow-sm">
        {loading ? (
          <div className="p-6">
            <LoadingSkeleton count={6} type="table" />
          </div>
        ) : employees.length === 0 ? (
          <div className="text-center py-16 px-4">
            <Users className="w-12 h-12 text-stone-300 dark:text-stone-700 mx-auto mb-3" />
            <h4 className="text-sm font-bold text-stone-700 dark:text-stone-200">No employees match criteria</h4>
            <p className="text-xs text-stone-400 mt-1">Try modifying your search or add a new employee profile.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 dark:bg-stone-800/60 text-stone-500 font-semibold border-b border-stone-200/80 dark:border-stone-800">
                <tr>
                  <th className="px-4 sm:px-5 py-3.5">Employee</th>
                  <th className="px-4 sm:px-5 py-3.5">Phone</th>
                  <th className="px-4 sm:px-5 py-3.5">Shift Time</th>
                  <th className="px-4 sm:px-5 py-3.5">Sensor Slot</th>
                  <th className="px-4 sm:px-5 py-3.5">Salary Model</th>
                  <th className="px-4 sm:px-5 py-3.5">Work Type</th>
                  <th className="px-4 sm:px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                {employees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-stone-50/60 dark:hover:bg-stone-800/40 transition-colors">
                    <td className="px-4 sm:px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-300 flex items-center justify-center font-bold text-xs flex-shrink-0">
                          {emp.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-bold text-stone-800 dark:text-white">
                            {emp.name}
                          </div>
                          <div className="text-[11px] text-stone-400 font-mono">
                            {emp.employee_id}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 sm:px-5 py-3.5 text-stone-600 dark:text-stone-300">
                      <div>{emp.phone || '-'}</div>
                    </td>
                    <td className="px-4 sm:px-5 py-3.5 font-medium text-stone-700 dark:text-stone-200">
                      <div className="text-xs font-semibold font-mono text-amber-600 dark:text-amber-400">
                        {format12Hour(emp.entry_time || '09:00')} - {format12Hour(emp.exit_time || '18:00')}
                      </div>
                    </td>
                    <td className="px-4 sm:px-5 py-3.5">
                      {emp.fingerprint_id ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-200/50 dark:border-amber-800/40">
                          <Fingerprint className="w-3.5 h-3.5" />
                          Slot #{emp.fingerprint_id}
                        </span>
                      ) : (
                        <span className="text-stone-400 text-[11px] italic">Not assigned</span>
                      )}
                    </td>
                    <td className="px-4 sm:px-5 py-3.5">
                      <div className="font-bold text-stone-800 dark:text-white">
                        {emp.salary_type === 'monthly' ? `₹${Number(emp.monthly_salary).toLocaleString()}/mo` : `₹${Number(emp.daily_salary).toLocaleString()}/day`}
                      </div>
                      <div className="text-[10px] text-stone-400 uppercase font-semibold">
                        {emp.salary_type}
                      </div>
                    </td>
                    <td className="px-4 sm:px-5 py-3.5">
                      <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        emp.work_type === 'part_time'
                          ? 'bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-400'
                          : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                      }`}>
                        {emp.work_type === 'part_time' ? 'Part Time' : 'Full Time'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenDetail(emp)}
                          title="View Profile"
                          className="p-1.5 rounded-lg text-stone-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(emp)}
                          title="Edit Employee"
                          className="p-1.5 rounded-lg text-stone-400 hover:text-orange-600 hover:bg-orange-50 dark:hover:bg-orange-950/40 transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(emp)}
                          title="Delete Employee"
                          className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-stone-100 dark:border-stone-800 text-xs text-stone-500">
            <span>
              Showing Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
            </span>
            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg border border-stone-200 dark:border-stone-700 disabled:opacity-40 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={page >= pagination.totalPages}
                onClick={() => setPage(p => Math.min(pagination.totalPages, p + 1))}
                className="p-1.5 rounded-lg border border-stone-200 dark:border-stone-700 disabled:opacity-40 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Employee Add/Edit Modal */}
      <EmployeeFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        employee={selectedEmployee}
        onSaved={fetchEmployees}
      />

      {/* Employee Detail Modal */}
      <EmployeeDetailModal
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        employee={detailEmployee}
        recentAttendance={recentAttendance}
      />
    </div>
  );
}
