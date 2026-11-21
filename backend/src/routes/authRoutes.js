import { Router } from 'express';
import { login, register, getMe } from '../controllers/authController.js';
import { authenticateAdmin } from '../middleware/auth.js';

const router = Router();

router.post('/login', login);
router.post('/register', register);
router.get('/me', authenticateAdmin, getMe);

export default router;
