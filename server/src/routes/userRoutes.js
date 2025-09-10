import { Router } from 'express';
import { listUsers, updateUser } from '../controllers/userController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);

router.get('/', authorize('admin'), listUsers);
router.patch('/:id', updateUser);

export default router;
