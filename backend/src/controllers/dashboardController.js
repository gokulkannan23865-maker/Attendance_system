import { dbService } from '../services/dbService.js';

export const getDashboardSummary = async (req, res, next) => {
  try {
    const todayStr = new Date().toISOString().split('T')[0];
    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth() + 1;

    // 1. Get Employees
    const allEmployees = await dbService.getEmployees();
    const activeEmployees = allEmployees.filter(e => e.status === 'active');

    // 2. Today's Attendance
    const todayAttendance = await dbService.getAttendanceList({ date: todayStr });

    const presentCount = todayAttendance.filter(r => r.status === 'Present' || r.status === 'Late').length;
    const lateCount = todayAttendance.filter(r => r.status === 'Late' || r.is_late).length;
    const halfDayCount = todayAttendance.filter(r => r.status === 'Half Day').length;
    const absentCount = Math.max(0, activeEmployees.length - (presentCount + halfDayCount));
    const attendancePercentage = activeEmployees.length > 0 
      ? Math.round(((presentCount + (halfDayCount * 0.5)) / activeEmployees.length) * 100) 
      : 0;

    // 3. Current Month Payroll
    const payrollList = await dbService.getPayrollList({ month: currentMonth, year: currentYear });
    const totalSalaryThisMonth = payrollList.reduce((sum, p) => sum + (parseFloat(p.net_salary) || 0), 0);
    const paidSalary = payrollList.filter(p => p.status === 'Paid').reduce((sum, p) => sum + (parseFloat(p.net_salary) || 0), 0);
    const pendingSalary = totalSalaryThisMonth - paidSalary;

    // 4. Daily Attendance Trend (Last 7 days)
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      last7Days.push(d.toISOString().split('T')[0]);
    }

    const dailyTrend = [];
    for (const dStr of last7Days) {
      const dayRecords = await dbService.getAttendanceList({ date: dStr });
      const pCount = dayRecords.filter(r => r.status === 'Present' || r.status === 'Late').length;
      const lCount = dayRecords.filter(r => r.status === 'Late' || r.is_late).length;
      const hCount = dayRecords.filter(r => r.status === 'Half Day').length;
      const aCount = Math.max(0, activeEmployees.length - (pCount + hCount));

      const dayName = new Date(dStr).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      dailyTrend.push({
        date: dStr,
        label: dayName,
        present: pCount,
        late: lCount,
        halfDay: hCount,
        absent: aCount
      });
    }

    // 5. Department Breakdown
    const deptDistribution = {};
    activeEmployees.forEach(e => {
      deptDistribution[e.department] = (deptDistribution[e.department] || 0) + 1;
    });

    // 6. Recent Attendance (Last 10 punches)
    const allAttendance = await dbService.getAttendanceList({});
    const recentAttendance = allAttendance.slice(0, 8);

    // 7. Settings for currency
    const settings = await dbService.getSettings();

    res.json({
      success: true,
      data: {
        cards: {
          totalEmployees: activeEmployees.length,
          presentToday: presentCount,
          absentToday: absentCount,
          lateToday: lateCount,
          halfDayToday: halfDayCount,
          attendancePercentage,
          totalSalaryThisMonth: Math.round(totalSalaryThisMonth * 100) / 100,
          pendingSalary: Math.round(pendingSalary * 100) / 100,
          paidSalary: Math.round(paidSalary * 100) / 100,
          currency: settings?.currency || '₹'
        },
        charts: {
          dailyTrend,
          departmentDistribution: deptDistribution,
          payrollSplit: {
            paid: Math.round(paidSalary * 100) / 100,
            pending: Math.round(pendingSalary * 100) / 100
          }
        },
        recentAttendance
      }
    });
  } catch (err) {
    next(err);
  }
};
