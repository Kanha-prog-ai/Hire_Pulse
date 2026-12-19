import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import { overview, jobAnalytics } from '../controllers/analytics.controller.js';

const router = Router();

router.use(authenticate, authorize('RECRUITER', 'ADMIN'));

router.get('/overview', overview);
router.get('/job/:jobId', jobAnalytics);

export default router;