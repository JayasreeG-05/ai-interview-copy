import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Trash2, Eye } from 'lucide-react';
import AppLayout from '@/components/AppLayout';
import PageHeader from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Candidate, Job } from '@/types/hiring';
import { getCandidates, getJobs, deleteCandidate, decrementApplicantCount } from '@/lib/store';
import { toast } from 'sonner';

export default function CandidatesPage() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [filterJob, setFilterJob] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [selected, setSelected] = useState<Candidate | null>(null);

  useEffect(() => {
    setCandidates(getCandidates());
    setJobs(getJobs());
  }, []);

  const filtered = candidates.filter(c => {
    if (filterJob !== 'all' && c.matchedJobId !== filterJob) return false;
    if (filterStatus !== 'all' && c.status !== filterStatus) return false;
    return true;
  }).sort((a, b) => b.matchScore - a.matchScore);

  const handleDelete = (c: Candidate) => {
    deleteCandidate(c.id);
    if (c.matchedJobId && (c.status === 'eligible' || c.status === 'interviewed' || c.status === 'hired')) {
      decrementApplicantCount(c.matchedJobId);
    }
    setCandidates(getCandidates());
    setJobs(getJobs());
    toast.success('Candidate removed');
  };

  const getJobTitle = (jobId: string | null) => {
    if (!jobId) return '—';
    return jobs.find(j => j.id === jobId)?.title || '—';
  };

  return (
    <AppLayout>
      <PageHeader title="Candidates" description="View and manage all screened candidates" />

      <div className="flex gap-4 mb-6">
        <Select value={filterJob} onValueChange={setFilterJob}>
          <SelectTrigger className="w-[200px]"><SelectValue placeholder="Filter by job" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Jobs</SelectItem>
            {jobs.map(j => <SelectItem key={j.id} value={j.id}>{j.title}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="Filter by status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="eligible">Eligible</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
            <SelectItem value="interviewed">Interviewed</SelectItem>
            <SelectItem value="hired">Hired</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <div className="stat-card text-center py-16">
          <p className="text-muted-foreground">No candidates match your filters.</p>
        </div>
      ) : (
        <div className="stat-card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-3 px-4 font-medium text-muted-foreground">Name</th>
                <th className="text-left py-3 px-4 font-medium text-muted-foreground">Job</th>
                <th className="text-left py-3 px-4 font-medium text-muted-foreground">Score</th>
                <th className="text-left py-3 px-4 font-medium text-muted-foreground">Status</th>
                <th className="text-left py-3 px-4 font-medium text-muted-foreground">Skills</th>
                <th className="text-left py-3 px-4 font-medium text-muted-foreground">Exp</th>
                <th className="text-right py-3 px-4 font-medium text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c, i) => (
                <motion.tr
                  key={c.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.02 }}
                  className="border-b border-border/50 hover:bg-muted/30 transition-colors"
                >
                  <td className="py-3 px-4">
                    <p className="font-medium text-foreground">{c.name}</p>
                    <p className="text-xs text-muted-foreground">{c.email}</p>
                  </td>
                  <td className="py-3 px-4 text-muted-foreground text-xs">{getJobTitle(c.matchedJobId)}</td>
                  <td className="py-3 px-4">
                    <span className={`font-bold ${c.matchScore >= 60 ? 'text-success' : c.matchScore >= 40 ? 'text-warning' : 'text-destructive'}`}>
                      {c.matchScore}%
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium capitalize ${
                      c.status === 'eligible' ? 'bg-success/10 text-success' :
                      c.status === 'rejected' ? 'bg-destructive/10 text-destructive' :
                      c.status === 'hired' ? 'bg-success/20 text-success' :
                      'bg-muted text-muted-foreground'
                    }`}>{c.status}</span>
                  </td>
                  <td className="py-3 px-4 max-w-[200px]">
                    <div className="flex flex-wrap gap-1">
                      {c.extractedSkills.slice(0, 4).map(s => (
                        <span key={s} className="px-1.5 py-0.5 bg-muted text-muted-foreground text-[10px] rounded">{s}</span>
                      ))}
                      {c.extractedSkills.length > 4 && <span className="text-[10px] text-muted-foreground">+{c.extractedSkills.length - 4}</span>}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-muted-foreground">{c.experience}y</td>
                  <td className="py-3 px-4 text-right">
                    <Button variant="ghost" size="icon" onClick={() => setSelected(c)}>
                      <Eye className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(c)} className="text-destructive hover:text-destructive">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selected?.name}</DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-4">
                <div><span className="text-muted-foreground">Email:</span> <span className="text-foreground">{selected.email || '—'}</span></div>
                <div><span className="text-muted-foreground">Phone:</span> <span className="text-foreground">{selected.phone || '—'}</span></div>
                <div><span className="text-muted-foreground">Experience:</span> <span className="text-foreground">{selected.experience} years</span></div>
                <div><span className="text-muted-foreground">Education:</span> <span className="text-foreground">{selected.education}</span></div>
                <div><span className="text-muted-foreground">Score:</span> <span className="font-bold text-foreground">{selected.matchScore}%</span></div>
                <div><span className="text-muted-foreground">Status:</span> <span className="capitalize text-foreground">{selected.status}</span></div>
              </div>
              <div>
                <p className="text-muted-foreground mb-2">Skills:</p>
                <div className="flex flex-wrap gap-1.5">
                  {selected.extractedSkills.map(s => (
                    <span key={s} className="px-2 py-0.5 bg-primary/10 text-primary text-xs rounded-md">{s}</span>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-muted-foreground mb-1">Evaluation:</p>
                <pre className="text-xs text-foreground bg-muted p-3 rounded-lg whitespace-pre-wrap">{selected.evaluationExplanation}</pre>
              </div>
              <div>
                <p className="text-muted-foreground mb-1">Resume File:</p>
                <p className="text-foreground">{selected.resumeFileName}</p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
