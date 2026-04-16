import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

const COLORS: Record<string, string> = {
  new: '#3B82F6',
  acknowledged: '#06B6D4',
  in_progress: '#F59E0B',
  blocked: '#EF4444',
  resolved: '#22C55E',
  closed: '#9CA3AF',
};

const LABELS: Record<string, string> = {
  new: 'New',
  acknowledged: 'Acknowledged',
  in_progress: 'In Progress',
  blocked: 'Blocked',
  resolved: 'Resolved',
  closed: 'Closed',
};

interface Props {
  data: { status: string; count: number }[];
}

export default function StatusPieChart({ data }: Props) {
  const chartData = data.map(d => ({ name: LABELS[d.status] || d.status, value: d.count, status: d.status }));

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <h3 className="text-sm font-semibold text-gray-700 mb-4">Query Distribution by Status</h3>
      <ResponsiveContainer width="100%" height={280}>
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={100}
            paddingAngle={3}
            dataKey="value"
          >
            {chartData.map((entry) => (
              <Cell key={entry.status} fill={COLORS[entry.status] || '#9CA3AF'} />
            ))}
          </Pie>
          <Tooltip formatter={(value: number) => [value, 'Queries']} />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
