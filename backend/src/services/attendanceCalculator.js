/**
 * Attendance calculation service
 * Handles rules for check-in, check-out, working hours, late arrival, early leave, and status
 */

export const calculateAttendance = ({
  existingRecord,
  scanTime = new Date(),
  settings = {
    work_start_time: '09:00',
    work_end_time: '18:00',
    grace_period_mins: 15,
    half_day_hours: 4.0,
    full_day_hours: 8.0
  },
  remarks = ''
}) => {
  const scanDate = scanTime.toISOString().split('T')[0];
  const scanTimeStr = scanTime.toTimeString().split(' ')[0].substring(0, 5); // "HH:MM"

  // Parse work start time and grace period
  const [startHour, startMin] = (settings.work_start_time || '09:00').split(':').map(Number);
  const graceMinutes = settings.grace_period_mins != null ? Number(settings.grace_period_mins) : 15;
  const startTotalMins = startHour * 60 + startMin;
  const lateThresholdMins = startTotalMins + graceMinutes;

  // Parse work end time
  const [endHour, endMin] = (settings.work_end_time || '18:00').split(':').map(Number);
  const endTotalMins = endHour * 60 + endMin;

  const [scanH, scanM] = scanTimeStr.split(':').map(Number);
  const scanTotalMins = scanH * 60 + scanM;

  // Case 1: First scan of the day -> Check In
  if (!existingRecord || !existingRecord.check_in) {
    const isLate = scanTotalMins > lateThresholdMins;
    const status = isLate ? 'Late' : 'Present';

    return {
      action: 'CHECK_IN',
      record: {
        date: scanDate,
        check_in: scanTime.toISOString(),
        check_out: null,
        working_hours: 0,
        status: status,
        is_late: isLate,
        is_early_leave: false,
        method: 'biometric',
        remarks: remarks || (isLate ? `Late Check-In at ${scanTimeStr}` : `On-time Check-In at ${scanTimeStr}`)
      }
    };
  }

  // Case 2: Already checked in -> Check Out
  const checkInDate = new Date(existingRecord.check_in);
  const diffMs = scanTime.getTime() - checkInDate.getTime();
  const diffHours = Math.max(0, parseFloat((diffMs / (1000 * 60 * 60)).toFixed(2)));

  const halfDayHours = Number(settings.half_day_hours) || 4.0;
  const fullDayHours = Number(settings.full_day_hours) || 8.0;

  // Check if early leave
  const isEarlyLeave = scanTotalMins < endTotalMins;

  // Determine status
  let finalStatus = existingRecord.status;
  if (diffHours < halfDayHours) {
    finalStatus = 'Absent'; // Worked less than half day threshold
  } else if (diffHours < fullDayHours) {
    finalStatus = 'Half Day';
  } else {
    // If was marked late at check-in, retain late or present
    finalStatus = existingRecord.is_late ? 'Late' : 'Present';
  }

  return {
    action: 'CHECK_OUT',
    record: {
      ...existingRecord,
      check_out: scanTime.toISOString(),
      working_hours: diffHours,
      status: finalStatus,
      is_early_leave: isEarlyLeave,
      remarks: remarks || `Checked out at ${scanTimeStr} (${diffHours} hrs worked)`
    }
  };
};
