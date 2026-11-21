import { Router } from 'express';
import { getDashboardSummary } from '../controllers/dashboardController.js';
import { authenticateAdmin } from '../middleware/auth.js';

const router = Router();

router.get('/summary', authenticateAdmin, getDashboardSummary);

export default router;
