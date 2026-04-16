import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface Props {
  data: { date: string; created: number; resolved: number }[];
}

export default function TrendLineChart({ data }: Props) {
  // Calculate running net open from created - resolved
  let running = 0;
  const formatted = data.map(d => {
    running += d.created - d.resolved;
    return {
      ...d,
      net_open: Math.max(running, 0),
      date: new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    };
  });

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <h3 className="text-sm font-semibold text-gray-700 mb-4">Query Trends (30 Days)</h3>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={formatted} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="date" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip />
          <Legend />
          <Line type="monotone" dataKey="created" stroke="#6366F1" strokeWidth={2} name="Created" dot={false} />
          <Line type="monotone" dataKey="resolved" stroke="#22C55E" strokeWidth={2} name="Resolved" dot={false} />
          <Line type="monotone" dataKey="net_open" stroke="#F59E0B" strokeWidth={2} name="Net Open" dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
