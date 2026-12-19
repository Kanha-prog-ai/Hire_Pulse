import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { uploadResume } from '../middleware/upload.js';
import { profileSchema } from '../validators/student.validators.js';
import { getProfile, saveProfile, uploadResumeFile } from '../controllers/student.controller.js';

const router = Router();

router.use(authenticate, authorize('STUDENT'));

router.get('/profile', getProfile);
router.put('/profile', validate(profileSchema), saveProfile);
router.post('/resume', uploadResume, uploadResumeFile);

export default router;