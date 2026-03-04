import { Job, Candidate, Evaluation, Interview } from '@/types/hiring';
import { v4 as uuidv4 } from 'uuid';

const STORAGE_KEYS = {
  JOBS: 'hiring_jobs',
  CANDIDATES: 'hiring_candidates',
  EVALUATIONS: 'hiring_evaluations',
  INTERVIEWS: 'hiring_interviews',
};

function getItems<T>(key: string): T[] {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : [];
}

function setItems<T>(key: string, items: T[]): void {
  localStorage.setItem(key, JSON.stringify(items));
}

// Jobs
export function getJobs(): Job[] {
  return getItems<Job>(STORAGE_KEYS.JOBS);
}

export function getJob(id: string): Job | undefined {
  return getJobs().find(j => j.id === id);
}

export function createJob(job: Omit<Job, 'id' | 'applicantsCount' | 'createdAt' | 'updatedAt'>): Job {
  const newJob: Job = {
    ...job,
    id: uuidv4(),
    applicantsCount: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  const jobs = getJobs();
  jobs.push(newJob);
  setItems(STORAGE_KEYS.JOBS, jobs);
  return newJob;
}

export function updateJob(id: string, updates: Partial<Job>): Job | undefined {
  const jobs = getJobs();
  const idx = jobs.findIndex(j => j.id === id);
  if (idx === -1) return undefined;
  jobs[idx] = { ...jobs[idx], ...updates, updatedAt: new Date().toISOString() };
  setItems(STORAGE_KEYS.JOBS, jobs);
  return jobs[idx];
}

export function deleteJob(id: string): void {
  setItems(STORAGE_KEYS.JOBS, getJobs().filter(j => j.id !== id));
}

// Candidates
export function getCandidates(): Candidate[] {
  return getItems<Candidate>(STORAGE_KEYS.CANDIDATES);
}

export function getCandidate(id: string): Candidate | undefined {
  return getCandidates().find(c => c.id === id);
}

export function addCandidate(candidate: Omit<Candidate, 'id' | 'createdAt' | 'updatedAt'>): Candidate {
  const newCandidate: Candidate = {
    ...candidate,
    id: uuidv4(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  const candidates = getCandidates();
  candidates.push(newCandidate);
  setItems(STORAGE_KEYS.CANDIDATES, candidates);
  return newCandidate;
}

export function updateCandidate(id: string, updates: Partial<Candidate>): Candidate | undefined {
  const candidates = getCandidates();
  const idx = candidates.findIndex(c => c.id === id);
  if (idx === -1) return undefined;
  candidates[idx] = { ...candidates[idx], ...updates, updatedAt: new Date().toISOString() };
  setItems(STORAGE_KEYS.CANDIDATES, candidates);
  return candidates[idx];
}

export function deleteCandidate(id: string): void {
  setItems(STORAGE_KEYS.CANDIDATES, getCandidates().filter(c => c.id !== id));
}

// Evaluations
export function getEvaluations(): Evaluation[] {
  return getItems<Evaluation>(STORAGE_KEYS.EVALUATIONS);
}

export function addEvaluation(evaluation: Omit<Evaluation, 'id' | 'createdAt'>): Evaluation {
  const newEval: Evaluation = {
    ...evaluation,
    id: uuidv4(),
    createdAt: new Date().toISOString(),
  };
  const evals = getEvaluations();
  evals.push(newEval);
  setItems(STORAGE_KEYS.EVALUATIONS, evals);
  return newEval;
}

export function deleteEvaluation(id: string): void {
  const evaluations = getEvaluations();
  const updated = evaluations.filter(e => e.id !== id);
  setItems(STORAGE_KEYS.EVALUATIONS, updated);
}

// Interviews
export function getInterviews(): Interview[] {
  return getItems<Interview>(STORAGE_KEYS.INTERVIEWS);
}

export function addInterview(interview: Omit<Interview, 'id' | 'createdAt'>): Interview {
  const newInterview: Interview = {
    ...interview,
    id: uuidv4(),
    createdAt: new Date().toISOString(),
  };
  const interviews = getInterviews();
  interviews.push(newInterview);
  setItems(STORAGE_KEYS.INTERVIEWS, interviews);
  return newInterview;
}

export function updateInterview(id: string, updates: Partial<Interview>): Interview | undefined {
  const interviews = getInterviews();
  const idx = interviews.findIndex(i => i.id === id);
  if (idx === -1) return undefined;
  interviews[idx] = { ...interviews[idx], ...updates };
  setItems(STORAGE_KEYS.INTERVIEWS, interviews);
  return interviews[idx];
}

export function deleteInterview(id: string): void {
  const interviews = getInterviews();
  const updated = interviews.filter(i => i.id !== id);
  setItems(STORAGE_KEYS.INTERVIEWS, updated);
}

// Increment applicant count
export function incrementApplicantCount(jobId: string): void {
  const jobs = getJobs();
  const idx = jobs.findIndex(j => j.id === jobId);
  if (idx !== -1) {
    jobs[idx].applicantsCount += 1;
    jobs[idx].updatedAt = new Date().toISOString();
    setItems(STORAGE_KEYS.JOBS, jobs);
  }
}

export function decrementApplicantCount(jobId: string): void {
  const jobs = getJobs();
  const idx = jobs.findIndex(j => j.id === jobId);
  if (idx !== -1 && jobs[idx].applicantsCount > 0) {
    jobs[idx].applicantsCount -= 1;
    jobs[idx].updatedAt = new Date().toISOString();
    setItems(STORAGE_KEYS.JOBS, jobs);
  }
}
