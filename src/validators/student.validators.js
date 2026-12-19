import { z } from 'zod';

export const profileSchema = z.object({
  cgpa: z.coerce.number().min(0).max(10),
  branch: z.string().trim().min(2).max(60),
  graduationYear: z.coerce.number().int().min(2020).max(2040),
  skills: z.array(z.string().trim().min(1).max(60)).max(60).optional(),
});