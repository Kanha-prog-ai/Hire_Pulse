import fs from 'fs/promises';
import { z } from 'zod';
import { GoogleGenerativeAI } from '@google/generative-ai';
// Import the inner file: the package's index.js tries to read a test PDF under ESM
import pdfParse from 'pdf-parse/lib/pdf-parse.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { canonicalSkill } from '../utils/skillsList.js';
import { extractSkillsByKeyword, extractExperienceYears } from './keywordExtractor.js';

export async function extractPdfText(filePath) {
  const buffer = await fs.readFile(filePath);
  const data = await pdfParse(buffer);
  const text = (data.text || '').trim();
  if (text.length < 50) {
    throw new AppError('Could not read text from this PDF (is it a scanned image?)', 422);
  }
  return text;
}

const geminiSchema = z.object({
  skills: z.array(z.string()),
  experience_years: z.number().min(0).max(40),
});

async function parseWithGemini(text) {
  const genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({
    model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    generationConfig: { responseMimeType: 'application/json', temperature: 0 },
  });

  const prompt =
    'Extract data from this resume. Reply with JSON only, in this exact shape: ' +
    '{"skills": ["technical skills, tools, languages, frameworks"], ' +
    '"experience_years": <total professional work experience in years as a number, 0 for freshers>}. ' +
    'Do not count college years as experience.\n\nRESUME:\n' +
    text.slice(0, 12000);

  const result = await model.generateContent(prompt);
  return geminiSchema.parse(JSON.parse(result.response.text()));
}

// Returns { skills, experienceYears, method }
export async function analyzeResume(text) {
  const keywordSkills = extractSkillsByKeyword(text);
  const keywordExp = extractExperienceYears(text);

  if (env.GEMINI_API_KEY) {
    try {
      const ai = await parseWithGemini(text);
      const aiSkills = ai.skills.map(canonicalSkill).filter(Boolean);
      return {
        skills: [...new Set([...aiSkills, ...keywordSkills])],
        experienceYears: ai.experience_years,
        method: 'gemini',
      };
    } catch (err) {
      console.warn('Gemini parsing failed, using keyword fallback:', err.message);
    }
  }
  return { skills: keywordSkills, experienceYears: keywordExp, method: 'keyword' };
}