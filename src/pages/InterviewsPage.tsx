import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, Link2, Trash2, Clock, Check, X } from 'lucide-react';
import AppLayout from '@/components/AppLayout';
import PageHeader from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Interview, Candidate, Job } from '@/types/hiring';
import { getInterviews, addInterview, updateInterview, deleteInterview, getCandidates, getJobs, updateCandidate } from '@/lib/store';
import { generateMeetingLink } from '@/lib/resumeParser';
import { toast } from 'sonner';

export default function InterviewsPage() {
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    candidateId: '',
    jobId: '',
    scheduledAt: '',
    duration: 60,
    panelMembers: '',
  });

  const refresh = () => {
    setInterviews(getInterviews());
    setCandidates(getCandidates());
    setJobs(getJobs());
  };

  useEffect(refresh, []);

  const eligibleCandidates = candidates.filter(c => c.status === 'eligible');

  const handleCreate = () => {
    if (!form.candidateId || !form.scheduledAt) {
      toast.error('Select a candidate and schedule date');
      return;
    }

    const candidate = candidates.find(c => c.id === form.candidateId);
    const jobId = form.jobId || candidate?.matchedJobId || '';

    const meetingLink = generateMeetingLink();

    addInterview({
      candidateId: form.candidateId,
      jobId,
      scheduledAt: new Date(form.scheduledAt).toISOString(),
      duration: form.duration,
      panelMembers: form.panelMembers.split(',').map(s => s.trim()).filter(Boolean),
      meetingLink,
      status: 'scheduled',
      feedback: '',
      rating: null,
    });

    updateCandidate(form.candidateId, { status: 'interviewed' });

    // Simulate sending email to candidate
    const job = jobs.find(j => j.id === jobId);
    const scheduledDate = new Date(form.scheduledAt);
    if (candidate?.email) {
      toast.success(
        `📧 Meeting link sent to ${candidate.email}\n\nSubject: Interview for ${job?.title || 'Position'}\nDate: ${scheduledDate.toLocaleDateString()} at ${scheduledDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}\nLink: ${meetingLink}`,
        { duration: 8000 }
      );
    } else {
      toast.warning(`Interview scheduled but no email found for ${candidate?.name || 'candidate'}. Meeting link: ${meetingLink}`, { duration: 6000 });
    }

    setOpen(false);
    setForm({ candidateId: '', jobId: '', scheduledAt: '', duration: 60, panelMembers: '' });
    refresh();
  };

  const handleStatusChange = (id: string, status: Interview['status']) => {
    updateInterview(id, { status });
    refresh();
    toast.success(`Status updated to ${status}`);
  };

  const handleDelete = (id: string) => {
    deleteInterview(id);
    refresh();
    toast.success('Interview deleted');
  };

  const handleFeedback = (id: string, feedback: string, rating: number) => {
    updateInterview(id, { feedback, rating, status: 'completed' });
    refresh();
    toast.success('Feedback saved');
  };

  const getName = (id: string) => candidates.find(c => c.id === id)?.name || 'Unknown';
  const getJobTitle = (id: string) => jobs.find(j => j.id === id)?.title || '—';

  return (
    <AppLayout>
      <PageHeader
        title="Interviews"
        description="Schedule interviews and manage meeting links"
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="bg-accent text-accent-foreground hover:bg-accent/90">
                <Plus className="w-4 h-4 mr-2" /> Schedule Interview
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Schedule Interview</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div>
                  <Label>Candidate *</Label>
                  <Select value={form.candidateId} onValueChange={v => {
                    const c = candidates.find(c => c.id === v);
                    setForm(f => ({ ...f, candidateId: v, jobId: c?.matchedJobId || '' }));
                  }}>
                    <SelectTrigger className="mt-1"><SelectValue placeholder="Select candidate" /></SelectTrigger>
                    <SelectContent>
                      {eligibleCandidates.map(c => (
                        <SelectItem key={c.id} value={c.id}>{c.name} ({c.matchScore}%)</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Job Position</Label>
                  <Select value={form.jobId} onValueChange={v => setForm(f => ({ ...f, jobId: v }))}>
                    <SelectTrigger className="mt-1"><SelectValue placeholder="Auto-detected" /></SelectTrigger>
                    <SelectContent>
                      {jobs.map(j => <SelectItem key={j.id} value={j.id}>{j.title}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Date & Time *</Label>
                  <Input type="datetime-local" value={form.scheduledAt} onChange={e => setForm(f => ({ ...f, scheduledAt: e.target.value }))} className="mt-1" />
                </div>
                <div>
                  <Label>Duration (minutes)</Label>
                  <Input type="number" min={15} max={180} value={form.duration} onChange={e => setForm(f => ({ ...f, duration: parseInt(e.target.value) || 60 }))} className="mt-1" />
                </div>
                <div>
                  <Label>Panel Members (comma-separated)</Label>
                  <Input value={form.panelMembers} onChange={e => setForm(f => ({ ...f, panelMembers: e.target.value }))} placeholder="John Smith, Jane Doe" className="mt-1" />
                </div>
                <div className="bg-muted p-3 rounded-lg">
                  <p className="text-xs text-muted-foreground">A meeting link will be auto-generated upon scheduling.</p>
                </div>
                <Button onClick={handleCreate} className="w-full bg-accent text-accent-foreground hover:bg-accent/90">
                  Schedule & Generate Link
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        }
      />

      {interviews.length === 0 ? (
        <div className="stat-card text-center py-16">
          <p className="text-muted-foreground">No interviews scheduled. Select eligible candidates to schedule interviews.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {interviews.sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()).map((iv, i) => (
            <InterviewCard
              key={iv.id}
              interview={iv}
              index={i}
              getName={getName}
              getJobTitle={getJobTitle}
              onStatusChange={handleStatusChange}
              onDelete={handleDelete}
              onFeedback={handleFeedback}
            />
          ))}
        </div>
      )}
    </AppLayout>
  );
}

function InterviewCard({
  interview: iv,
  index,
  getName,
  getJobTitle,
  onStatusChange,
  onDelete,
  onFeedback,
}: {
  interview: Interview;
  index: number;
  getName: (id: string) => string;
  getJobTitle: (id: string) => string;
  onStatusChange: (id: string, status: Interview['status']) => void;
  onDelete: (id: string) => void;
  onFeedback: (id: string, feedback: string, rating: number) => void;
}) {
  const [feedback, setFeedback] = useState(iv.feedback);
  const [rating, setRating] = useState(iv.rating || 0);

  const statusColors: Record<string, string> = {
    scheduled: 'bg-info/10 text-info',
    completed: 'bg-success/10 text-success',
    cancelled: 'bg-destructive/10 text-destructive',
    'no-show': 'bg-warning/10 text-warning',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="stat-card"
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-1">
            <h3 className="font-semibold text-foreground">{getName(iv.candidateId)}</h3>
            <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium capitalize ${statusColors[iv.status]}`}>
              {iv.status}
            </span>
          </div>
          <p className="text-sm text-muted-foreground">{getJobTitle(iv.jobId)}</p>
          <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="w-4 h-4" />
              {new Date(iv.scheduledAt).toLocaleDateString()} at {new Date(iv.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
            <span>{iv.duration} min</span>
          </div>
          {iv.panelMembers.length > 0 && (
            <p className="text-xs text-muted-foreground mt-2">Panel: {iv.panelMembers.join(', ')}</p>
          )}
          <div className="flex items-center gap-2 mt-3">
            <Link2 className="w-4 h-4 text-accent" />
            <a href={iv.meetingLink} target="_blank" rel="noopener noreferrer" className="text-sm text-accent hover:underline font-medium">
              {iv.meetingLink}
            </a>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => { navigator.clipboard.writeText(iv.meetingLink); toast.success('Link copied!'); }}
              className="text-xs"
            >
              Copy
            </Button>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {iv.status === 'scheduled' && (
            <>
              <Button variant="ghost" size="icon" onClick={() => onStatusChange(iv.id, 'completed')} title="Mark completed">
                <Check className="w-4 h-4 text-success" />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => onStatusChange(iv.id, 'cancelled')} title="Cancel">
                <X className="w-4 h-4 text-destructive" />
              </Button>
            </>
          )}
          <Button variant="ghost" size="icon" onClick={() => onDelete(iv.id)} className="text-destructive hover:text-destructive">
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Feedback section for completed */}
      {(iv.status === 'completed' || iv.status === 'scheduled') && (
        <div className="mt-4 pt-4 border-t border-border">
          <Label className="text-sm font-medium text-foreground">Feedback & Rating</Label>
          <div className="flex gap-3 mt-2">
            <Textarea
              value={feedback}
              onChange={e => setFeedback(e.target.value)}
              placeholder="Enter interview feedback..."
              className="flex-1"
              rows={2}
            />
            <div className="flex flex-col gap-2">
              <Input
                type="number"
                min={1}
                max={10}
                value={rating || ''}
                onChange={e => setRating(parseInt(e.target.value) || 0)}
                placeholder="1-10"
                className="w-20"
              />
              <Button
                size="sm"
                onClick={() => onFeedback(iv.id, feedback, rating)}
                className="bg-accent text-accent-foreground hover:bg-accent/90"
              >
                Save
              </Button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
