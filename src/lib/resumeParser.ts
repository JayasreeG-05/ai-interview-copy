  import * as pdfjsLib from "pdfjs-dist";
import pdfWorker from "pdfjs-dist/build/pdf.worker?url";
import { SkillMatch } from "@/types/hiring";

// ✅ Correct worker setup (DO NOT override this)
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

/* --------------------------------------------------
   PDF TEXT EXTRACTION
-------------------------------------------------- */

export async function extractTextFromPDF(file: File): Promise<string> {
  try {
    const arrayBuffer = await file.arrayBuffer();

    const loadingTask = pdfjsLib.getDocument({
      data: arrayBuffer,
      useWorkerFetch: false,
      isEvalSupported: false,
    });

    const pdf = await loadingTask.promise;

    let fullText = "";

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();

      const pageText = textContent.items
        .map((item: any) => item.str)
        .join(" ");

      fullText += pageText + "\n";
    }

    const cleaned = fullText.replace(/\s+/g, " ").trim();

    if (!cleaned || cleaned.length < 30) {
      throw new Error("Resume text extraction failed");
    }

    return cleaned;
  } catch (error) {
    console.error("PDF extraction failed:", error);
    throw error;
  }
}

/* --------------------------------------------------
   SKILL EXTRACTION
-------------------------------------------------- */

const KNOWN_SKILLS = [
  "javascript","typescript","react","angular","vue","node.js","nodejs","express",
  "python","django","flask","fastapi","java","spring","spring boot","hibernate",
  "c++","c#",".net","asp.net","rust","go","golang","ruby","rails",
  "php","laravel","swift","kotlin","flutter","dart","react native",
  "sql","mysql","postgresql","mongodb","redis","elasticsearch","cassandra",
  "aws","azure","gcp","google cloud","docker","kubernetes","terraform",
  "ci/cd","jenkins","github actions","gitlab ci","circleci",
  "html","css","sass","tailwind","bootstrap","material ui",
  "graphql","rest","restful","api","microservices","grpc",
  "git","agile","scrum","jira","confluence",
  "machine learning","deep learning","tensorflow","pytorch","nlp",
  "data analysis","data science","pandas","numpy","spark","hadoop",
  "linux","unix","bash","powershell","security","oauth","jwt",
];

export function extractSkillsFromText(text: string): string[] {
  const lowerText = text.toLowerCase();
  const found: string[] = [];

  for (const skill of KNOWN_SKILLS) {
    const regex = new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
    if (regex.test(lowerText)) {
      found.push(skill);
    }
  }

  return [...new Set(found)];
}

/* --------------------------------------------------
   NAME EXTRACTION (IMPROVED)
-------------------------------------------------- */

export function extractNameFromResume(text: string): string {
  if (!text) return "Unknown Candidate";

  // Take first 200 characters only (name always appears at top)
  const firstPart = text.substring(0, 200);

  // Remove emails
  let cleaned = firstPart.replace(/\S+@\S+\.\S+/g, "");

  // Remove phone numbers
  cleaned = cleaned.replace(/\d{6,}/g, "");

  // Remove links
  cleaned = cleaned.replace(/https?:\/\/\S+/g, "");

  // Remove extra symbols
  cleaned = cleaned.replace(/[^a-zA-Z\s.]/g, " ");

  // Split words
  const words = cleaned
    .split(/\s+/)
    .filter(w => w.length > 1);

  if (words.length === 0) return "Unknown Candidate";

  // Take first 1 or 2 words as name
  const nameWords = words.slice(0, 2);

  return nameWords
    .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}
/* --------------------------------------------------
   CONTACT EXTRACTION
-------------------------------------------------- */

export function extractEmailFromResume(text: string): string {
  const match = text.match(/[\w.+-]+@[\w-]+\.[\w.-]+/);
  return match ? match[0] : "";
}

export function extractPhoneFromResume(text: string): string {
  const match = text.match(/(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/);
  return match ? match[0] : "";
}

/* --------------------------------------------------
   EXPERIENCE
-------------------------------------------------- */

export function extractExperienceYears(text: string): number {
  const patterns = [
    /(\d+)\+?\s*years?\s*(?:of\s+)?(?:experience|exp)/i,
    /(\d+)\s*yrs?\s*(?:of\s+)?experience/i,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return parseInt(match[1], 10);
  }

  return 0;
}

/* --------------------------------------------------
   EDUCATION
-------------------------------------------------- */

export function extractEducation(text: string): string {
  const lower = text.toLowerCase();

  if (/ph\.?d|doctorate/.test(lower)) return "PhD";
  if (/master|mba|m\.tech|mtech|m\.s/.test(lower)) return "Master's";
  if (/bachelor|b\.tech|btech|b\.e|b\.sc|bsc/.test(lower)) return "Bachelor's";
  if (/diploma/.test(lower)) return "Diploma";

  return "Not specified";
}

/* --------------------------------------------------
   EVALUATION
-------------------------------------------------- */

export function evaluateCandidate(
  candidateSkills: string[],
  requiredSkills: string[],
  preferredSkills: string[]
): { score: number; skillMatches: SkillMatch[]; explanation: string } {

  const skillMatches: SkillMatch[] = [];
  let requiredMatched = 0;
  let preferredMatched = 0;

  const lowerCandidate = candidateSkills.map(s => s.toLowerCase());

  for (const skill of requiredSkills) {
    const found = lowerCandidate.includes(skill.toLowerCase());
    skillMatches.push({ skill, found, confidence: found ? 0.9 : 0.1 });
    if (found) requiredMatched++;
  }

  for (const skill of preferredSkills) {
    const found = lowerCandidate.includes(skill.toLowerCase());
    skillMatches.push({ skill, found, confidence: found ? 0.8 : 0.2 });
    if (found) preferredMatched++;
  }

  const requiredScore = requiredSkills.length
    ? requiredMatched / requiredSkills.length
    : 0;

  const preferredScore = preferredSkills.length
    ? preferredMatched / preferredSkills.length
    : 0;

  const score = Math.round((requiredScore * 0.7 + preferredScore * 0.3) * 100);

  const explanation =
    `Match Score: ${score}%.\n` +
    `Required matched: ${requiredMatched}/${requiredSkills.length}.\n` +
    `Preferred matched: ${preferredMatched}/${preferredSkills.length}.\n` +
    `Evaluation based purely on skills matching.`;

  return { score, skillMatches, explanation };
}

/* --------------------------------------------------
   MEETING LINK (FRONTEND MOCK)
-------------------------------------------------- */

export function generateMeetingLink(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz";
  const rand = (len: number) =>
    Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join("");

  return `https://meet.google.com/${rand(3)}-${rand(4)}-${rand(3)}`;
}

export function generateGoogleMeetLink(): string {
  const randomCode = () =>
    Math.random().toString(36).substring(2, 5);

  return `https://meet.google.com/${randomCode()}-${randomCode()}-${randomCode()}`;
}