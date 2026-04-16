import { useEffect, useState } from 'react';
import { api } from '../api/client';
import MetricCard from '../components/MetricCard';
import StatusPieChart from '../components/Charts/StatusPieChart';
import TeamBarChart from '../components/Charts/TeamBarChart';
import TrendLineChart from '../components/Charts/TrendLineChart';
import PriorityBarChart from '../components/Charts/PriorityBarChart';
import QueryTable from '../components/QueryTable';
import { Inbox, CheckCircle, AlertTriangle, Clock, Star, ShieldAlert } from 'lucide-react';
import type { Overview as OverviewType, Query } from '../types';

export default function Overview() {
  const [overview, setOverview] = useState<OverviewType | null>(null);
  const [trends, setTrends] = useState<any[]>([]);
  const [recentQueries, setRecentQueries] = useState<Query[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.getOverview(),
      api.getTrends(30),
      api.getQueries({ limit: '10' }),
    ]).then(([ov, tr, qr]) => {
      setOverview(ov);
      setTrends(tr);
      setRecentQueries(Array.isArray(qr) ? qr : qr.rows || qr.data || []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div></div>;
  if (!overview) return <div className="text-red-500">Failed to load data</div>;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Dashboard Overview</h2>
        <p className="text-sm text-gray-500 mt-1">Real-time query tracking and team performance metrics</p>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <MetricCard title="Total Queries" value={overview.total} icon={Inbox} color="indigo" />
        <MetricCard title="Open" value={overview.open} subtitle="Needs attention" icon={Clock} color="yellow" />
        <MetricCard title="Resolved" value={overview.resolved} icon={CheckCircle} color="green" />
        <MetricCard title="Blocked" value={overview.blocked} icon={AlertTriangle} color="red" />
        <MetricCard title="Avg Satisfaction" value={`${overview.avgSatisfaction}/5`} icon={Star} color="purple" />
        <MetricCard title="SLA Breaches" value={overview.slaBreaches.firstResponse + overview.slaBreaches.resolution} subtitle={`${overview.slaBreaches.firstResponse} resp / ${overview.slaBreaches.resolution} res`} icon={ShieldAlert} color="red" />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <StatusPieChart data={overview.byStatus} />
        <PriorityBarChart data={overview.byPriority} />
      </div>

      {/* Trends */}
      <TrendLineChart data={trends} />

      {/* Team Distribution */}
      <TeamBarChart data={overview.byTeam} />

      {/* Recent Queries */}
      <div>
        <h3 className="text-lg font-semibold text-gray-800 mb-3">Recent Queries</h3>
        <QueryTable queries={recentQueries} />
      </div>
    </div>
  );
}
