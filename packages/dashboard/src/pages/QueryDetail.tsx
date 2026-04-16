import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api/client';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';
import { ArrowLeft, Clock, User, Users, ExternalLink } from 'lucide-react';

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleString();
}

function formatDuration(start: string, end: string | null): string {
  if (!end) return 'Ongoing';
  const diff = new Date(end).getTime() - new Date(start).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ${mins % 60}m`;
  const days = Math.floor(hours / 24);
  return `${days}d ${hours % 24}h`;
}

export default function QueryDetail() {
  const { id } = useParams();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      api.getQuery(parseInt(id, 10)).then(setData).finally(() => setLoading(false));
    }
  }, [id]);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div></div>;
  if (!data) return <div className="text-red-500">Query not found</div>;

  return (
    <div className="space-y-6">
      <Link to="/pipeline" className="inline-flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-800">
        <ArrowLeft className="w-4 h-4" /> Back to Pipeline
      </Link>

      <div className="flex items-center gap-4">
        <h2 className="text-2xl font-bold text-gray-900">{data.query_uid}</h2>
        <PriorityBadge priority={data.priority} />
        <StatusBadge status={data.status} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Info */}
        <div className="lg:col-span-2 space-y-5">
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="font-semibold text-gray-700 mb-3">Description</h3>
            <p className="text-gray-600">{data.description}</p>
            {data.blocked_reason && (
              <div className="mt-3 p-3 bg-red-50 rounded-lg border border-red-200">
                <p className="text-sm text-red-700"><strong>Blocked:</strong> {data.blocked_reason}</p>
              </div>
            )}
          </div>

          {/* Timeline */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="font-semibold text-gray-700 mb-3">Timeline</h3>
            <div className="space-y-3">
              {[
                { label: 'Created', time: data.created_at, icon: '🆕' },
                { label: 'Acknowledged', time: data.acknowledged_at, icon: '👋' },
                { label: 'First Response', time: data.first_response_at, icon: '💬' },
                { label: 'Resolved', time: data.resolved_at, icon: '✅' },
                { label: 'Closed', time: data.closed_at, icon: '🏁' },
              ].filter(e => e.time).map(entry => (
                <div key={entry.label} className="flex items-center gap-3 text-sm">
                  <span className="text-lg">{entry.icon}</span>
                  <span className="text-gray-500 w-32">{entry.label}</span>
                  <span className="text-gray-700">{formatDate(entry.time)}</span>
                </div>
              ))}
            </div>
          </div>

          {/* History */}
          {data.history && data.history.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="font-semibold text-gray-700 mb-3">Activity History</h3>
              <div className="space-y-2">
                {data.history.map((h: any, i: number) => (
                  <div key={i} className="flex items-start gap-3 text-sm py-2 border-b border-gray-50 last:border-0">
                    <div className="w-2 h-2 rounded-full bg-indigo-400 mt-1.5 flex-shrink-0" />
                    <div>
                      <span className="text-gray-700 font-medium">{h.event_type.replace('_', ' ')}</span>
                      {h.old_value && h.new_value && (
                        <span className="text-gray-500"> ({h.old_value} → {h.new_value})</span>
                      )}
                      {h.note && <span className="text-gray-400"> — {h.note}</span>}
                      <div className="text-xs text-gray-400 mt-0.5">{formatDate(h.created_at)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-5">
          <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
            <h3 className="font-semibold text-gray-700">Details</h3>
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-gray-400" />
                <span className="text-gray-500">Requester:</span>
                <span className="font-medium">{data.requester_id}</span>
              </div>
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-gray-400" />
                <span className="text-gray-500">Assignee:</span>
                <span className="font-medium">{data.assignee_id}</span>
              </div>
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-gray-400" />
                <span className="text-gray-500">Team:</span>
                <span className="font-medium">{data.team_name}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-gray-400" />
                <span className="text-gray-500">Duration:</span>
                <span className="font-medium">{formatDuration(data.created_at, data.resolved_at || data.closed_at)}</span>
              </div>
            </div>
          </div>

          {/* SLA Status */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="font-semibold text-gray-700 mb-3">SLA Status</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">First Response</span>
                <span className={data.sla_first_resp_breached ? 'text-red-600 font-medium' : 'text-green-600 font-medium'}>
                  {data.sla_first_resp_breached ? 'Breached' : 'Met'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Resolution</span>
                <span className={data.sla_resolution_breached ? 'text-red-600 font-medium' : 'text-green-600 font-medium'}>
                  {data.sla_resolution_breached ? 'Breached' : 'Met'}
                </span>
              </div>
            </div>
          </div>

          {/* Jira Info */}
          {data.jiraTicket && (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="font-semibold text-gray-700 mb-3">Jira Ticket</h3>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <ExternalLink className="w-4 h-4 text-blue-500" />
                  <a href={data.jiraTicket.jira_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline font-medium">
                    {data.jiraTicket.jira_key}
                  </a>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Status:</span>
                  <span className="font-medium">{data.jiraTicket.jira_status}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Board Column:</span>
                  <span className="font-medium">{data.jiraTicket.jira_board_column}</span>
                </div>
              </div>
            </div>
          )}

          {/* Metrics */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="font-semibold text-gray-700 mb-3">Metrics</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Satisfaction</span>
                <span className="font-medium">{data.satisfaction ? `${data.satisfaction}/5` : '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Reopens</span>
                <span className="font-medium">{data.reopen_count}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Reassignments</span>
                <span className="font-medium">{data.reassign_count}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
