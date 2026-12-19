import { describe, it, expect } from 'vitest';
import { computeMatch } from '../src/services/matchScore.js';
import { extractSkillsByKeyword, extractExperienceYears } from '../src/services/keywordExtractor.js';

const job = [
  { name: 'React', isRequired: true },
  { name: 'Node.js', isRequired: true },
  { name: 'MySQL', isRequired: true },
  { name: 'JWT', isRequired: true },
  { name: 'Docker', isRequired: false },
  { name: 'AWS', isRequired: false },
];

describe('computeMatch', () => {
  it('gives 100 when everything matches', () => {
    const r = computeMatch({ studentSkills: ['React', 'Node.js', 'MySQL', 'JWT', 'Docker', 'AWS'], jobSkills: job });
    expect(r.score).toBe(100);
    expect(r.missingRequired).toEqual([]);
  });

  it('weights required skills 70 and nice-to-have 20', () => {
    // 2/4 required (0.5) and 1/2 optional (0.5) => (35 + 10) / 90 * 100 = 50
    const r = computeMatch({ studentSkills: ['React', 'Node.js', 'Docker'], jobSkills: job });
    expect(r.score).toBe(50);
    expect(r.missingRequired).toEqual(['MySQL', 'JWT']);
    expect(r.missingOptional).toEqual(['AWS']);
  });

  it('ignores case and extra spaces', () => {
    const r = computeMatch({ studentSkills: ['  react ', 'NODE.JS'], jobSkills: [{ name: 'React', isRequired: true }, { name: 'Node.js', isRequired: true }] });
    expect(r.score).toBe(100);
  });

  it('gives 0 when nothing matches', () => {
    expect(computeMatch({ studentSkills: ['Python'], jobSkills: job }).score).toBe(0);
  });

  it('returns 0 for a job with no skills and no experience rule', () => {
    expect(computeMatch({ studentSkills: ['React'], jobSkills: [] }).score).toBe(0);
  });

  it('adds experience as a weighted part', () => {
    const r = computeMatch({
      studentSkills: ['React'],
      jobSkills: [{ name: 'React', isRequired: true }],
      studentExperience: 1,
      minExperience: 2,
    });
    // required 1.0 * 70 + experience 0.5 * 10 = 75 / 80 * 100 = 93.75
    expect(r.score).toBe(93.75);
  });

  it('marks a student ineligible when CGPA is below the minimum', () => {
    const r = computeMatch({ studentSkills: ['React'], jobSkills: job, studentCgpa: 6.5, minCgpa: 7 });
    expect(r.eligible).toBe(false);
    expect(r.reasons[0]).toMatch(/below the minimum/);
  });
});

describe('keyword extractor', () => {
  it('finds skills without confusing java/javascript or sql/mysql', () => {
    const skills = extractSkillsByKeyword('Built apps with JavaScript, React.js, Node.js. Used MySQL and Git.');
    expect(skills).toEqual(expect.arrayContaining(['JavaScript', 'React', 'Node.js', 'MySQL', 'Git']));
    expect(skills).not.toContain('Java');
    expect(skills).not.toContain('SQL');
  });

  it('reads years of experience', () => {
    expect(extractExperienceYears('I have 2 years of experience in web development')).toBe(2);
    expect(extractExperienceYears('Fresher, no work history')).toBe(0);
  });
});