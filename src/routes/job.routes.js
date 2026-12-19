import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { jobSchema } from '../validators/job.validators.js';
import { createJob, listJobs, getJobMatch, myJobs, closeJob } from '../controllers/job.controller.js';
import { applyToJob } from '../controllers/application.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', listJobs);
router.get('/mine', authorize('RECRUITER', 'ADMIN'), myJobs); // must be before '/:id/...'
router.post('/', authorize('RECRUITER', 'ADMIN'), validate(jobSchema), createJob);
router.get('/:id/match', authorize('STUDENT'), getJobMatch);
router.post('/:id/apply', authorize('STUDENT'), applyToJob);
router.patch('/:id/close', authorize('RECRUITER', 'ADMIN'), closeJob);

export default router;