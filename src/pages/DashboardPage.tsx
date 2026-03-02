import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Briefcase, Users, CalendarClock, UserCheck, TrendingUp, Target } from 'lucide-react';
import AppLayout from '@/components/AppLayout';
import PageHeader from '@/components/PageHeader';
import StatCard from '@/components/StatCard';
import { getJobs, getCandidates, getInterviews, getEvaluations } from '@/lib/store';
import { Job, Candidate, Interview } from '@/types/hiring';

export default function DashboardPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [interviews, setInterviews] = useState<Interview[]>([]);

  useEffect(() => {
    setJobs(getJobs());
    setCandidates(getCandidates());
    setInterviews(getInterviews());
  }, []);

  const eligible = candidates.filter(c => c.status === 'eligible' || c.status === 'interviewed' || c.status === 'hired');
  const hired = candidates.filter(c => c.status === 'hired');
  const scheduled = interviews.filter(i => i.status === 'scheduled');
  const avgScore = candidates.length > 0
    ? Math.round(candidates.reduce((sum, c) => sum + c.matchScore, 0) / candidates.length)
    : 0;

  return (
    <AppLayout>
      <PageHeader title="Dashboard" description="Overview of your hiring pipeline" />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        <StatCard label="Open Positions" value={jobs.filter(j => j.status === 'open').length} icon={Briefcase} color="info" />
        <StatCard label="Total Candidates" value={candidates.length} icon={Users} color="default" />
        <StatCard label="Eligible Candidates" value={eligible.length} icon={UserCheck} color="success" />
        <StatCard label="Scheduled Interviews" value={scheduled.length} icon={CalendarClock} color="warning" />
        <StatCard label="Hired" value={hired.length} icon={TrendingUp} color="success" />
        <StatCard label="Avg Match Score" value={`${avgScore}%`} icon={Target} color="info" />
      </div>

      {/* Recent Candidates */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="stat-card">
        <h2 className="text-lg font-semibold text-foreground mb-4">Recent Candidates</h2>
        {candidates.length === 0 ? (
          <p className="text-muted-foreground text-sm">No candidates yet. Upload resumes to get started.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Name</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Email</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Match Score</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Status</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Skills</th>
                </tr>
              </thead>
              <tbody>
                {candidates.slice(-10).reverse().map(c => (
                  <tr key={c.id} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                    <td className="py-3 px-4 font-medium text-foreground">{c.name}</td>
                    <td className="py-3 px-4 text-muted-foreground">{c.email || '—'}</td>
                    <td className="py-3 px-4">
                      <span className={`font-semibold ${c.matchScore >= 60 ? 'text-success' : c.matchScore >= 40 ? 'text-warning' : 'text-destructive'}`}>
                        {c.matchScore}%
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="py-3 px-4 text-muted-foreground text-xs max-w-[200px] truncate">
                      {c.extractedSkills.slice(0, 4).join(', ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>
    </AppLayout>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    pending: 'bg-muted text-muted-foreground',
    screened: 'bg-info/10 text-info',
    eligible: 'bg-success/10 text-success',
    rejected: 'bg-destructive/10 text-destructive',
    interviewed: 'bg-warning/10 text-warning',
    hired: 'bg-success/20 text-success',
  };
  return (
    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${styles[status] || styles.pending}`}>
      {status}
    </span>
  );
}
