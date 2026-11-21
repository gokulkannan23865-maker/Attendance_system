import { dbService } from '../services/dbService.js';
import { emitEnrollmentEvent, emitHardwareStatus } from '../config/socket.js';

// In-memory enrollment state
let pendingEnrollment = {
  active: false,
  employee_id: null,
  employee_name: null,
  fingerprint_id: null,
  stage: 'idle', // idle, waiting_for_finger, remove_finger, place_again, stored, failed
  message: '',
  timestamp: null
};

// Device status cache
let deviceStatus = {
  isOnline: false,
  lastSeen: null,
  ipAddress: null,
  rssi: null,
  sensorFound: true,
  freeHeap: null,
  firmwareVersion: '1.0.0-PROD'
};

export const startEnrollment = async (req, res, next) => {
  try {
    const { employee_id, fingerprint_id } = req.body;

    if (!employee_id || !fingerprint_id) {
      return res.status(400).json({
        success: false,
        message: 'Employee ID and Fingerprint ID (1-127) are required.'
      });
    }

    const employee = await dbService.getEmployeeById(employee_id);
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found.'
      });
    }

    pendingEnrollment = {
      active: true,
      employee_id: employee.employee_id,
      employee_name: employee.name,
      fingerprint_id: parseInt(fingerprint_id, 10),
      stage: 'waiting_for_device',
      message: `Place finger on sensor to enroll for ${employee.name}...`,
      timestamp: Date.now()
    };

    emitEnrollmentEvent(pendingEnrollment);

    res.json({
      success: true,
      message: `Enrollment started for ${employee.name} on Fingerprint Slot #${fingerprint_id}`,
      enrollment: pendingEnrollment
    });
  } catch (err) {
    next(err);
  }
};

export const pollEnrollment = async (req, res, next) => {
  try {
    // Check if timed out (after 60 seconds)
    if (pendingEnrollment.active && (Date.now() - pendingEnrollment.timestamp > 60000)) {
      pendingEnrollment = {
        active: false,
        stage: 'timeout',
        message: 'Enrollment timed out.',
        timestamp: Date.now()
      };
      emitEnrollmentEvent(pendingEnrollment);
    }

    res.json({
      shouldEnroll: pendingEnrollment.active,
      fingerprintId: pendingEnrollment.fingerprint_id,
      employeeId: pendingEnrollment.employee_id,
      employeeName: pendingEnrollment.employee_name,
      stage: pendingEnrollment.stage
    });
  } catch (err) {
    next(err);
  }
};

export const updateEnrollmentStage = async (req, res, next) => {
  try {
    const { stage, message } = req.body;

    if (pendingEnrollment.active) {
      pendingEnrollment.stage = stage || pendingEnrollment.stage;
      pendingEnrollment.message = message || pendingEnrollment.message;
      emitEnrollmentEvent(pendingEnrollment);
    }

    res.json({ success: true, enrollment: pendingEnrollment });
  } catch (err) {
    next(err);
  }
};

export const completeEnrollment = async (req, res, next) => {
  try {
    const { success, fingerprint_id, employee_id, message } = req.body;

    if (success) {
      const fId = parseInt(fingerprint_id, 10);
      const emp = await dbService.getEmployeeById(employee_id);
      if (emp) {
        await dbService.updateEmployee(emp.id, { fingerprint_id: fId });
      }

      pendingEnrollment = {
        active: false,
        stage: 'success',
        employee_id,
        fingerprint_id: fId,
        message: message || `Fingerprint ID #${fId} successfully enrolled for ${emp?.name || employee_id}!`,
        timestamp: Date.now()
      };
    } else {
      pendingEnrollment = {
        active: false,
        stage: 'failed',
        employee_id,
        fingerprint_id,
        message: message || 'Enrollment failed.',
        timestamp: Date.now()
      };
    }

    emitEnrollmentEvent(pendingEnrollment);

    res.json({
      success: true,
      message: 'Enrollment outcome recorded.',
      enrollment: pendingEnrollment
    });
  } catch (err) {
    next(err);
  }
};

export const cancelEnrollment = async (req, res, next) => {
  try {
    pendingEnrollment = {
      active: false,
      stage: 'cancelled',
      message: 'Enrollment cancelled by user.',
      timestamp: Date.now()
    };

    emitEnrollmentEvent(pendingEnrollment);

    res.json({
      success: true,
      message: 'Enrollment cancelled.'
    });
  } catch (err) {
    next(err);
  }
};

export const getEnrollmentStatus = async (req, res, next) => {
  try {
    res.json({
      success: true,
      enrollment: pendingEnrollment
    });
  } catch (err) {
    next(err);
  }
};

export const handleDevicePing = async (req, res, next) => {
  try {
    const { ip, rssi, sensor_ok, free_heap, version } = req.body;

    deviceStatus = {
      isOnline: true,
      lastSeen: new Date().toISOString(),
      ipAddress: ip || req.ip,
      rssi: rssi || null,
      sensorFound: sensor_ok !== undefined ? Boolean(sensor_ok) : true,
      freeHeap: free_heap || null,
      firmwareVersion: version || '1.0.0-PROD'
    };

    emitHardwareStatus(deviceStatus);

    // Return any pending command to the ESP32 in response!
    res.json({
      success: true,
      serverTime: new Date().toISOString(),
      pendingEnrollment: pendingEnrollment.active ? {
        fingerprintId: pendingEnrollment.fingerprint_id,
        employeeName: pendingEnrollment.employee_name
      } : null
    });
  } catch (err) {
    next(err);
  }
};

export const getHardwareStatus = async (req, res, next) => {
  try {
    const isRecentlyActive = deviceStatus.lastSeen && (Date.now() - new Date(deviceStatus.lastSeen).getTime() < 30000);
    res.json({
      success: true,
      device: {
        ...deviceStatus,
        isOnline: Boolean(isRecentlyActive)
      }
    });
  } catch (err) {
    next(err);
  }
};
