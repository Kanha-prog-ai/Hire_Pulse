// Transparent scoring: each part has a fixed weight.
//   Required skills  : 70 points
//   Nice-to-have     : 20 points
//   Experience       : 10 points
// A part is skipped if the job does not ask for it, and the rest is rescaled to 100.
export const WEIGHTS = { required: 70, optional: 20, experience: 10 };

const norm = (s) => String(s).trim().toLowerCase();
const round2 = (n) => Math.round(n * 100) / 100;

export function computeMatch({
  studentSkills = [],
  jobSkills = [], // [{ name, isRequired }]
  studentExperience = 0,
  minExperience = 0,
  studentCgpa = null,
  minCgpa = 0,
}) {
  const have = new Set(studentSkills.map(norm));

  const required = jobSkills.filter((s) => s.isRequired);
  const optional = jobSkills.filter((s) => !s.isRequired);

  const split = (list) => ({
    matched: list.filter((s) => have.has(norm(s.name))).map((s) => s.name),
    missing: list.filter((s) => !have.has(norm(s.name))).map((s) => s.name),
  });
  const req = split(required);
  const opt = split(optional);

  const parts = [];
  if (required.length)
    parts.push({ key: 'required', weight: WEIGHTS.required, ratio: req.matched.length / required.length });
  if (optional.length)
    parts.push({ key: 'optional', weight: WEIGHTS.optional, ratio: opt.matched.length / optional.length });
  if (minExperience > 0)
    parts.push({ key: 'experience', weight: WEIGHTS.experience, ratio: Math.min(1, studentExperience / minExperience) });

  const totalWeight = parts.reduce((t, p) => t + p.weight, 0);
  const score = totalWeight
    ? round2((parts.reduce((t, p) => t + p.weight * p.ratio, 0) / totalWeight) * 100)
    : 0;

  // CGPA is an eligibility rule, not part of the score
  const reasons = [];
  if (studentCgpa !== null && Number(studentCgpa) < Number(minCgpa)) {
    reasons.push(`CGPA ${studentCgpa} is below the minimum ${minCgpa}`);
  }

  return {
    score,
    matchedSkills: [...req.matched, ...opt.matched],
    missingRequired: req.missing,
    missingOptional: opt.missing,
    breakdown: parts.map((p) => ({
      part: p.key,
      weight: p.weight,
      ratio: round2(p.ratio),
      points: round2((p.weight * p.ratio * 100) / totalWeight),
    })),
    eligible: reasons.length === 0,
    reasons,
  };
}