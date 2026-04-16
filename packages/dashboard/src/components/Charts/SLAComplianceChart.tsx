import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface Props {
  data: { priority: string; total: number; first_resp_compliance: number; resolution_compliance: number }[];
}

export default function SLAComplianceChart({ data }: Props) {
  const formatted = data.map(d => ({
    priority: d.priority,
    'First Response': Math.round(d.first_resp_compliance),
    'Resolution': Math.round(d.resolution_compliance),
  }));

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <h3 className="text-sm font-semibold text-gray-700 mb-4">SLA Compliance by Priority (%)</h3>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={formatted} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="priority" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} domain={[0, 100]} />
          <Tooltip formatter={(value: number) => [`${value}%`]} />
          <Legend />
          <Bar dataKey="First Response" fill="#6366F1" radius={[4, 4, 0, 0]} />
          <Bar dataKey="Resolution" fill="#22C55E" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
