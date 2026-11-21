import { Router } from 'express';
import {
  getEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  getNextFingerprintId
} from '../controllers/employeeController.js';
import { authenticateAdmin } from '../middleware/auth.js';

const router = Router();

// Protect all employee routes with Admin auth
router.use(authenticateAdmin);

router.get('/', getEmployees);
router.get('/next-fingerprint-id', getNextFingerprintId);
router.get('/:id', getEmployeeById);
router.post('/', createEmployee);
router.put('/:id', updateEmployee);
router.delete('/:id', deleteEmployee);

export default router;
