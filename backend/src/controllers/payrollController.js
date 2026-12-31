import { dbService } from '../services/dbService.js';
import { calculateEmployeePayroll } from '../services/payrollCalculator.js';

export const generateMonthlyPayroll = async (req, res, next) => {
  try {
    const { month, year } = req.body;

    const m = parseInt(month, 10) || new Date().getMonth() + 1;
    const y = parseInt(year, 10) || new Date().getFullYear();

    const employees = await dbService.getEmployees({ status: 'active' });
    const settings = await dbService.getSettings();
    const defaultWorkingDays = settings?.default_monthly_working_days || 26;

    // Fetch all attendance for the target month
    const monthStr = `${y}-${String(m).padStart(2, '0')}`;
    const attendanceRecords = await dbService.getAttendanceList({
      startDate: `${monthStr}-01`,
      endDate: `${monthStr}-31`
    });

    const results = [];

    for (const emp of employees) {
      // Check if existing payroll record has customized bonus/deductions
      const existingPayroll = await dbService.getPayrollRecord(emp.employee_id, m, y);
      const bonus = existingPayroll ? existingPayroll.bonus : 0;
      const deductions = existingPayroll ? existingPayroll.deductions : 0;
      const status = existingPayroll ? existingPayroll.status : 'Pending';

      const computed = calculateEmployeePayroll({
        employee: emp,
        attendanceRecords,
        month: m,
        year: y,
        defaultWorkingDays,
        shopLeaveDays: settings?.shop_leave_days || null,
        bonus,
        deductions
      });

      const saved = await dbService.savePayrollRecord({
        ...computed,
        status: existingPayroll?.status || 'Pending',
        payment_date: existingPayroll?.payment_date || null,
        payment_method: existingPayroll?.payment_method || 'Bank Transfer'
      });

      results.push({
        ...saved,
        employees: {
          name: emp.name,
          department: emp.department,
          phone: emp.phone,
          salary_type: emp.salary_type,
          daily_salary: emp.daily_salary,
          monthly_salary: emp.monthly_salary
        }
      });
    }

    res.json({
      success: true,
      message: `Payroll for ${m}/${y} generated successfully for ${employees.length} employees.`,
      month: m,
      year: y,
      count: results.length,
      data: results
    });
  } catch (err) {
    next(err);
  }
};

export const getPayrollList = async (req, res, next) => {
  try {
    const { month, year, status, employee_id } = req.query;

    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth() + 1;

    const filter = {
      month: month || currentMonth,
      year: year || currentYear,
      status,
      employee_id
    };

    let payrollRecords = await dbService.getPayrollList(filter);

    // If no payroll exists yet for this month, auto-generate preview on the fly
    if (payrollRecords.length === 0 && !employee_id) {
      const employees = await dbService.getEmployees({ status: 'active' });
      const settings = await dbService.getSettings();
      const defaultWorkingDays = settings?.default_monthly_working_days || 26;
      const monthStr = `${filter.year}-${String(filter.month).padStart(2, '0')}`;
      const attendance = await dbService.getAttendanceList({
        startDate: `${monthStr}-01`,
        endDate: `${monthStr}-31`
      });

      for (const emp of employees) {
        const computed = calculateEmployeePayroll({
          employee: emp,
          attendanceRecords: attendance,
          month: filter.month,
          year: filter.year,
          defaultWorkingDays,
          shopLeaveDays: settings?.shop_leave_days || null
        });
        const saved = await dbService.savePayrollRecord(computed);
        payrollRecords.push({
          ...saved,
          employees: {
            name: emp.name,
            department: emp.department,
            phone: emp.phone,
            salary_type: emp.salary_type,
            daily_salary: emp.daily_salary,
            monthly_salary: emp.monthly_salary
          }
        });
      }
    }

    // Calculate totals
    const totalSalary = payrollRecords.reduce((sum, r) => sum + (parseFloat(r.net_salary) || 0), 0);
    const paidSalary = payrollRecords.filter(r => r.status === 'Paid').reduce((sum, r) => sum + (parseFloat(r.net_salary) || 0), 0);
    const pendingSalary = totalSalary - paidSalary;

    res.json({
      success: true,
      data: payrollRecords,
      summary: {
        totalEmployees: payrollRecords.length,
        totalSalary: Math.round(totalSalary * 100) / 100,
        paidSalary: Math.round(paidSalary * 100) / 100,
        pendingSalary: Math.round(pendingSalary * 100) / 100,
        paidCount: payrollRecords.filter(r => r.status === 'Paid').length,
        pendingCount: payrollRecords.filter(r => r.status === 'Pending').length
      }
    });
  } catch (err) {
    next(err);
  }
};

