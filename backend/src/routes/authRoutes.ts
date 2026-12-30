import { Router } from 'express';
import { login, signup } from '../controllers/authController';
import { loginLimiter } from '../middleware/rateLimiter';

const router = Router();

router.post('/signup', signup);
router.post('/login', loginLimiter, login);

export default router;



 

