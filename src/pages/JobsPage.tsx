import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, Trash2, Pause, Play } from 'lucide-react';
import AppLayout from '@/components/AppLayout';
import PageHeader from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Job } from '@/types/hiring';
import { getJobs, createJob, deleteJob, updateJob } from '@/lib/store';
import { toast } from 'sonner';

export default function JobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    department: '',
    location: '',
    type: 'full-time' as Job['type'],
    description: '',
    requiredSkills: '',
    preferredSkills: '',
    minExperience: 0,
    maxCandidates: 10,
  });

  useEffect(() => { setJobs(getJobs()); }, []);

  const handleCreate = () => {
    if (!form.title || !form.requiredSkills) {
      toast.error('Title and required skills are mandatory');
      return;
    }
    createJob({
      ...form,
      requiredSkills: form.requiredSkills.split(',').map(s => s.trim()).filter(Boolean),
      preferredSkills: form.preferredSkills.split(',').map(s => s.trim()).filter(Boolean),
      status: 'open',
    });
    setJobs(getJobs());
    setOpen(false);
    setForm({ title: '', department: '', location: '', type: 'full-time', description: '', requiredSkills: '', preferredSkills: '', minExperience: 0, maxCandidates: 10 });
    toast.success('Job position created');
  };

  const handleDelete = (id: string) => {
    deleteJob(id);
    setJobs(getJobs());
    toast.success('Job deleted');
  };

  const toggleStatus = (job: Job) => {
    updateJob(job.id, { status: job.status === 'open' ? 'paused' : 'open' });
    setJobs(getJobs());
  };

  return (
    <AppLayout>
      <PageHeader
        title="Job Positions"
        description="Create and manage open positions"
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="bg-accent text-accent-foreground hover:bg-accent/90">
                <Plus className="w-4 h-4 mr-2" /> Create Position
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Create Job Position</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div>
                  <Label>Job Title *</Label>
                  <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. Senior Frontend Developer" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Department</Label>
                    <Input value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} placeholder="Engineering" />
                  </div>
                  <div>
                    <Label>Location</Label>
                    <Input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="Remote" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Type</Label>
                    <Select value={form.type} onValueChange={(v: Job['type']) => setForm(f => ({ ...f, type: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="full-time">Full-time</SelectItem>
                        <SelectItem value="part-time">Part-time</SelectItem>
                        <SelectItem value="contract">Contract</SelectItem>
                        <SelectItem value="internship">Internship</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Min Experience (years)</Label>
                    <Input type="number" min={0} value={form.minExperience} onChange={e => setForm(f => ({ ...f, minExperience: parseInt(e.target.value) || 0 }))} />
                  </div>
                </div>
                <div>
                  <Label>Max Candidates to Filter</Label>
                  <Input type="number" min={1} value={form.maxCandidates} onChange={e => setForm(f => ({ ...f, maxCandidates: parseInt(e.target.value) || 10 }))} />
                </div>
                <div>
                  <Label>Description</Label>
                  <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Job description..." rows={3} />
                </div>
                <div>
                  <Label>Required Skills * (comma-separated)</Label>
                  <Input value={form.requiredSkills} onChange={e => setForm(f => ({ ...f, requiredSkills: e.target.value }))} placeholder="React, TypeScript, Node.js" />
                </div>
                <div>
                  <Label>Preferred Skills (comma-separated)</Label>
                  <Input value={form.preferredSkills} onChange={e => setForm(f => ({ ...f, preferredSkills: e.target.value }))} placeholder="GraphQL, Docker, AWS" />
                </div>
                <Button onClick={handleCreate} className="w-full bg-accent text-accent-foreground hover:bg-accent/90">
                  Create Position
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        }
      />

      {jobs.length === 0 ? (
        <div className="stat-card text-center py-16">
          <p className="text-muted-foreground">No job positions yet. Create one to start screening candidates.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {jobs.map((job, i) => (
            <motion.div
              key={job.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="stat-card"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <h3 className="text-lg font-semibold text-foreground">{job.title}</h3>
                    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${
                      job.status === 'open' ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'
                    }`}>
                      {job.status}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    {job.department} · {job.location} · {job.type} · {job.minExperience}+ yrs
                  </p>
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {job.requiredSkills.map(s => (
                      <span key={s} className="px-2 py-0.5 rounded-md bg-primary/10 text-primary text-xs font-medium">{s}</span>
                    ))}
                    {job.preferredSkills.map(s => (
                      <span key={s} className="px-2 py-0.5 rounded-md bg-muted text-muted-foreground text-xs">{s}</span>
                    ))}
                  </div>
                  <p className="text-sm mt-3 text-muted-foreground">
                    <span className="font-medium text-foreground">{job.applicantsCount}</span> applicants · Max <span className="font-medium text-foreground">{job.maxCandidates}</span> to filter
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="icon" onClick={() => toggleStatus(job)}>
                    {job.status === 'open' ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(job.id)} className="text-destructive hover:text-destructive">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </AppLayout>
  );
}
