import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Users, GitPullRequest, Shield, BarChart3 } from 'lucide-react';

const links = [
  { to: '/', icon: LayoutDashboard, label: 'Overview' },
  { to: '/teams', icon: Users, label: 'Team Performance' },
  { to: '/pipeline', icon: GitPullRequest, label: 'Query Pipeline' },
  { to: '/sla', icon: Shield, label: 'SLA Compliance' },
];

export default function Sidebar() {
  return (
    <aside className="w-64 bg-gray-900 text-white min-h-screen flex flex-col">
      <div className="p-5 border-b border-gray-700">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-7 h-7 text-indigo-400" />
          <div>
            <h1 className="text-lg font-bold">Query Bot</h1>
            <p className="text-xs text-gray-400">Dashboard</p>
          </div>
        </div>
      </div>
      <nav className="flex-1 p-3 space-y-1">
        {links.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-300 hover:bg-gray-800 hover:text-white'
              }`
            }
          >
            <Icon className="w-5 h-5" />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="p-4 border-t border-gray-700 text-xs text-gray-500">
        Slack Query Tracker v1.0
      </div>
    </aside>
  );
}
