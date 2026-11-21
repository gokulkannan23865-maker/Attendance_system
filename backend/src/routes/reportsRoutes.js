import { Router } from 'express';
import { getAttendanceReport, getPayrollReport } from '../controllers/reportsController.js';
import { authenticateAdmin } from '../middleware/auth.js';

const router = Router();

router.use(authenticateAdmin);

router.get('/attendance', getAttendanceReport);
router.get('/payroll', getPayrollReport);

export default router;
