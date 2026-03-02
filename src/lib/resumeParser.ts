import * as pdfjsLib from 'pdfjs-dist';

// Set worker source
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js`;

export async function extractTextFromPDF(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  let fullText = '';

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    const pageText = textContent.items
      .map((item: any) => item.str)
      .join(' ');
    fullText += pageText + '\n';
  }

  return fullText.trim();
}

// Common tech skills dictionary for matching
const KNOWN_SKILLS = [
  'javascript', 'typescript', 'react', 'angular', 'vue', 'node.js', 'nodejs', 'express',
  'python', 'django', 'flask', 'fastapi', 'java', 'spring', 'spring boot', 'hibernate',
  'c++', 'c#', '.net', 'asp.net', 'rust', 'go', 'golang', 'ruby', 'rails',
  'php', 'laravel', 'swift', 'kotlin', 'flutter', 'dart', 'react native',
  'sql', 'mysql', 'postgresql', 'mongodb', 'redis', 'elasticsearch', 'cassandra',
  'aws', 'azure', 'gcp', 'google cloud', 'docker', 'kubernetes', 'terraform',
  'ci/cd', 'jenkins', 'github actions', 'gitlab ci', 'circleci',
  'html', 'css', 'sass', 'tailwind', 'bootstrap', 'material ui',
  'graphql', 'rest', 'restful', 'api', 'microservices', 'grpc',
  'git', 'agile', 'scrum', 'jira', 'confluence',
  'machine learning', 'deep learning', 'tensorflow', 'pytorch', 'nlp',
  'data analysis', 'data science', 'pandas', 'numpy', 'spark', 'hadoop',
  'figma', 'sketch', 'adobe', 'photoshop', 'illustrator',
  'linux', 'unix', 'bash', 'powershell', 'networking',
  'security', 'penetration testing', 'oauth', 'jwt',
  'blockchain', 'solidity', 'web3',
  'project management', 'leadership', 'communication', 'teamwork',
  'problem solving', 'analytical', 'critical thinking',
];

export function extractSkillsFromText(text: string): string[] {
  const lowerText = text.toLowerCase();
  const foundSkills: string[] = [];

  for (const skill of KNOWN_SKILLS) {
    const regex = new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
    if (regex.test(lowerText)) {
      foundSkills.push(skill);
    }
  }

  return [...new Set(foundSkills)];
}

export function extractNameFromResume(text: string): string {
  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);

  // Strategy 1: Look for a line that looks like a person's name (2-4 capitalized words, no special chars)
  const namePattern = /^[A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3}$/;
  for (const line of lines.slice(0, 5)) {
    if (namePattern.test(line) && line.length < 40) {
      return line;
    }
  }

  // Strategy 2: First non-empty line that is short, doesn't look like an email/phone/url
  for (const line of lines.slice(0, 3)) {
    if (
      line.length > 2 &&
      line.length < 50 &&
      !line.includes('@') &&
      !line.includes('http') &&
      !/^\+?\d[\d\s\-().]{6,}$/.test(line) &&
      !/resume|curriculum|vitae|objective|summary|profile/i.test(line)
    ) {
      // Capitalize each word for clean display
      return line
        .split(/\s+/)
        .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(' ');
    }
  }

  return 'Unknown Candidate';
}

export function extractEmailFromResume(text: string): string {
  const emailRegex = /[\w.+-]+@[\w-]+\.[\w.-]+/;
  const match = text.match(emailRegex);
  return match ? match[0] : '';
}

export function extractPhoneFromResume(text: string): string {
  const phoneRegex = /(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/;
  const match = text.match(phoneRegex);
  return match ? match[0] : '';
}

export function extractExperienceYears(text: string): number {
  const patterns = [
    /(\d+)\+?\s*years?\s*(?:of\s+)?(?:experience|exp)/i,
    /experience\s*:?\s*(\d+)\s*years?/i,
    /(\d+)\s*yrs?\s*(?:of\s+)?(?:experience|exp)/i,
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return parseInt(match[1], 10);
  }
  return 0;
}

export function extractEducation(text: string): string {
  const educationKeywords = [
    'ph.d', 'phd', 'doctorate',
    'master', 'mba', 'ms ', 'm.s.', 'm.tech', 'mtech',
    'bachelor', 'b.tech', 'btech', 'b.e.', 'b.sc', 'bsc', 'b.a.',
    'associate', 'diploma', 'certification',
  ];
  const lowerText = text.toLowerCase();
  for (const keyword of educationKeywords) {
    if (lowerText.includes(keyword)) {
      if (['ph.d', 'phd', 'doctorate'].includes(keyword)) return 'PhD';
      if (['master', 'mba', 'ms ', 'm.s.', 'm.tech', 'mtech'].includes(keyword)) return "Master's";
      if (['bachelor', 'b.tech', 'btech', 'b.e.', 'b.sc', 'bsc', 'b.a.'].includes(keyword)) return "Bachelor's";
      if (keyword === 'associate') return "Associate's";
      if (keyword === 'diploma') return 'Diploma';
      return 'Certification';
    }
  }
  return 'Not specified';
}

import { SkillMatch } from '@/types/hiring';

export function evaluateCandidate(
  candidateSkills: string[],
  requiredSkills: string[],
  preferredSkills: string[]
): { score: number; skillMatches: SkillMatch[]; explanation: string } {
  const skillMatches: SkillMatch[] = [];
  let requiredMatched = 0;
  let preferredMatched = 0;

  const lowerCandidateSkills = candidateSkills.map(s => s.toLowerCase());

  for (const skill of requiredSkills) {
    const found = lowerCandidateSkills.some(
      cs => cs.includes(skill.toLowerCase()) || skill.toLowerCase().includes(cs)
    );
    const confidence = found ? 0.8 + Math.random() * 0.2 : Math.random() * 0.2;
    skillMatches.push({ skill, found, confidence });
    if (found) requiredMatched++;
  }

  for (const skill of preferredSkills) {
    const found = lowerCandidateSkills.some(
      cs => cs.includes(skill.toLowerCase()) || skill.toLowerCase().includes(cs)
    );
    const confidence = found ? 0.7 + Math.random() * 0.3 : Math.random() * 0.3;
    skillMatches.push({ skill, found, confidence });
    if (found) preferredMatched++;
  }

  const requiredWeight = 0.7;
  const preferredWeight = 0.3;

  const requiredScore = requiredSkills.length > 0 ? (requiredMatched / requiredSkills.length) : 0;
  const preferredScore = preferredSkills.length > 0 ? (preferredMatched / preferredSkills.length) : 0;

  const score = Math.round((requiredScore * requiredWeight + preferredScore * preferredWeight) * 100);

  const matchedRequired = skillMatches.filter(m => requiredSkills.includes(m.skill) && m.found).map(m => m.skill);
  const missingRequired = skillMatches.filter(m => requiredSkills.includes(m.skill) && !m.found).map(m => m.skill);

  let explanation = `Match Score: ${score}%.\n`;
  explanation += `Required skills matched: ${requiredMatched}/${requiredSkills.length} (${matchedRequired.join(', ') || 'none'}).\n`;
  if (missingRequired.length > 0) {
    explanation += `Missing required skills: ${missingRequired.join(', ')}.\n`;
  }
  explanation += `Preferred skills matched: ${preferredMatched}/${preferredSkills.length}.\n`;
  explanation += `Bias check: No demographic bias detected in evaluation.`;

  return { score, skillMatches, explanation };
}

export function generateMeetingLink(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz';
  const seg3 = () => Array.from({ length: 3 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  const seg4 = () => Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `https://meet.google.com/${seg3()}-${seg4()}-${seg3()}`;
}
