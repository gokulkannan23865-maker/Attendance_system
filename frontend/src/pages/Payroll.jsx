import React, { useState, useEffect } from 'react';
import {
  Banknote,
  Calendar,
  Download,
  Printer,
  CheckCircle,
  Clock,
  FileText,
  RefreshCw,
  Edit3,
  DollarSign,
  TrendingUp,
  Percent
} from 'lucide-react';
import PayslipModal from '../components/payroll/PayslipModal';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import api from '../services/api';
import * as XLSX from 'xlsx';
import toast from 'react-hot-toast';

export default function Payroll() {
  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());
  const [payrollRecords, setPayrollRecords] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  // Payslip Modal State
  const [isPayslipOpen, setIsPayslipOpen] = useState(false);
  const [currentPayslip, setCurrentPayslip] = useState(null);

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const fetchPayroll = async () => {
    try {
      setLoading(true);
      const res = await api.get('/payroll', {
        params: {
          month: selectedMonth,
          year: selectedYear
        }
      });

      if (res.data.success) {
        setPayrollRecords(res.data.data);
        setSummary(res.data.summary);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load payroll list');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayroll();
  }, [selectedMonth, selectedYear]);

  const handleRecalculate = async () => {
    try {
      setGenerating(true);
      const res = await api.post('/payroll/generate', {
        month: selectedMonth,
        year: selectedYear
      });

      if (res.data.success) {
        toast.success(res.data.message);
        fetchPayroll();
      }
    } catch (err) {
      toast.error('Failed to generate payroll');
    } finally {
      setGenerating(false);
    }
  };

  const handleToggleStatus = async (record) => {
    const newStatus = record.status === 'Paid' ? 'Pending' : 'Paid';
    try {
      const res = await api.put(`/payroll/${record.id}`, {
        status: newStatus
      });

      if (res.data.success) {
        toast.success(`Marked ${record.employees?.name} as ${newStatus}`);
        fetchPayroll();
      }
    } catch (err) {
      toast.error('Failed to update status');
    }
  };

  const handleViewPayslip = async (record) => {
    try {
      const res = await api.get(`/payroll/payslip/${record.employee_id}/${record.month}/${record.year}`);
      if (res.data.success) {
        setCurrentPayslip(res.data.payslip);
        setIsPayslipOpen(true);
      }
    } catch (err) {
      toast.error('Failed to load payslip');
    }
  };

  const handleExportExcel = () => {
    try {
      if (payrollRecords.length === 0) {
        toast.error('No payroll records to export');
        return;
      }

      const rows = payrollRecords.map(p => ({
        'Month/Year': `${monthNames[p.month - 1]} ${p.year}`,
        'Employee ID': p.employee_id,
        'Employee Name': p.employees?.name || 'N/A',
        'Department': p.employees?.department || 'N/A',
        'Salary Structure': p.salary_type.toUpperCase(),
        'Base Wage Rate': p.base_salary,
        'Working Days': p.working_days,
        'Present Days': p.present_days,
        'Half Days': p.half_days,
        'Late Punches': p.late_days || 0,
        'Absent Days': p.absent_days,
        'Calculated Gross Salary': p.calculated_salary,
        'Bonus / Overtime': p.bonus,
        'Deductions': p.deductions,
        'Net Payable Salary': p.net_salary,
        'Payment Status': p.status,
        'Payment Date': p.payment_date || '-'
      }));

      const worksheet = XLSX.utils.json_to_sheet(rows);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Monthly Payroll');
      XLSX.writeFile(workbook, `Payroll_${monthNames[selectedMonth - 1]}_${selectedYear}.xlsx`);
      toast.success('Payroll spreadsheet downloaded!');
    } catch (err) {
      toast.error('Excel export error');
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-800 dark:text-white tracking-tight">
            Payroll & Wage Management
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Automated salary calculations based on biometric shifts, daily rates, and monthly structures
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
            onClick={handleRecalculate}
            disabled={generating}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs text-white bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-600/30 transition-all active:scale-95 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${generating ? 'animate-spin' : ''}`} />
            <span>{generating ? 'Calculating...' : 'Recalculate Payroll'}</span>
          </button>
        </div>
      </div>

      {/* Month & Year Selectors with Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Period Picker Card */}
        <div className="glass-card rounded-2xl p-5 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Payroll Period</span>
          <div className="grid grid-cols-2 gap-2 mt-2">
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(parseInt(e.target.value, 10))}
              className="px-2.5 py-2 rounded-xl text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white focus:ring-2 focus:ring-blue-500"
            >
              {monthNames.map((m, idx) => (
                <option key={m} value={idx + 1}>{m}</option>
              ))}
            </select>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(parseInt(e.target.value, 10))}
              className="px-2.5 py-2 rounded-xl text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white focus:ring-2 focus:ring-blue-500"
            >
              {[2025, 2026, 2027].map(y => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
          <p className="text-[11px] text-slate-400 mt-2">Cycle: 1st - End of month</p>
        </div>

        {/* Total Salary Card */}
        <div className="glass-card rounded-2xl p-5 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-blue-200/50 dark:border-blue-900/40 shadow-sm">
          <span className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">Total Net Payroll</span>
          <h3 className="text-2xl font-black text-slate-800 dark:text-white mt-1">
            ₹{(summary?.totalSalary || 0).toLocaleString()}
          </h3>
          <p className="text-xs text-slate-400 mt-1">{summary?.totalEmployees || 0} eligible employees</p>
        </div>

        {/* Paid Salary Card */}
        <div className="glass-card rounded-2xl p-5 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-emerald-200/50 dark:border-emerald-900/40 shadow-sm">
          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Disbursed (Paid)</span>
          <h3 className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
            ₹{(summary?.paidSalary || 0).toLocaleString()}
          </h3>
          <p className="text-xs text-slate-400 mt-1">{summary?.paidCount || 0} employees disbursed</p>
        </div>

        {/* Pending Salary Card */}
        <div className="glass-card rounded-2xl p-5 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-amber-200/50 dark:border-amber-900/40 shadow-sm">
          <span className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">Pending Settlement</span>
          <h3 className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">
            ₹{(summary?.pendingSalary || 0).toLocaleString()}
          </h3>
          <p className="text-xs text-slate-400 mt-1">{summary?.pendingCount || 0} pending payments</p>
        </div>
      </div>

      {/* Payroll Table */}
      <div className="glass-card rounded-3xl overflow-hidden bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
        {loading ? (
          <div className="p-6">
            <LoadingSkeleton count={6} type="table" />
          </div>
        ) : payrollRecords.length === 0 ? (
          <div className="text-center py-16 px-4">
            <Banknote className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
            <h4 className="text-sm font-bold text-slate-700 dark:text-slate-200">No payroll generated for this period</h4>
            <p className="text-xs text-slate-400 mt-1">Click "Recalculate Payroll" to compute wages from attendance punches.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 font-semibold border-b border-slate-200/80 dark:border-slate-800">
                <tr>
                  <th className="px-5 py-3.5">Employee</th>
                  <th className="px-5 py-3.5">Salary Model</th>
                  <th className="px-5 py-3.5">Base Rate</th>
                  <th className="px-5 py-3.5">Days (P / H / A)</th>
                  <th className="px-5 py-3.5">Gross Pay</th>
                  <th className="px-5 py-3.5">Bonus / Deduct</th>
                  <th className="px-5 py-3.5 font-bold">Net Salary</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Payslip</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {payrollRecords.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="font-bold text-slate-800 dark:text-white">
                        {p.employees?.name || 'Employee'}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        {p.employee_id} • {p.employees?.department}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {p.salary_type}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-medium text-slate-700 dark:text-slate-300">
                      ₹{Number(p.base_salary).toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5 font-mono">
                      <span className="text-emerald-600 font-bold">{p.present_days}P</span> / 
                      <span className="text-blue-600 font-bold"> {p.half_days}H</span> / 
                      <span className="text-rose-600 font-bold"> {p.absent_days}A</span>
                    </td>
                    <td className="px-5 py-3.5 font-medium text-slate-700 dark:text-slate-300">
                      ₹{Number(p.calculated_salary).toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5 text-[11px]">
                      <span className="text-emerald-600">+₹{p.bonus}</span> / <span className="text-rose-600">-₹{p.deductions}</span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="text-sm font-black text-slate-900 dark:text-white">
                        ₹{Number(p.net_salary).toLocaleString()}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        onClick={() => handleToggleStatus(p)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold transition-all ${
                          p.status === 'Paid'
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-200'
                            : 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 hover:bg-amber-200'
                        }`}
                        title="Click to toggle Paid/Pending"
                      >
                        {p.status === 'Paid' ? <CheckCircle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                        <span>{p.status}</span>
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        onClick={() => handleViewPayslip(p)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Payslip</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Official Payslip Modal */}
      <PayslipModal
        isOpen={isPayslipOpen}
        onClose={() => setIsPayslipOpen(false)}
        payslipData={currentPayslip}
      />
    </div>
  );
}
