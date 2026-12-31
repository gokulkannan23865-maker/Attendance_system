import { dbService } from '../services/dbService.js';
import { calculateAttendance } from '../services/attendanceCalculator.js';
import { emitAttendanceEvent } from '../config/socket.js';

export const handleBiometricScan = async (req, res, next) => {
  try {
    const { fingerprint_id, fingerprintId, employee_id, employeeId, mode } = req.body;
    const fId = fingerprint_id || fingerprintId;
    const empId = employee_id || employeeId;
    const requestedMode = mode ? String(mode).toUpperCase() : null; // 'CHECK_IN' | 'CHECK_OUT' | null

    if (!fId && !empId) {
      return res.status(400).json({
        success: false,
        message: 'Fingerprint ID or Employee ID is required.'
      });
    }

    // Find employee
    let employee = null;
    if (fId) {
      employee = await dbService.getEmployeeByFingerprintId(fId);
    } else if (empId) {
      employee = await dbService.getEmployeeById(empId);
    }

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Access Denied: Fingerprint not recognized.',
        lcd_line1: 'Access Denied',
        lcd_line2: 'Unknown Finger',
        beep: 3,
        led: 'red'
      });
    }

    if (employee.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: `Employee account is ${employee.status}.`,
        lcd_line1: 'Access Denied',
        lcd_line2: 'Inactive Staff',
        beep: 3,
        led: 'red'
      });
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const existingRecord = await dbService.getAttendanceRecord(employee.employee_id, todayStr);
    const settings = await dbService.getSettings();

    // Check if already checked out today
    if (existingRecord && existingRecord.check_out) {
      return res.status(400).json({
        success: false,
        message: `${employee.name} has already completed check-in and check-out for today.`,
        lcd_line1: employee.name.substring(0, 16),
        lcd_line2: 'Already Logged Out',
        beep: 2,
        led: 'red'
      });
    }

    // Enforce button mode if provided by ESP32 (Button 1 = CHECK_IN, Button 2 = CHECK_OUT)
    if (requestedMode === 'CHECK_IN' && existingRecord && existingRecord.check_in) {
      return res.status(400).json({
        success: false,
        message: `${employee.name} is already checked in today. Press Button 2 (Leaving) to check out.`,
        lcd_line1: employee.name.substring(0, 16),
        lcd_line2: 'Already CheckedIn',
        beep: 2,
        led: 'red'
      });
    }

    if (requestedMode === 'CHECK_OUT' && (!existingRecord || !existingRecord.check_in)) {
      return res.status(400).json({
        success: false,
        message: `No check-in found for ${employee.name} today. Press Button 1 (Enter) first.`,
        lcd_line1: employee.name.substring(0, 16),
        lcd_line2: 'Enter First!',
        beep: 3,
        led: 'red'
      });
    }

    const now = new Date();
    const timeFormatted = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const calcResult = calculateAttendance({
      existingRecord,
      scanTime: now,
      settings: {
        ...(settings || {}),
        work_start_time: employee.entry_time || settings?.work_start_time || '09:00',
        work_end_time: employee.exit_time || settings?.work_end_time || '18:00'
      }
    });

    const savedRecord = await dbService.saveAttendanceRecord({
      employee_id: employee.employee_id,
      ...calcResult.record
    });

    // Broadcast realtime Socket.IO event to all connected admin dashboards
    emitAttendanceEvent(savedRecord, employee);

    if (calcResult.action === 'CHECK_IN') {
      return res.json({
        success: true,
        action: 'CHECK_IN',
        employee: {
          id: employee.id,
          employee_id: employee.employee_id,
          name: employee.name,
          department: employee.department
        },
        attendance: savedRecord,
        time: timeFormatted,
        message: `Welcome, ${employee.name}! Check-in recorded at ${timeFormatted}.`,
        lcd_line1: employee.name.substring(0, 16),
        lcd_line2: `In: ${timeFormatted} ${savedRecord.is_late ? 'LATE' : 'OK'}`,
        beep: 1,
        led: 'green'
      });
    } else {
      return res.json({
        success: true,
        action: 'CHECK_OUT',
        employee: {
          id: employee.id,
          employee_id: employee.employee_id,
          name: employee.name,
          department: employee.department
        },
        attendance: savedRecord,
        time: timeFormatted,
        working_hours: savedRecord.working_hours,
        message: `Goodbye, ${employee.name}! Check-out recorded. Hours worked: ${savedRecord.working_hours}h.`,
        lcd_line1: employee.name.substring(0, 16),
        lcd_line2: `Out: ${timeFormatted} ${savedRecord.working_hours}h`,
        beep: 1,
        led: 'green'
      });
    }
  } catch (err) {
    next(err);
  }
};

export const getTodayAttendance = async (req, res, next) => {
  try {
    const todayStr = new Date().toISOString().split('T')[0];
    const records = await dbService.getAttendanceList({ date: todayStr });
    const employees = await dbService.getEmployees({ status: 'active' });

    // Compute active vs present vs absent
    const presentEmpIds = new Set(records.map(r => r.employee_id));
    const absentEmployees = employees.filter(e => !presentEmpIds.has(e.employee_id));

    res.json({
      success: true,
      date: todayStr,
      data: records,
      summary: {
        totalEmployees: employees.length,
        presentToday: records.filter(r => r.status === 'Present' || r.status === 'Late').length,
        lateToday: records.filter(r => r.status === 'Late' || r.is_late).length,
        halfDayToday: records.filter(r => r.status === 'Half Day').length,
        absentToday: absentEmployees.length
      },
      absentEmployees
    });
  } catch (err) {
    next(err);
  }
};

export const getAttendanceHistory = async (req, res, next) => {
  try {
    const { startDate, endDate, date, department, status, employee_id } = req.query;

    let records = await dbService.getAttendanceList({
      startDate,
      endDate,
      date,
      status,
      employee_id
    });

    if (department) {
      records = records.filter(r => 
        r.employees && r.employees.department?.toLowerCase() === department.toLowerCase()
      );
    }

    res.json({
      success: true,
      count: records.length,
      data: records
    });
  } catch (err) {
    next(err);
  }
};

export const manualAttendance = async (req, res, next) => {
  try {
    const { employee_id, date, check_in, check_out, status, remarks } = req.body;

    if (!employee_id || !date || !status) {
      return res.status(400).json({
        success: false,
        message: 'Employee ID, date, and status are required.'
      });
    }

    const employee = await dbService.getEmployeeById(employee_id);
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found.'
      });
    }

    let workingHours = 0;
    if (check_in && check_out) {
      const inDate = new Date(check_in);
      const outDate = new Date(check_out);
      const diffMs = outDate.getTime() - inDate.getTime();
      workingHours = Math.max(0, parseFloat((diffMs / (1000 * 60 * 60)).toFixed(2)));
    }

    const record = {
      employee_id: employee.employee_id,
      date,
      check_in: check_in || null,
      check_out: check_out || null,
      working_hours: workingHours,
      status,
      is_late: status === 'Late',
      is_early_leave: false,
      method: 'manual',
      remarks: remarks || 'Manual entry by Admin'
    };

    const saved = await dbService.saveAttendanceRecord(record);
    emitAttendanceEvent(saved, employee);

    res.json({
      success: true,
      message: 'Attendance record saved manually.',
      data: saved
    });
  } catch (err) {
    next(err);
  }
};

export const deleteAttendance = async (req, res, next) => {
  try {
    const { id } = req.params;
    await dbService.deleteAttendanceRecord(id);
    res.json({
      success: true,
      message: 'Attendance record deleted.'
    });
  } catch (err) {
    next(err);
  }
};
