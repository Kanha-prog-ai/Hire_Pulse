import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  statusUpdateSchema, bulkStatusSchema, candidateQuerySchema,
} from '../validators/application.validators.js';
import {
  myApplications, getCandidates, exportCsv, updateStatus, bulkUpdateStatus,
} from '../controllers/application.controller.js';

const router = Router();

router.use(authenticate);

// Student
router.get('/mine', authorize('STUDENT'), myApplications);

// Recruiter / Admin
router.use(authorize('RECRUITER', 'ADMIN'));
router.get('/job/:jobId', validate(candidateQuerySchema, 'query'), getCandidates);
router.get('/job/:jobId/export', validate(candidateQuerySchema, 'query'), exportCsv);
router.patch('/bulk-status', validate(bulkStatusSchema), bulkUpdateStatus);
router.patch('/:id/status', validate(statusUpdateSchema), updateStatus);

export default router;