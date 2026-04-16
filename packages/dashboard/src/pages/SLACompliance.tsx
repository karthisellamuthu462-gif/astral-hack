import { useEffect, useState } from 'react';
import { api } from '../api/client';
import SLAComplianceChart from '../components/Charts/SLAComplianceChart';
import MetricCard from '../components/MetricCard';
import { Shield, ShieldAlert, ShieldCheck, Clock } from 'lucide-react';

export default function SLACompliance() {
  const [sla, setSla] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getSLA().then(setSla).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div></div>;
  if (!sla) return <div className="text-red-500">Failed to load SLA data</div>;

  const { overall } = sla;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">SLA Compliance</h2>
        <p className="text-sm text-gray-500 mt-1">Monitor response and resolution time compliance across teams and priorities</p>
      </div>

      {/* Overall Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <MetricCard title="Total Queries" value={overall.total} icon={Shield} color="indigo" />
        <MetricCard title="First Response SLA" value={`${Math.round(overall.first_resp_compliance)}%`} icon={Clock} color={overall.first_resp_compliance >= 80 ? 'green' : 'red'} />
        <MetricCard title="Resolution SLA" value={`${Math.round(overall.resolution_compliance)}%`} icon={ShieldCheck} color={overall.resolution_compliance >= 80 ? 'green' : 'red'} />
        <MetricCard title="Total Breaches" value={overall.first_resp_breaches + overall.resolution_breaches} subtitle={`${overall.first_resp_breaches} resp / ${overall.resolution_breaches} res`} icon={ShieldAlert} color="red" />
      </div>

      {/* SLA by Priority Chart */}
      <SLAComplianceChart data={sla.byPriority} />

      {/* SLA by Team Table */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h3 className="text-sm font-semibold text-gray-700 mb-4">SLA Performance by Team</h3>
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="text-left px-4 py-3 font-medium text-gray-500">Team</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">Total</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">First Response Breaches</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">Resolution Breaches</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">Compliance Rate</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {sla.byTeam.map((team: any) => {
              const compRate = team.total > 0 ? Math.round(((team.total - team.first_resp_breaches - team.resolution_breaches) / (team.total * 2)) * 100) : 100;
              return (
                <tr key={team.team_name} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{team.team_name}</td>
                  <td className="px-4 py-3 text-gray-600">{team.total}</td>
                  <td className="px-4 py-3">
                    <span className={team.first_resp_breaches > 0 ? 'text-red-600 font-medium' : 'text-green-600'}>{team.first_resp_breaches}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={team.resolution_breaches > 0 ? 'text-red-600 font-medium' : 'text-green-600'}>{team.resolution_breaches}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-20 bg-gray-100 rounded-full h-2">
                        <div className={`h-2 rounded-full ${compRate >= 70 ? 'bg-green-500' : compRate >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`} style={{ width: `${Math.max(compRate, 0)}%` }} />
                      </div>
                      <span className="text-gray-600 text-xs">{compRate}%</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
