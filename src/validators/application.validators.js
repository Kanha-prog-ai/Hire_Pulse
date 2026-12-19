import { z } from 'zod';

const status = z.enum(['APPLIED', 'SHORTLISTED', 'INTERVIEW', 'OFFERED', 'REJECTED']);

export const statusUpdateSchema = z.object({ status });

export const bulkStatusSchema = z.object({
  applicationIds: z.array(z.coerce.number().int().positive()).min(1).max(200),
  status,
});

// Recruiter filters. Query strings arrive as text, so numbers are coerced.
export const candidateQuerySchema = z.object({
  minCgpa: z.coerce.number().min(0).max(10).optional(),
  branch: z.string().trim().optional(),
  skills: z.string().trim().optional(), // comma separated: "React,Node.js"
  minScore: z.coerce.number().min(0).max(100).optional(),
  status: status.optional(),
  sort: z.enum(['score', 'cgpa', 'recent']).default('score'),
});