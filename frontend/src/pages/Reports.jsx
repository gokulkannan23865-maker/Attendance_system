import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  Download,
  Printer,
  Calendar,
  Building,
  User,
  FileSpreadsheet,
  FileText,
  Search,
  Filter
} from 'lucide-react';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import api from '../services/api';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import toast from 'react-hot-toast';

export default function Reports() {
  const [reportType, setReportType] = useState('daily'); // daily, weekly, monthly, yearly, payroll
  const [targetDate, setTargetDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [employees, setEmployees] = useState([]);
  const [reportData, setReportData] = useState([]);
  const [loading, setLoading] = useState(false);

  // Load employee list for filter
  useEffect(() => {
    api.get('/employees').then(res => {
      if (res.data.success) setEmployees(res.data.data);
    }).catch(console.error);
  }, []);

  const fetchReport = async () => {
    try {
      setLoading(true);

      if (reportType === 'payroll') {
        const d = new Date(targetDate);
        const res = await api.get('/reports/payroll', {
          params: {
            month: d.getMonth() + 1,
            year: d.getFullYear()
          }
        });
        if (res.data.success) setReportData(res.data.data);
      } else {
        const res = await api.get('/reports/attendance', {
          params: {
            type: reportType,
            date: targetDate,
            department: selectedDept,
            employee_id: selectedEmployeeId
          }
        });
        if (res.data.success) setReportData(res.data.data);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load report data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [reportType, targetDate, selectedDept, selectedEmployeeId]);

  const handleExportExcel = () => {
    if (reportData.length === 0) {
      toast.error('No report data to export');
      return;
    }

    try {
      let rows = [];
      if (reportType === 'payroll') {
        rows = reportData.map(p => ({
          'Month/Year': `${p.month}/${p.year}`,
          'Employee ID': p.employee_id,
          'Employee Name': p.employees?.name || 'N/A',
          'Department': p.employees?.department || 'N/A',
          'Salary Model': p.salary_type,
          'Base Salary': p.base_salary,
          'Present Days': p.present_days,
          'Half Days': p.half_days,
          'Absent Days': p.absent_days,
          'Net Salary': p.net_salary,
          'Status': p.status
        }));
      } else {
        rows = reportData.map(r => ({
          'Date': r.date,
          'Employee ID': r.employee_id,
          'Employee Name': r.employees?.name || 'N/A',
          'Department': r.employees?.department || 'N/A',
          'Check In': r.check_in ? new Date(r.check_in).toLocaleTimeString() : '-',
          'Check Out': r.check_out ? new Date(r.check_out).toLocaleTimeString() : '-',
          'Working Hours': r.working_hours || 0,
          'Status': r.status,
          'Late': r.is_late ? 'YES' : 'NO'
        }));
      }

      const worksheet = XLSX.utils.json_to_sheet(rows);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Report');
      XLSX.writeFile(workbook, `${reportType.toUpperCase()}_Report_${targetDate}.xlsx`);
      toast.success('Excel report downloaded!');
    } catch (err) {
      toast.error('Export failed');
    }
  };

  const handleExportPdf = () => {
    if (reportData.length === 0) {
      toast.error('No report data to export');
      return;
    }

    try {
      const doc = new jsPDF();
      doc.setFontSize(16);
      doc.text(`Official Attendance & Payroll Report (${reportType.toUpperCase()})`, 14, 18);
      doc.setFontSize(9);
      doc.text(`Generated on: ${new Date().toLocaleString()} | Period Target: ${targetDate}`, 14, 25);

      if (reportType === 'payroll') {
        const tableRows = reportData.map(p => [
          p.employee_id,
          p.employees?.name || 'N/A',
          p.employees?.department || 'N/A',
          `${p.present_days}P / ${p.half_days}H / ${p.absent_days}A`,
          `INR ${p.net_salary}`,
          p.status
        ]);

        autoTable(doc, {
          startY: 32,
          head: [['Emp ID', 'Name', 'Department', 'Attendance', 'Net Salary', 'Status']],
          body: tableRows,
          theme: 'striped',
          headStyles: { fillColor: [37, 99, 235] }
        });
      } else {
        const tableRows = reportData.map(r => [
          r.date,
          r.employee_id,
          r.employees?.name || 'N/A',
          r.employees?.department || 'N/A',
          r.check_in ? new Date(r.check_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-',
          r.check_out ? new Date(r.check_out).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-',
          `${r.working_hours || 0}h`,
          r.status
        ]);

        autoTable(doc, {
          startY: 32,
          head: [['Date', 'Emp ID', 'Name', 'Department', 'In', 'Out', 'Hours', 'Status']],
          body: tableRows,
          theme: 'striped',
          headStyles: { fillColor: [37, 99, 235] }
        });
      }

      doc.save(`Report_${reportType}_${targetDate}.pdf`);
      toast.success('PDF report downloaded!');
    } catch (err) {
      toast.error('PDF export failed');
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-800 dark:text-white tracking-tight">
            Compliance & Audit Reports
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Export comprehensive daily, weekly, monthly, and payroll logs to PDF, Excel, or Print
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl font-bold text-xs text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all shadow-sm"
          >
            <Printer className="w-4 h-4 text-slate-500" />
            <span>Print</span>
          </button>

          <button
            onClick={handleExportPdf}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl font-bold text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 hover:bg-rose-100 transition-all shadow-sm"
          >
            <FileText className="w-4 h-4" />
            <span>Export PDF</span>
          </button>

          <button
            onClick={handleExportExcel}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-bold text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 hover:bg-emerald-100 transition-all shadow-sm"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Export Excel</span>
          </button>
        </div>
      </div>

      {/* Report Type Selector Tabs */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-slate-200/60 dark:bg-slate-800/60 backdrop-blur-md">
        {[
          { id: 'daily', label: 'Daily Attendance' },
          { id: 'weekly', label: 'Weekly Summary' },
          { id: 'monthly', label: 'Monthly Summary' },
          { id: 'yearly', label: 'Yearly Summary' },
          { id: 'payroll', label: 'Payroll Statement' }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setReportType(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              reportType === tab.id
                ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-md'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Filters Bar */}
      <div className="glass-card rounded-2xl p-4 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Target Period / Date:
            </label>
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Filter by Department:
            </label>
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Departments</option>
              <option value="Production">Production</option>
              <option value="Quality Assurance">Quality Assurance</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Logistics">Logistics</option>
              <option value="Administration">Administration</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Specific Employee:
            </label>
            <select
              value={selectedEmployeeId}
              onChange={(e) => setSelectedEmployeeId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Employees</option>
              {employees.map(e => (
                <option key={e.employee_id} value={e.employee_id}>
                  {e.name} ({e.employee_id})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Report Results Table */}
      <div className="glass-card rounded-3xl overflow-hidden bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
        {loading ? (
          <div className="p-6">
            <LoadingSkeleton count={6} type="table" />
          </div>
        ) : reportData.length === 0 ? (
          <div className="text-center py-16 px-4">
            <BarChart3 className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
            <h4 className="text-sm font-bold text-slate-700 dark:text-slate-200">No records found for specified filter</h4>
            <p className="text-xs text-slate-400 mt-1">Try broadening the date period or changing the employee filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            {reportType === 'payroll' ? (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 font-semibold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-5 py-3.5">Month/Year</th>
                    <th className="px-5 py-3.5">Employee</th>
                    <th className="px-5 py-3.5">Department</th>
                    <th className="px-5 py-3.5">Structure</th>
                    <th className="px-5 py-3.5">Present</th>
                    <th className="px-5 py-3.5">Half Days</th>
                    <th className="px-5 py-3.5">Absent</th>
                    <th className="px-5 py-3.5">Net Salary</th>
                    <th className="px-5 py-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {reportData.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                      <td className="px-5 py-3.5 font-medium">{p.month}/{p.year}</td>
                      <td className="px-5 py-3.5 font-bold text-slate-800 dark:text-white">
                        {p.employees?.name} ({p.employee_id})
                      </td>
                      <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">{p.employees?.department}</td>
                      <td className="px-5 py-3.5 uppercase font-semibold text-[10px]">{p.salary_type}</td>
                      <td className="px-5 py-3.5 text-emerald-600 font-bold">{p.present_days}</td>
                      <td className="px-5 py-3.5 text-blue-600 font-bold">{p.half_days}</td>
                      <td className="px-5 py-3.5 text-rose-600 font-bold">{p.absent_days}</td>
                      <td className="px-5 py-3.5 font-black text-slate-900 dark:text-white">₹{Number(p.net_salary).toLocaleString()}</td>
                      <td className="px-5 py-3.5">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          p.status === 'Paid' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400' : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400'
                        }`}>
                          {p.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 font-semibold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-5 py-3.5">Date</th>
                    <th className="px-5 py-3.5">Employee ID</th>
                    <th className="px-5 py-3.5">Employee Name</th>
                    <th className="px-5 py-3.5">Department</th>
                    <th className="px-5 py-3.5">Check In</th>
                    <th className="px-5 py-3.5">Check Out</th>
                    <th className="px-5 py-3.5">Hours</th>
                    <th className="px-5 py-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {reportData.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                      <td className="px-5 py-3.5 font-medium">{r.date}</td>
                      <td className="px-5 py-3.5 font-mono text-slate-400">{r.employee_id}</td>
                      <td className="px-5 py-3.5 font-bold text-slate-800 dark:text-white">{r.employees?.name}</td>
                      <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">{r.employees?.department}</td>
                      <td className="px-5 py-3.5">{r.check_in ? new Date(r.check_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}</td>
                      <td className="px-5 py-3.5">{r.check_out ? new Date(r.check_out).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}</td>
                      <td className="px-5 py-3.5 font-bold text-blue-600">{r.working_hours}h</td>
                      <td className="px-5 py-3.5">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          r.status === 'Present' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400' :
                          r.status === 'Late' ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400' :
                          r.status === 'Half Day' ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400' :
                          'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-400'
                        }`}>
                          {r.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
