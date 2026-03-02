export interface Job {
  id: string;
  title: string;
  department: string;
  location: string;
  type: 'full-time' | 'part-time' | 'contract' | 'internship';
  description: string;
  requiredSkills: string[];
  preferredSkills: string[];
  minExperience: number;
  maxCandidates: number;
  applicantsCount: number;
  status: 'open' | 'closed' | 'paused';
  createdAt: string;
  updatedAt: string;
}

export interface Candidate {
  id: string;
  name: string;
  email: string;
  phone: string;
  resumeText: string;
  resumeFileName: string;
  extractedSkills: string[];
  experience: number;
  education: string;
  matchedJobId: string | null;
  matchScore: number;
  status: 'pending' | 'screened' | 'eligible' | 'rejected' | 'interviewed' | 'hired';
  biasScore: number;
  evaluationExplanation: string;
  createdAt: string;
  updatedAt: string;
}

export interface Evaluation {
  id: string;
  candidateId: string;
  jobId: string;
  score: number;
  skillMatches: SkillMatch[];
  explanation: string;
  auditLog: string[];
  status: 'pending' | 'completed' | 'reviewed';
  createdAt: string;
}

export interface SkillMatch {
  skill: string;
  found: boolean;
  confidence: number;
}

export interface Interview {
  id: string;
  candidateId: string;
  jobId: string;
  scheduledAt: string;
  duration: number;
  panelMembers: string[];
  meetingLink: string;
  status: 'scheduled' | 'completed' | 'cancelled' | 'no-show';
  feedback: string;
  rating: number | null;
  createdAt: string;
}

export interface DashboardStats {
  totalJobs: number;
  openJobs: number;
  totalCandidates: number;
  eligibleCandidates: number;
  scheduledInterviews: number;
  hiredCount: number;
  averageMatchScore: number;
}
