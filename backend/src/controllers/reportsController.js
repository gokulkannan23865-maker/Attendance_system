import * as XLSX from 'xlsx';
import { dbService } from '../services/dbService.js';

export const getAttendanceReport = async (req, res, next) => {
  try {
    const { type = 'daily', date, startDate, endDate, department, employee_id, format } = req.query;

    const today = new Date();
    let queryStart = startDate;
    let queryEnd = endDate;

    if (type === 'daily') {
      const targetDate = date || today.toISOString().split('T')[0];
      queryStart = targetDate;
      queryEnd = targetDate;
    } else if (type === 'weekly') {
      const end = date ? new Date(date) : new Date();
      const start = new Date(end);
      start.setDate(end.getDate() - 6);
      queryStart = start.toISOString().split('T')[0];
      queryEnd = end.toISOString().split('T')[0];
    } else if (type === 'monthly') {
      const target = date ? new Date(date) : new Date();
      const y = target.getFullYear();
      const m = String(target.getMonth() + 1).padStart(2, '0');
      queryStart = `${y}-${m}-01`;
      queryEnd = `${y}-${m}-31`;
    } else if (type === 'yearly') {
      const y = date ? new Date(date).getFullYear() : today.getFullYear();
      queryStart = `${y}-01-01`;
      queryEnd = `${y}-12-31`;
    }

    let records = await dbService.getAttendanceList({
      startDate: queryStart,
      endDate: queryEnd,
      employee_id
    });

    if (department) {
      records = records.filter(r => 
        r.employees && r.employees.department?.toLowerCase() === department.toLowerCase()
      );
    }

    // Export to Excel if requested
    if (format === 'excel') {
      const rows = records.map(r => ({
        'Date': r.date,
        'Employee ID': r.employee_id,
        'Employee Name': r.employees?.name || 'N/A',
        'Department': r.employees?.department || 'N/A',
        'Check In': r.check_in ? new Date(r.check_in).toLocaleTimeString() : '-',
        'Check Out': r.check_out ? new Date(r.check_out).toLocaleTimeString() : '-',
        'Working Hours': r.working_hours || 0,
        'Status': r.status,
        'Late': r.is_late ? 'YES' : 'NO',
        'Method': r.method,
        'Remarks': r.remarks || ''
      }));

      const worksheet = XLSX.utils.json_to_sheet(rows);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Attendance');

      const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

      res.setHeader('Content-Disposition', `attachment; filename=attendance_report_${type}_${queryStart}.xlsx`);
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      return res.send(buffer);
    }

    res.json({
      success: true,
      reportType: type,
      period: { start: queryStart, end: queryEnd },
      totalRecords: records.length,
      data: records
    });
  } catch (err) {
    next(err);
  }
};

export const getPayrollReport = async (req, res, next) => {
  try {
    const { month, year, status, format } = req.query;

    const m = month ? parseInt(month, 10) : new Date().getMonth() + 1;
    const y = year ? parseInt(year, 10) : new Date().getFullYear();

    const payrollList = await dbService.getPayrollList({ month: m, year: y, status });

    if (format === 'excel') {
      const rows = payrollList.map(p => ({
        'Month': `${p.month}/${p.year}`,
        'Employee ID': p.employee_id,
        'Employee Name': p.employees?.name || 'N/A',
        'Department': p.employees?.department || 'N/A',
        'Salary Type': p.salary_type,
        'Base Rate': p.base_salary,
        'Present Days': p.present_days,
        'Half Days': p.half_days,
        'Absent Days': p.absent_days,
        'Calculated Salary': p.calculated_salary,
        'Bonus': p.bonus,
        'Deductions': p.deductions,
        'Net Salary': p.net_salary,
        'Status': p.status,
        'Payment Date': p.payment_date || '-'
      }));

      const worksheet = XLSX.utils.json_to_sheet(rows);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Payroll');

      const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

      res.setHeader('Content-Disposition', `attachment; filename=payroll_report_${m}_${y}.xlsx`);
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      return res.send(buffer);
    }

    res.json({
      success: true,
      month: m,
      year: y,
      totalEmployees: payrollList.length,
      totalNetSalary: payrollList.reduce((acc, curr) => acc + (parseFloat(curr.net_salary) || 0), 0),
      data: payrollList
    });
  } catch (err) {
    next(err);
  }
};
