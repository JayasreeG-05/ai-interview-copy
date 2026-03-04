import { useState, useEffect } from 'react';
import { useNavigate } from "react-router-dom";
import { motion } from 'framer-motion';
import { Plus, Trash2, CalendarClock } from 'lucide-react';
import AppLayout from '@/components/AppLayout';
import PageHeader from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Interview, Candidate, Job } from '@/types/hiring';
import { getInterviews, addInterview, updateInterview, deleteInterview, getCandidates, getJobs, updateCandidate } from '@/lib/store';
import { generateMeetingLink } from '@/lib/resumeParser';
import { toast } from 'sonner';
import emailjs from '@emailjs/browser';

export default function InterviewsPage() {

  const navigate = useNavigate();

  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [open, setOpen] = useState(false);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);

  const [selectedInterview, setSelectedInterview] = useState<Interview | null>(null);

  const [form, setForm] = useState({
    candidateId: '',
    jobId: '',
    scheduledAt: '',
    duration: 60,
    panelMembers: '',
  });

  const [rescheduleDate, setRescheduleDate] = useState('');

  const refresh = () => {
    setInterviews(getInterviews());
    setCandidates(getCandidates());
    setJobs(getJobs());
  };

  useEffect(refresh, []);

  const eligibleCandidates = candidates.filter(c => c.status === 'eligible');

  const handleCreate = async () => {

    if (!form.candidateId || !form.scheduledAt) {
      toast.error('Select a candidate and schedule date');
      return;
    }

    const candidate = candidates.find(c => c.id === form.candidateId);
    const jobId = form.jobId || candidate?.matchedJobId || '';
    const job = jobs.find(j => j.id === jobId);

    const meetingLink = generateMeetingLink();
    const scheduledDate = new Date(form.scheduledAt);

    addInterview({
      candidateId: form.candidateId,
      jobId,
      scheduledAt: scheduledDate.toISOString(),
      duration: form.duration,
      panelMembers: form.panelMembers.split(',').map(s => s.trim()).filter(Boolean),
      meetingLink,
      status: 'scheduled',
      feedback: '',
      rating: null,
    });

    updateCandidate(form.candidateId, { status: 'interviewed' });

    if (candidate?.email) {
      try {

        await emailjs.send(
          "service_emzompi",
          "template_ngksywj",
          {
            to_name: candidate.name,
            to_email: candidate.email,
            job_title: job?.title || "Position",
            interview_date: scheduledDate.toLocaleDateString(),
            interview_time: scheduledDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            meet_link: meetingLink,
          },
          "W9eCYY4xAEnPmeFnw"
        );

        toast.success(`Interview email sent to ${candidate.email}`);

      } catch (error) {
        console.error("Email sending failed:", error);
      }
    }

    setOpen(false);
    refresh();
  };

  const handleDelete = (id: string) => {

    deleteInterview(id);
    refresh();
    toast.success("Interview deleted");

  };

  const openReschedule = (iv: Interview) => {

    setSelectedInterview(iv);
    setRescheduleDate(iv.scheduledAt.slice(0,16));
    setRescheduleOpen(true);

  };

  const handleReschedule = async () => {

  if (!selectedInterview || !rescheduleDate) return;

  const newDate = new Date(rescheduleDate);
  const oldDate = new Date(selectedInterview.scheduledAt);

  updateInterview(selectedInterview.id, {
    scheduledAt: newDate.toISOString()
  });

  const candidate = candidates.find(c => c.id === selectedInterview.candidateId);
  const job = jobs.find(j => j.id === selectedInterview.jobId);

  if (candidate?.email) {

    try {

      await emailjs.send(
        "service_emzompi",
        "template_tlwnihj",   
        {
          to_name: candidate.name,
          to_email: candidate.email,
          job_title: job?.title || "Position",

          old_date: oldDate.toLocaleDateString(),
          old_time: oldDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),

          interview_date: newDate.toLocaleDateString(),
          interview_time: newDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),

          meet_link: selectedInterview.meetingLink,

          message: "Your interview schedule has been updated. Please find the new interview details below."
        },
        "W9eCYY4xAEnPmeFnw"
      );

      toast.success("Interview rescheduled and candidate notified");

    } catch (error) {

      console.error("Reschedule email failed:", error);
      toast.error("Interview rescheduled but email failed");

    }

  }

  setRescheduleOpen(false);
  refresh();
};

  const getName = (id: string) => candidates.find(c => c.id === id)?.name || 'Unknown';
  const getJobTitle = (id: string) => jobs.find(j => j.id === id)?.title || '—';

  return (

    <AppLayout>

      <PageHeader
        title="Interviews"
        description="Schedule interviews and manage them"

        actions={
          <Dialog open={open} onOpenChange={setOpen}>

            <DialogTrigger asChild>
              <Button className="bg-accent text-accent-foreground">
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

                  <Select
                    value={form.candidateId}
                    onValueChange={v => {

                      const c = candidates.find(c => c.id === v);

                      setForm(f => ({
                        ...f,
                        candidateId: v,
                        jobId: c?.matchedJobId || ''
                      }));

                    }}
                  >

                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Select candidate" />
                    </SelectTrigger>

                    <SelectContent>

                      {eligibleCandidates.map(c => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name} ({c.matchScore}%)
                        </SelectItem>
                      ))}

                    </SelectContent>

                  </Select>

                </div>

                <div>
                  <Label>Date & Time *</Label>

                  <Input
                    type="datetime-local"
                    value={form.scheduledAt}
                    onChange={e =>
                      setForm(f => ({
                        ...f,
                        scheduledAt: e.target.value
                      }))
                    }
                  />
                </div>

                <Button onClick={handleCreate} className="w-full">
                  Schedule & Send Email
                </Button>

              </div>

            </DialogContent>

          </Dialog>
        }
      />

      <Dialog open={rescheduleOpen} onOpenChange={setRescheduleOpen}>

        <DialogContent>

          <DialogHeader>
            <DialogTitle>Reschedule Interview</DialogTitle>
          </DialogHeader>

          <Input
            type="datetime-local"
            value={rescheduleDate}
            onChange={(e)=>setRescheduleDate(e.target.value)}
          />

          <Button onClick={handleReschedule} className="mt-3">
            Confirm Reschedule
          </Button>

        </DialogContent>

      </Dialog>

      {interviews.length === 0 ? (

        <div className="stat-card text-center py-16">
          <p>No interviews scheduled yet.</p>
        </div>

      ) : (

        <div className="space-y-4">

          {interviews.map((iv,i)=>(
            <motion.div
              key={iv.id}
              initial={{opacity:0,y:8}}
              animate={{opacity:1,y:0}}
              transition={{delay:i*0.05}}
              className="stat-card flex justify-between items-center"
            >

              <div>

                <h3 className="font-semibold">{getName(iv.candidateId)}</h3>

                <p className="text-sm text-muted-foreground">
                  {getJobTitle(iv.jobId)}
                </p>

                <a
                  href={iv.meetingLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent text-sm underline"
                >
                  {iv.meetingLink}
                </a>

              </div>

              <div className="flex gap-2">

                <Button
                  className="bg-blue-600 text-white"
                  onClick={()=>navigate(`/ai-interview?candidate=${iv.candidateId}`)}
                >
                  Start
                </Button>

                <Button
                  variant="outline"
                  onClick={()=>openReschedule(iv)}
                >
                  <CalendarClock className="w-4 h-4"/>
                </Button>

                <Button
                  variant="destructive"
                  onClick={()=>handleDelete(iv.id)}
                >
                  <Trash2 className="w-4 h-4"/>
                </Button>

              </div>

            </motion.div>
          ))}

        </div>

      )}

    </AppLayout>
  );
}