import { SKILLS } from '../utils/skillsList.js';

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Build one regex per skill. The lookarounds stop "java" matching inside "javascript"
// and "sql" matching inside "mysql", but still allow "Node.js." at the end of a sentence.
const matchers = Object.entries(SKILLS).map(([name, aliases]) => {
  const parts = [name.toLowerCase(), ...aliases].map(escape).join('|');
  return [name, new RegExp(`(?<![a-z0-9+#])(?:${parts})(?![a-z0-9+#])`, 'i')];
});

export function extractSkillsByKeyword(text) {
  return matchers.filter(([, re]) => re.test(text)).map(([name]) => name);
}

// Looks for phrases like "2 years of experience"
export function extractExperienceYears(text) {
  const re = /(\d+(?:\.\d+)?)\+?\s*(?:years?|yrs?)(?:\s+of)?\s+(?:\w+\s+)?experience/gi;
  let max = 0;
  for (const m of text.matchAll(re)) max = Math.max(max, parseFloat(m[1]));
  return Math.min(max, 15);
}