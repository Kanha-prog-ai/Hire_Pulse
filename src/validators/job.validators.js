import { z } from 'zod';

const skillItem = z.object({
  name: z.string().trim().min(1).max(60),
  isRequired: z.boolean().default(true),
});

export const jobSchema = z.object({
  title: z.string().trim().min(3).max(150),
  company: z.string().trim().min(2).max(120),
  description: z.string().trim().min(20, 'Description must be at least 20 characters'),
  location: z.string().trim().max(80).default('Remote'),
  jobType: z.enum(['FULL_TIME', 'INTERNSHIP', 'CONTRACT']).default('FULL_TIME'),
  minCgpa: z.coerce.number().min(0).max(10).default(0),
  minExperience: z.coerce.number().min(0).max(30).default(0),
  skills: z.array(skillItem).min(1, 'Add at least one skill').max(30),
});