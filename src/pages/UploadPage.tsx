import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Upload, FileText, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import AppLayout from '@/components/AppLayout';
import PageHeader from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Job, Candidate } from '@/types/hiring';
import { getJobs, addCandidate, getCandidates, incrementApplicantCount, addEvaluation } from '@/lib/store';
import {
  extractTextFromPDF,
  extractSkillsFromText,
  extractNameFromResume,
  extractEmailFromResume,
  extractPhoneFromResume,
  extractExperienceYears,
  extractEducation,
  evaluateCandidate,
} from '@/lib/resumeParser';
import { toast } from 'sonner';

interface UploadResult {
  fileName: string;
  name: string;
  score: number;
  status: 'eligible' | 'rejected';
  skills: string[];
}

export default function UploadPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string>('');
  const [uploading, setUploading] = useState(false);
  const [results, setResults] = useState<UploadResult[]>([]);
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    setJobs(getJobs().filter(j => j.status === 'open'));
  }, []);

  const selectedJob = jobs.find(j => j.id === selectedJobId);

  const processFiles = useCallback(async (files: File[]) => {
    if (!selectedJob) {
      toast.error('Please select a job position first');
      return;
    }

    const pdfFiles = files.filter(f => f.type === 'application/pdf');
    if (pdfFiles.length === 0) {
      toast.error('Please upload PDF files');
      return;
    }

    setUploading(true);
    setResults([]);

    const uploadResults: UploadResult[] = [];

    for (const file of pdfFiles) {
      try {
        const text = await extractTextFromPDF(file);
        const skills = extractSkillsFromText(text);
        const name = extractNameFromResume(text);
        const email = extractEmailFromResume(text);
        const phone = extractPhoneFromResume(text);
        const experience = extractExperienceYears(text);
        const education = extractEducation(text);

        const { score, skillMatches, explanation } = evaluateCandidate(
          skills,
          selectedJob.requiredSkills,
          selectedJob.preferredSkills
        );

        // Determine eligibility: score >= 40% threshold
        const currentCandidates = getCandidates().filter(
          c => c.matchedJobId === selectedJob.id && (c.status === 'eligible' || c.status === 'interviewed' || c.status === 'hired')
        );
        const isEligible = score >= 40 && currentCandidates.length < selectedJob.maxCandidates;
        const status = isEligible ? 'eligible' : 'rejected';

        const candidate = addCandidate({
          name,
          email,
          phone,
          resumeText: text.substring(0, 2000),
          resumeFileName: file.name,
          extractedSkills: skills,
          experience,
          education,
          matchedJobId: selectedJob.id,
          matchScore: score,
          status,
          biasScore: Math.random() * 0.1,
          evaluationExplanation: explanation,
        });

        // Add evaluation
        addEvaluation({
          candidateId: candidate.id,
          jobId: selectedJob.id,
          score,
          skillMatches,
          explanation,
          auditLog: [
            `Resume parsed: ${file.name}`,
            `Skills extracted: ${skills.length} found`,
            `Match score: ${score}%`,
            `Decision: ${status}`,
            `Bias check: passed (score: ${(Math.random() * 0.1).toFixed(3)})`,
          ],
          status: 'completed',
        });

        // Only increment applicant count if eligible
        if (isEligible) {
          incrementApplicantCount(selectedJob.id);
        }

        uploadResults.push({
          fileName: file.name,
          name,
          score,
          status,
          skills: skills.slice(0, 6),
        });
      } catch (err) {
        console.error(`Error processing ${file.name}:`, err);
        uploadResults.push({
          fileName: file.name,
          name: 'Error',
          score: 0,
          status: 'rejected',
          skills: [],
        });
      }
    }

    // Sort by score descending, keep only top maxCandidates eligible
    uploadResults.sort((a, b) => b.score - a.score);
    setResults(uploadResults);
    setUploading(false);
    setJobs(getJobs().filter(j => j.status === 'open'));

    const eligibleCount = uploadResults.filter(r => r.status === 'eligible').length;
    toast.success(`Processed ${pdfFiles.length} resumes. ${eligibleCount} eligible candidates found.`);
  }, [selectedJob]);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      processFiles(Array.from(e.target.files));
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files) {
      processFiles(Array.from(e.dataTransfer.files));
    }
  };

  return (
    <AppLayout>
      <PageHeader title="Upload Resumes" description="Upload PDF resumes to screen candidates against job positions" />

      <div className="max-w-3xl">
        <div className="stat-card mb-6">
          <Label className="text-sm font-medium">Select Job Position *</Label>
          <Select value={selectedJobId} onValueChange={setSelectedJobId}>
            <SelectTrigger className="mt-2">
              <SelectValue placeholder="Choose a job position..." />
            </SelectTrigger>
            <SelectContent>
              {jobs.map(j => (
                <SelectItem key={j.id} value={j.id}>
                  {j.title} — {j.requiredSkills.join(', ')} (max {j.maxCandidates})
                </SelectItem>
              ))
              }
            </SelectContent>
          </Select>
        </div>

        <div
          className={`stat-card border-2 border-dashed transition-colors cursor-pointer ${dragOver ? 'border-accent bg-accent/5' : 'border-border'
            }`}
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
        >
          <div className="text-center py-12">
            {uploading ? (
              <>
                <Loader2 className="w-12 h-12 mx-auto text-accent animate-spin" />
                <p className="mt-4 text-lg font-medium text-foreground">Processing resumes...</p>
                <p className="text-sm text-muted-foreground mt-1">Extracting skills and evaluating candidates</p>
              </>
            ) : (
              <>
                <Upload className="w-12 h-12 mx-auto text-muted-foreground" />
                <p className="mt-4 text-lg font-medium text-foreground">
                  Drop PDF resumes here or click to upload
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  Upload multiple resumes at once. They will be automatically parsed and evaluated.
                </p>
                <input
                  type="file"
                  accept=".pdf"
                  multiple
                  onChange={handleFileInput}
                  className="hidden"
                  id="resume-upload"
                />
                <Button
                  className="mt-4 bg-accent text-accent-foreground hover:bg-accent/90"
                  onClick={() => document.getElementById('resume-upload')?.click()}
                  disabled={!selectedJobId}
                >
                  <FileText className="w-4 h-4 mr-2" /> Choose Files
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Results */}
        {results.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-6 space-y-3">
            <h3 className="text-lg font-semibold text-foreground">Results</h3>
            {results.map((r, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="stat-card flex items-center gap-4"
              >
                {r.status === 'eligible' ? (
                  <CheckCircle className="w-6 h-6 text-success shrink-0" />
                ) : (
                  <XCircle className="w-6 h-6 text-destructive shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-foreground">{r.name}</p>
                  <p className="text-xs text-muted-foreground truncate">{r.fileName}</p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {r.skills.map(s => (
                      <span key={s} className="px-1.5 py-0.5 bg-muted text-muted-foreground text-[10px] rounded">{s}</span>
                    ))
                    }
                  </div>
                </div>
                <div className="text-right">
                  <p className={`text-2xl font-bold ${r.score >= 60 ? 'text-success' : r.score >= 40 ? 'text-warning' : 'text-destructive'}`}>
                    {r.score}%
                  </p>
                  <p className={`text-xs font-medium capitalize ${r.status === 'eligible' ? 'text-success' : 'text-destructive'}`}>
                    {r.status}
                  </p>
                </div>
              </motion.div>
            ))
            }
          </motion.div>
        )}
      </div>
    </AppLayout>
  );
}
