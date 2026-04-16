import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';
import PriorityBadge from './PriorityBadge';
import type { Query } from '../types';

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

interface Props {
  queries: Query[];
  showTeam?: boolean;
}

export default function QueryTable({ queries, showTeam = true }: Props) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="text-left px-4 py-3 font-medium text-gray-500">ID</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">Description</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">Priority</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">Status</th>
              {showTeam && <th className="text-left px-4 py-3 font-medium text-gray-500">Team</th>}
              <th className="text-left px-4 py-3 font-medium text-gray-500">Jira</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">Created</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {queries.map((q) => (
              <tr key={q.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-4 py-3">
                  <Link to={`/queries/${q.id}`} className="text-indigo-600 hover:text-indigo-800 font-medium">
                    {q.query_uid}
                  </Link>
                </td>
                <td className="px-4 py-3 max-w-xs truncate text-gray-700">{q.description}</td>
                <td className="px-4 py-3"><PriorityBadge priority={q.priority} /></td>
                <td className="px-4 py-3"><StatusBadge status={q.status} /></td>
                {showTeam && <td className="px-4 py-3 text-gray-600">{q.team_name}</td>}
                <td className="px-4 py-3">
                  {q.jira_key ? (
                    <span className="text-xs text-blue-600 font-medium">{q.jira_key}</span>
                  ) : (
                    <span className="text-xs text-gray-400">-</span>
                  )}
                </td>
                <td className="px-4 py-3 text-gray-500 text-xs">{timeAgo(q.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {queries.length === 0 && (
        <div className="text-center py-8 text-gray-400">No queries found</div>
      )}
    </div>
  );
}
