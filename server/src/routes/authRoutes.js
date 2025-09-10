import { Router } from 'express';
import { register, login, me } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

// Public
router.post('/login', login);

// Register can be used by admin (protected) or opened for student self-signup if desired
router.post('/register', protect, register);

// Current user
router.get('/me', protect, me);

export default router;
