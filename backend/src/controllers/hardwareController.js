import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { dbService } from '../services/dbService.js';
import { emitEnrollmentEvent, emitHardwareStatus } from '../config/socket.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '../../data');
const HARDWARE_CONFIG_FILE = path.join(DATA_DIR, 'hardware_config.json');
const FIRMWARE_INO_FILE = path.join(__dirname, '../../../hardware/esp32_attendance_system/esp32_attendance_system.ino');

const getLocalIpAddress = () => {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return '192.168.1.100';
};

const readHardwareConfig = () => {
  const defaultIp = getLocalIpAddress();
  const defaults = {
    wifi_ssid: '',
    wifi_password: '',
    server_url: `http://${defaultIp}:5000`,
    pending_sync: false,
    updated_at: null
  };
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(HARDWARE_CONFIG_FILE)) {
      fs.writeFileSync(HARDWARE_CONFIG_FILE, JSON.stringify(defaults, null, 2));
      return defaults;
    }
    return { ...defaults, ...JSON.parse(fs.readFileSync(HARDWARE_CONFIG_FILE, 'utf-8')) };
  } catch (err) {
    console.error('Error reading hardware config:', err);
    return defaults;
  }
};

const writeHardwareConfig = (config) => {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(HARDWARE_CONFIG_FILE, JSON.stringify(config, null, 2));
};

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

    const hwConfig = readHardwareConfig();
    let configUpdate = null;
    if (hwConfig.pending_sync && hwConfig.wifi_ssid && hwConfig.server_url) {
      configUpdate = {
        wifi_ssid: hwConfig.wifi_ssid,
        wifi_password: hwConfig.wifi_password || '',
        server_url: hwConfig.server_url
      };
      // Mark synced once delivered to ESP32
      writeHardwareConfig({ ...hwConfig, pending_sync: false });
    }

    // Return any pending command to the ESP32 in response!
    res.json({
      success: true,
      serverTime: new Date().toISOString(),
      pendingEnrollment: pendingEnrollment.active ? {
        fingerprintId: pendingEnrollment.fingerprint_id,
        employeeName: pendingEnrollment.employee_name,
        employeeId: pendingEnrollment.employee_id
      } : null,
      configUpdate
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

export const getHardwareConfig = async (req, res, next) => {
  try {
    const config = readHardwareConfig();
    res.json({
      success: true,
      data: {
        ...config,
        detected_local_ip: getLocalIpAddress()
      }
    });
  } catch (err) {
    next(err);
  }
};

export const updateHardwareConfig = async (req, res, next) => {
  try {
    const { wifi_ssid, wifi_password, server_url } = req.body;

    if (!wifi_ssid || !server_url) {
      return res.status(400).json({
        success: false,
        message: 'WiFi SSID and System Server URL are required.'
      });
    }

    const updated = {
      wifi_ssid: wifi_ssid.trim(),
      wifi_password: wifi_password !== undefined ? wifi_password : '',
      server_url: server_url.trim().replace(/\/+$/, ''),
      pending_sync: true,
      updated_at: new Date().toISOString()
    };

    writeHardwareConfig(updated);

    res.json({
      success: true,
      message: 'ESP32 WiFi & Server IP saved. Changes will sync automatically to ESP32.',
      data: {
        ...updated,
        detected_local_ip: getLocalIpAddress()
      }
    });
  } catch (err) {
    next(err);
  }
};

export const downloadConfiguredFirmware = async (req, res, next) => {
  try {
    if (!fs.existsSync(FIRMWARE_INO_FILE)) {
      return res.status(404).json({
        success: false,
        message: 'Firmware template file not found.'
      });
    }

    const hwConfig = readHardwareConfig();
    const settings = await dbService.getSettings();
    const apiKey = settings?.device_api_key || 'esp32_biometric_device_secret_2026';

    let code = fs.readFileSync(FIRMWARE_INO_FILE, 'utf-8');
    const escapeCpp = (val) => String(val || '').replace(/\\/g, '\\\\').replace(/"/g, '\\"');

    if (hwConfig.wifi_ssid) {
      code = code.replace(
        /const char\* DEFAULT_WIFI_SSID\s*=\s*"[^"]*";/,
        `const char* DEFAULT_WIFI_SSID     = "${escapeCpp(hwConfig.wifi_ssid)}";`
      );
      code = code.replace(
        /const char\* DEFAULT_WIFI_PASSWORD\s*=\s*"[^"]*";/,
        `const char* DEFAULT_WIFI_PASSWORD = "${escapeCpp(hwConfig.wifi_password)}";`
      );
    }

    if (hwConfig.server_url) {
      code = code.replace(
        /const char\* DEFAULT_BACKEND_URL\s*=\s*"[^"]*";/,
        `const char* DEFAULT_BACKEND_URL   = "${escapeCpp(hwConfig.server_url)}";`
      );
    }

    code = code.replace(
      /const char\* DEVICE_API_KEY\s*=\s*"[^"]*";/,
      `const char* DEVICE_API_KEY   = "${escapeCpp(apiKey)}";`
    );

    res.setHeader('Content-Disposition', 'attachment; filename=esp32_attendance_system.ino');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.send(code);
  } catch (err) {
    next(err);
  }
};
