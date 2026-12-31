/**
 * Payroll calculation service
 * Computes monthly salaries based on daily wage vs monthly wage rules and attendance records
 */

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const countWorkingDaysInMonth = (year, month, shopLeaveDays = []) => {
  const daysInMonth = new Date(year, month, 0).getDate();
  if (!Array.isArray(shopLeaveDays) || shopLeaveDays.length === 0) {
    return daysInMonth;
  }
  const leaveSet = new Set(shopLeaveDays.map(d => d.toLowerCase()));
  let working = 0;
  for (let day = 1; day <= daysInMonth; day++) {
    const dayName = DAY_NAMES[new Date(year, month - 1, day).getDay()].toLowerCase();
    if (!leaveSet.has(dayName)) {
      working += 1;
    }
  }
  return working;
};

export const calculateEmployeePayroll = ({
  employee,
  attendanceRecords = [],
  month,
  year,
  defaultWorkingDays = 26,
  shopLeaveDays = null,
  bonus = 0,
  deductions = 0
}) => {
  // Determine total days in that month
  const daysInMonth = new Date(year, month, 0).getDate();
  const workingDays = Array.isArray(shopLeaveDays)
    ? countWorkingDaysInMonth(year, month, shopLeaveDays)
    : (defaultWorkingDays || 26);

  let presentCount = 0;
  let halfDayCount = 0;
  let lateCount = 0;
  let absentCount = 0;

  // Filter records for this month and employee
  const monthPrefix = `${year}-${String(month).padStart(2, '0')}`;
  const empRecords = attendanceRecords.filter(r => 
    r.employee_id === employee.employee_id && 
    r.date && r.date.startsWith(monthPrefix)
  );

  empRecords.forEach(rec => {
    if (rec.status === 'Present') {
      presentCount += 1;
    } else if (rec.status === 'Late') {
      lateCount += 1;
      presentCount += 1; // Late employees are still present for salary unless configured otherwise
    } else if (rec.status === 'Half Day') {
      halfDayCount += 1;
    } else if (rec.status === 'Absent') {
      absentCount += 1;
    }
  });

  // Effective days worked: Present days + 0.5 for Half Days
  const effectivePresentDays = presentCount + (halfDayCount * 0.5);
  
  // Calculate absent days based on standard working days if records are fewer
  const recordedDays = presentCount + halfDayCount + absentCount;
  if (recordedDays < workingDays) {
    absentCount = Math.max(0, workingDays - effectivePresentDays);
  }

  let baseSalary = 0;
  let calculatedSalary = 0;
  const salaryType = employee.salary_type || 'monthly';

  if (salaryType === 'daily') {
    const dailyWage = parseFloat(employee.daily_salary) || 0;
    baseSalary = dailyWage;
    // Salary = (Present Days × Daily Wage) + (Half Days × Daily Wage * 0.5)
    calculatedSalary = effectivePresentDays * dailyWage;
  } else {
    // Monthly salary
    const monthlyWage = parseFloat(employee.monthly_salary) || 0;
    baseSalary = monthlyWage;
    const perDaySalary = workingDays > 0 ? (monthlyWage / workingDays) : 0;
    // Salary = Effective Present Days × Per Day Salary
    calculatedSalary = effectivePresentDays * perDaySalary;
  }

  // Round calculated salary to 2 decimal places
  calculatedSalary = Math.round(calculatedSalary * 100) / 100;
  const numBonus = Math.max(0, parseFloat(bonus) || 0);
  const numDeductions = Math.max(0, parseFloat(deductions) || 0);
  const netSalary = Math.max(0, Math.round((calculatedSalary + numBonus - numDeductions) * 100) / 100);

  return {
    employee_id: employee.employee_id,
    month: parseInt(month, 10),
    year: parseInt(year, 10),
    salary_type: salaryType,
    base_salary: baseSalary,
    working_days: workingDays,
    present_days: presentCount,
    late_days: lateCount,
    half_days: halfDayCount,
    absent_days: Math.round(absentCount * 10) / 10,
    effective_days: effectivePresentDays,
    calculated_salary: calculatedSalary,
    bonus: numBonus,
    deductions: numDeductions,
    net_salary: netSalary,
    status: 'Pending',
    days_in_month: daysInMonth
  };
};
