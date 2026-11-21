import { Router } from 'express';
import {
  generateMonthlyPayroll,
  getPayrollList,
  updatePayrollRecord,
  getPayslip
} from '../controllers/payrollController.js';
import { authenticateAdmin } from '../middleware/auth.js';

const router = Router();

router.use(authenticateAdmin);

router.post('/generate', generateMonthlyPayroll);
router.get('/', getPayrollList);
router.put('/:id', updatePayrollRecord);
router.get('/payslip/:employee_id/:month/:year', getPayslip);

export default router;