export const updatePayrollRecord = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { bonus, deductions, status, payment_method, notes } = req.body;

    const records = await dbService.getPayrollList();
    const existing = records.find(p => p.id === id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Payroll record not found.'
      });
    }

    const newBonus = bonus !== undefined ? parseFloat(bonus) : existing.bonus;
    const newDeductions = deductions !== undefined ? parseFloat(deductions) : existing.deductions;
    const calculatedSalary = parseFloat(existing.calculated_salary) || 0;
    const newNetSalary = Math.max(0, Math.round((calculatedSalary + newBonus - newDeductions) * 100) / 100);

    const updatePayload = {
      ...existing,
      bonus: newBonus,
      deductions: newDeductions,
      net_salary: newNetSalary,
      status: status || existing.status,
      payment_method: payment_method || existing.payment_method,
      notes: notes !== undefined ? notes : existing.notes
    };

    if (status === 'Paid' && existing.status !== 'Paid') {
      updatePayload.payment_date = new Date().toISOString().split('T')[0];
    } else if (status === 'Pending') {
      updatePayload.payment_date = null;
    }

    const updated = await dbService.savePayrollRecord(updatePayload);

    res.json({
      success: true,
      message: 'Payroll updated successfully',
      data: updated
    });
  } catch (err) {
    next(err);
  }
};

export const getPayslip = async (req, res, next) => {
  try {
    const { employee_id, month, year } = req.params;

    const m = parseInt(month, 10);
    const y = parseInt(year, 10);

    const employee = await dbService.getEmployeeById(employee_id);
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found.'
      });
    }

    let payroll = await dbService.getPayrollRecord(employee.employee_id, m, y);
    const settings = await dbService.getSettings();

    if (!payroll) {
      // Generate dynamically
      const monthStr = `${y}-${String(m).padStart(2, '0')}`;
      const attendance = await dbService.getAttendanceList({
        employee_id: employee.employee_id,
        startDate: `${monthStr}-01`,
        endDate: `${monthStr}-31`
      });

      payroll = calculateEmployeePayroll({
        employee,
        attendanceRecords: attendance,
        month: m,
        year: y,
        defaultWorkingDays: settings?.default_monthly_working_days || 26
      });
    }

    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    res.json({
      success: true,
      payslip: {
        company: {
          name: settings?.company_name || 'Apex Industrial Solutions Ltd.',
          address: settings?.company_address || 'Industrial Area',
          phone: settings?.company_phone || '',
          email: settings?.company_email || '',
          currency: settings?.currency || '₹'
        },
        period: {
          month: m,
          monthName: monthNames[m - 1],
          year: y
        },
        employee: {
          id: employee.id,
          employee_id: employee.employee_id,
          name: employee.name,
          department: employee.department,
          phone: employee.phone,
          joining_date: employee.joining_date,
          salary_type: employee.salary_type,
          daily_salary: employee.daily_salary,
          monthly_salary: employee.monthly_salary
        },
        salaryBreakdown: {
          salaryType: payroll.salary_type,
          baseRate: payroll.base_salary,
          workingDays: payroll.working_days,
          presentDays: payroll.present_days,
          lateDays: payroll.late_days || 0,
          halfDays: payroll.half_days,
          absentDays: payroll.absent_days,
          calculatedSalary: payroll.calculated_salary,
          bonus: payroll.bonus,
          deductions: payroll.deductions,
          netSalary: payroll.net_salary,
          status: payroll.status,
          paymentDate: payroll.payment_date,
          paymentMethod: payroll.payment_method
        }
      }
    });
  } catch (err) {
    next(err);
  }
};
