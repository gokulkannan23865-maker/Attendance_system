import { Router } from 'express';
import {
  startEnrollment,
  pollEnrollment,
  updateEnrollmentStage,
  completeEnrollment,
  cancelEnrollment,
  getEnrollmentStatus,
  handleDevicePing,
  getHardwareStatus,
  getHardwareConfig,
  updateHardwareConfig,
  downloadConfiguredFirmware
} from '../controllers/hardwareController.js';
import { verifyHardwareOrAdmin } from '../middleware/apiKey.js';
import { authenticateAdmin } from '../middleware/auth.js';

const router = Router();

// ESP32 Heartbeat / Ping
router.post('/ping', verifyHardwareOrAdmin, handleDevicePing);

// Enrollment endpoints
router.post('/enroll/start', authenticateAdmin, startEnrollment);
router.get('/enroll/poll', verifyHardwareOrAdmin, pollEnrollment);
router.post('/enroll/stage', verifyHardwareOrAdmin, updateEnrollmentStage);
router.post('/enroll/complete', verifyHardwareOrAdmin, completeEnrollment);
router.post('/enroll/cancel', authenticateAdmin, cancelEnrollment);
router.get('/enroll/status', authenticateAdmin, getEnrollmentStatus);

// Device status & WiFi/IP config for frontend
router.get('/status', authenticateAdmin, getHardwareStatus);
router.get('/config', authenticateAdmin, getHardwareConfig);
router.put('/config', authenticateAdmin, updateHardwareConfig);
router.get('/firmware', authenticateAdmin, downloadConfiguredFirmware);

export default router;
