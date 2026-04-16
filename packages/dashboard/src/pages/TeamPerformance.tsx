import { useEffect, useState } from 'react';
import { api } from '../api/client';
import TeamPerformanceChart from '../components/Charts/TeamPerformanceChart';
import type { TeamMetric } from '../types';
import { Users, Clock, AlertTriangle, Star, RotateCcw, ArrowRightLeft } from 'lucide-react';

function formatMinutes(mins: number): string {
  if (mins < 60) return `${Math.round(mins)}m`;
  if (mins < 1440) return `${(mins / 60).toFixed(1)}h`;
  return `${(mins / 1440).toFixed(1)}d`;
}

export default function TeamPerformance() {
  const [teams, setTeams] = useState<TeamMetric[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getTeams().then(setTeams).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div></div>;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Team Performance</h2>
        <p className="text-sm text-gray-500 mt-1">Compare workload, response times, and SLA compliance across teams</p>
      </div>

      <TeamPerformanceChart data={teams} />

      {/* Team Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {teams.map(team => (
          <div key={team.team_id} className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-2 mb-4">
              <div className="p-2 rounded-lg bg-indigo-50">
                <Users className="w-5 h-5 text-indigo-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">{team.team_name}</h3>
                <p className="text-xs text-gray-500">{team.total_queries} total queries</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-blue-500" />
                <span className="text-gray-500">Avg Response:</span>
                <span className="font-medium">{formatMinutes(team.avg_first_response_minutes)}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-green-500" />
                <span className="text-gray-500">Avg Resolution:</span>
                <span className="font-medium">{formatMinutes(team.avg_resolution_minutes)}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-red-500" />
                <span className="text-gray-500">SLA Breaches:</span>
                <span className="font-medium text-red-600">{team.sla_first_resp_breaches + team.sla_resolution_breaches}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Star className="w-3.5 h-3.5 text-yellow-500" />
                <span className="text-gray-500">Satisfaction:</span>
                <span className="font-medium">{team.avg_satisfaction?.toFixed(1) || '-'}/5</span>
              </div>
              <div className="flex items-center gap-1.5">
                <RotateCcw className="w-3.5 h-3.5 text-orange-500" />
                <span className="text-gray-500">Reopens:</span>
                <span className="font-medium">{team.total_reopens}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <ArrowRightLeft className="w-3.5 h-3.5 text-purple-500" />
                <span className="text-gray-500">Reassigns:</span>
                <span className="font-medium">{team.total_reassignments}</span>
              </div>
            </div>

            {/* Progress bar for open vs resolved */}
            <div className="mt-4">
              <div className="flex justify-between text-xs text-gray-500 mb-1">
                <span>Open: {team.open_queries}</span>
                <span>Resolved: {team.resolved_queries}</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-2">
                <div
                  className="bg-green-500 h-2 rounded-full"
                  style={{ width: `${team.total_queries > 0 ? (team.resolved_queries / team.total_queries) * 100 : 0}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
