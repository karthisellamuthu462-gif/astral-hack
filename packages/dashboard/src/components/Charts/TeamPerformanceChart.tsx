import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import type { TeamMetric } from '../../types';

interface Props {
  data: TeamMetric[];
}

export default function TeamPerformanceChart({ data }: Props) {
  const formatted = data.map(d => ({
    team: d.team_name,
    'Open': d.open_queries,
    'Blocked': d.blocked_queries,
    'Resolved': d.resolved_queries,
  }));

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <h3 className="text-sm font-semibold text-gray-700 mb-4">Team Workload Breakdown</h3>
      <ResponsiveContainer width="100%" height={320}>
        <BarChart data={formatted} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="team" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip />
          <Legend />
          <Bar dataKey="Open" stackId="a" fill="#F59E0B" />
          <Bar dataKey="Blocked" stackId="a" fill="#EF4444" />
          <Bar dataKey="Resolved" stackId="a" fill="#22C55E" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
