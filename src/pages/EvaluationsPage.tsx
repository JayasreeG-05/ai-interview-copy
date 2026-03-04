import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Trash2 } from 'lucide-react';
import AppLayout from '@/components/AppLayout';
import PageHeader from '@/components/PageHeader';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { getEvaluations, getCandidates, getJobs, deleteEvaluation } from '@/lib/store';
import { Evaluation, Candidate, Job } from '@/types/hiring';
import { toast } from 'sonner';

export default function EvaluationsPage() {
  const [evaluations, setEvaluations] = useState<Evaluation[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [filterJob, setFilterJob] = useState<string>('all');

  const refresh = () => {
    setEvaluations(getEvaluations());
    setCandidates(getCandidates());
    setJobs(getJobs());
  };

  useEffect(() => {
    refresh();
  }, []);

  const getName = (id: string) =>
    candidates.find(c => c.id === id)?.name || 'Unknown';

  const getJobTitle = (id: string) =>
    jobs.find(j => j.id === id)?.title || '—';

  const handleDelete = (id: string) => {
    deleteEvaluation(id);
    refresh();
    toast.success('Evaluation deleted');
  };

  const filtered = evaluations
    .filter(e => filterJob === 'all' || e.jobId === filterJob)
    .sort((a, b) => b.score - a.score);

  return (
    <AppLayout>
      <PageHeader
        title="Evaluations"
        description="AI-powered candidate evaluations with audit trails"
      />

      <div className="mb-6">
        <Select value={filterJob} onValueChange={setFilterJob}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Filter by job" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Jobs</SelectItem>
            {jobs.map(j => (
              <SelectItem key={j.id} value={j.id}>
                {j.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <div className="stat-card text-center py-16">
          <p className="text-muted-foreground">
            No evaluations yet. Upload resumes to generate evaluations.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((ev, i) => (
            <motion.div
              key={ev.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              className="stat-card relative"
            >
              {/* DELETE ICON */}
              <button
                onClick={() => handleDelete(ev.id)}
                className="absolute top-3 right-3 text-destructive hover:scale-110 transition"
              >
                <Trash2 className="w-4 h-4" />
              </button>

              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-foreground">
                    {getName(ev.candidateId)}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Applied for: {getJobTitle(ev.jobId)}
                  </p>
                </div>
                <div
                  className={`text-3xl font-bold ${
                    ev.score >= 60
                      ? 'text-success'
                      : ev.score >= 40
                      ? 'text-warning'
                      : 'text-destructive'
                  }`}
                >
                  {ev.score}%
                </div>
              </div>

              {/* Skill matches */}
              <div className="flex flex-wrap gap-1.5 mb-3">
                {ev.skillMatches.map(sm => (
                  <span
                    key={sm.skill}
                    className={`px-2 py-0.5 rounded-md text-xs font-medium ${
                      sm.found
                        ? 'bg-success/10 text-success'
                        : 'bg-destructive/10 text-destructive'
                    }`}
                  >
                    {sm.found ? '✓' : '✗'} {sm.skill}
                  </span>
                ))}
              </div>

              <pre className="text-xs text-muted-foreground bg-muted p-3 rounded-lg whitespace-pre-wrap mb-3">
                {ev.explanation}
              </pre>

              <details className="text-xs">
                <summary className="text-muted-foreground cursor-pointer hover:text-foreground transition-colors">
                  View Audit Log ({ev.auditLog.length} entries)
                </summary>
                <ul className="mt-2 space-y-1 pl-4 text-muted-foreground">
                  {ev.auditLog.map((log, j) => (
                    <li key={j} className="list-disc">
                      {log}
                    </li>
                  ))}
                </ul>
              </details>
            </motion.div>
          ))}
        </div>
      )}
    </AppLayout>
  );
}