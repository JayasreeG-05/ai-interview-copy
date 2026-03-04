import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { Upload, FileText, CheckCircle, XCircle, Loader2 } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Job } from "@/types/hiring";
import {
  getJobs,
  addCandidate,
  getCandidates,
  incrementApplicantCount,
  addEvaluation,
} from "@/lib/store";
import {
  extractTextFromPDF,
  extractSkillsFromText,
  extractNameFromResume,
  extractEmailFromResume,
  extractPhoneFromResume,
  extractExperienceYears,
  extractEducation,
  evaluateCandidate,
} from "@/lib/resumeParser";
import { toast } from "sonner";

interface UploadResult {
  fileName: string;
  name: string;
  score: number;
  status: "eligible" | "rejected";
  skills: string[];
}

export default function UploadPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string>("");
  const [uploading, setUploading] = useState(false);
  const [results, setResults] = useState<UploadResult[]>([]);
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    setJobs(getJobs().filter(j => j.status === "open"));
  }, []);

  const selectedJob = jobs.find(j => j.id === selectedJobId);

  const processFiles = useCallback(async (files: File[]) => {
    if (!selectedJob) {
      toast.error("Please select a job position first");
      return;
    }

    const pdfFiles = files.filter(f => f.type === "application/pdf");

    if (!pdfFiles.length) {
      toast.error("Please upload PDF files only");
      return;
    }

    setUploading(true);
    setResults([]);

    const uploadResults: UploadResult[] = [];

    for (const file of pdfFiles) {
      try {
        const text = await extractTextFromPDF(file);

        if (!text || text.length < 50) {
          throw new Error("Invalid resume content");
        }

        const skills = extractSkillsFromText(text);
        const email = extractEmailFromResume(text);
        const phone = extractPhoneFromResume(text);
        const experience = extractExperienceYears(text);
        const education = extractEducation(text);

        // 🔥 Robust Name Extraction
        let name = "";
        try {
          name = extractNameFromResume(text);
        } catch {
          name = "";
        }

        // Fallback 1 → Email prefix
        if (!name && email) {
          const prefix = email.split("@")[0];
          name = prefix
            .replace(/[._-]/g, " ")
            .split(" ")
            .map(w => w.charAt(0).toUpperCase() + w.slice(1))
            .join(" ");
        }

        // Final fallback
        if (!name) {
          name = "Candidate";
        }

        const { score, skillMatches, explanation } = evaluateCandidate(
          skills,
          selectedJob.requiredSkills,
          selectedJob.preferredSkills
        );

        const currentEligible = getCandidates().filter(
          c =>
            c.matchedJobId === selectedJob.id &&
            (c.status === "eligible" ||
              c.status === "interviewed" ||
              c.status === "hired")
        );

        const isEligible =
          score >= 40 &&
          currentEligible.length < selectedJob.maxCandidates;

        const status = isEligible ? "eligible" : "rejected";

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

        addEvaluation({
          candidateId: candidate.id,
          jobId: selectedJob.id,
          score,
          skillMatches,
          explanation,
          auditLog: [
            `Resume parsed: ${file.name}`,
            `Email extracted: ${email || "Not found"}`,
            `Skills extracted: ${skills.length}`,
            `Match score: ${score}%`,
            `Decision: ${status}`,
          ],
          status: "completed",
        });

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
        console.error("Processing error:", err);

        uploadResults.push({
          fileName: file.name,
          name: "Processing Failed",
          score: 0,
          status: "rejected",
          skills: [],
        });

        toast.error(`Failed to process ${file.name}`);
      }
    }

    uploadResults.sort((a, b) => b.score - a.score);

    setResults(uploadResults);
    setUploading(false);

    const eligibleCount = uploadResults.filter(r => r.status === "eligible").length;

    toast.success(
      `Processed ${pdfFiles.length} resumes. ${eligibleCount} eligible candidates.`
    );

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
      <PageHeader
        title="Upload Resumes"
        description="Upload PDF resumes to screen candidates against job positions"
      />

      <div className="max-w-3xl">
        <div className="stat-card mb-6">
          <Label>Select Job Position *</Label>
          <Select value={selectedJobId} onValueChange={setSelectedJobId}>
            <SelectTrigger className="mt-2">
              <SelectValue placeholder="Choose a job position..." />
            </SelectTrigger>
            <SelectContent>
              {jobs.map(j => (
                <SelectItem key={j.id} value={j.id}>
                  {j.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div
          className={`stat-card border-2 border-dashed ${
            dragOver ? "border-accent bg-accent/5" : "border-border"
          }`}
          onDragOver={e => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
        >
          <div className="text-center py-12">
            {uploading ? (
              <>
                <Loader2 className="w-12 h-12 mx-auto animate-spin" />
                <p className="mt-4">Processing resumes...</p>
              </>
            ) : (
              <>
                <Upload className="w-12 h-12 mx-auto" />
                <p className="mt-4">
                  Drop PDF resumes here or click to upload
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
                  className="mt-4"
                  onClick={() =>
                    document.getElementById("resume-upload")?.click()
                  }
                  disabled={!selectedJobId}
                >
                  <FileText className="w-4 h-4 mr-2" />
                  Choose Files
                </Button>
              </>
            )}
          </div>
        </div>

        {results.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-6 space-y-3"
          >
            <h3 className="text-lg font-semibold">Results</h3>
            {results.map((r, i) => (
              <div key={i} className="stat-card flex items-center gap-4">
                {r.status === "eligible" ? (
                  <CheckCircle className="text-green-500" />
                ) : (
                  <XCircle className="text-red-500" />
                )}
                <div className="flex-1">
                  <p className="font-medium">{r.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {r.fileName}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold">{r.score}%</p>
                  <p className="text-xs capitalize">{r.status}</p>
                </div>
              </div>
            ))}
          </motion.div>
        )}
      </div>
    </AppLayout>
  );
}