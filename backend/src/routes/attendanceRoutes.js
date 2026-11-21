import { Router } from 'express';
import {
  handleBiometricScan,
  getTodayAttendance,
  getAttendanceHistory,
  manualAttendance,
  deleteAttendance
} from '../controllers/attendanceController.js';
import { authenticateAdmin } from '../middleware/auth.js';
import { verifyHardwareOrAdmin } from '../middleware/apiKey.js';

const router = Router();

// Biometric attendance punch (called by ESP32 or simulation)
router.post('/biometric', verifyHardwareOrAdmin, handleBiometricScan);

// Admin dashboard & reports endpoints
router.get('/today', authenticateAdmin, getTodayAttendance);
router.get('/history', authenticateAdmin, getAttendanceHistory);
router.post('/manual', authenticateAdmin, manualAttendance);
router.delete('/:id', authenticateAdmin, deleteAttendance);

export default router;
