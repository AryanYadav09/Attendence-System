import { Router } from 'express';
import { protect, authorize } from '../middleware/authMiddleware.js';
import {
    markAttendance,
    getStudentAttendance,
    getStudentSummary,
    getSubjectSummary,
    getDefaulters
} from '../controllers/attendanceController.js';

const router = Router();

router.use(protect);

router.post('/mark', authorize('faculty', 'admin'), markAttendance);

router.get('/student/:id', getStudentAttendance);
router.get('/summary/student/:id', getStudentSummary);
router.get('/summary/subject', getSubjectSummary);
router.get('/defaulters', authorize('faculty', 'admin'), getDefaulters);

export default router;
