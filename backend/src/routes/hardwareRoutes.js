import { Router } from 'express';
import {
  startEnrollment,
  pollEnrollment,
  updateEnrollmentStage,
  completeEnrollment,
  cancelEnrollment,
  getEnrollmentStatus,
  handleDevicePing,
  getHardwareStatus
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

// Device status for frontend
router.get('/status', authenticateAdmin, getHardwareStatus);

export default router;
