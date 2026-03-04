import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Briefcase,
  Users,
  FileCheck,
  CalendarClock,
  Upload,
  Bot,
} from 'lucide-react';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/jobs', icon: Briefcase, label: 'Job Positions' },
  { to: '/candidates', icon: Users, label: 'Candidates' },
  { to: '/upload', icon: Upload, label: 'Upload Resumes' },
  { to: '/evaluations', icon: FileCheck, label: 'Evaluations' },
  { to: '/interviews', icon: CalendarClock, label: 'Interviews' },
];

export default function AppSidebar() {
  return (
    <aside className="fixed left-0 top-0 bottom-0 w-64 sidebar-gradient flex flex-col z-50">
      <div className="p-6 border-b border-sidebar-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-accent flex items-center justify-center">
            <Bot className="w-6 h-6 text-accent-foreground" />
          </div>
          <div>
            <h1 className="text-base font-bold text-sidebar-accent-foreground">HireAI</h1>
            <p className="text-xs text-sidebar-muted">Agentic Hiring Platform</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                  : 'text-sidebar-muted hover:text-sidebar-accent-foreground hover:bg-sidebar-accent/50'
              }`
            }
          >
            <Icon className="w-5 h-5" />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* <div className="p-4 border-t border-sidebar-border">
        <div className="px-4 py-3 rounded-lg bg-sidebar-accent/30">
          <p className="text-xs text-sidebar-muted">All data stored locally</p>
          <p className="text-xs text-sidebar-primary font-medium mt-1">Frontend-powered AI</p>
        </div>
      </div> */}
    </aside>
  );
}

