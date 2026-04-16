import { useEffect, useState } from 'react';
import { api } from '../api/client';
import QueryTable from '../components/QueryTable';
import type { Query } from '../types';

const STATUS_ORDER = ['new', 'acknowledged', 'in_progress', 'blocked', 'resolved', 'closed'];
const STATUS_COLORS: Record<string, string> = {
  new: 'bg-blue-500',
  acknowledged: 'bg-cyan-500',
  in_progress: 'bg-yellow-500',
  blocked: 'bg-red-500',
  resolved: 'bg-green-500',
  closed: 'bg-gray-400',
};
const STATUS_LABELS: Record<string, string> = {
  new: 'New',
  acknowledged: 'Acknowledged',
  in_progress: 'In Progress',
  blocked: 'Blocked',
  resolved: 'Resolved',
  closed: 'Closed',
};

export default function QueryPipeline() {
  const [queries, setQueries] = useState<Query[]>([]);
  const [filter, setFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params: Record<string, string> = { limit: '100' };
    if (filter !== 'all') params.status = filter;
    if (priorityFilter !== 'all') params.priority = priorityFilter;
    api.getQueries(params).then(res => {
      setQueries(Array.isArray(res) ? res : res.rows || res.data || []);
      setLoading(false);
    });
  }, [filter, priorityFilter]);

  // Count by status for pipeline header
  const statusCounts = STATUS_ORDER.map(status => ({
    status,
    count: queries.filter(q => q.status === status).length,
  }));
  const total = queries.length;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Query Pipeline</h2>
        <p className="text-sm text-gray-500 mt-1">Track queries through their lifecycle stages</p>
      </div>

      {/* Pipeline Visualization */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <div className="flex gap-2 items-end">
          {statusCounts.map(({ status, count }) => (
            <button
              key={status}
              onClick={() => setFilter(filter === status ? 'all' : status)}
              className={`flex-1 text-center transition-all ${filter === status ? 'ring-2 ring-indigo-400 rounded-lg' : ''}`}
            >
              <div className="text-2xl font-bold text-gray-900">{count}</div>
              <div className={`h-2 rounded-full mt-1 ${STATUS_COLORS[status]}`}
                   style={{ opacity: filter !== 'all' && filter !== status ? 0.3 : 1 }} />
              <div className="text-xs text-gray-500 mt-1">{STATUS_LABELS[status]}</div>
            </button>
          ))}
        </div>
        {/* Flow bar */}
        <div className="flex rounded-full overflow-hidden h-3 mt-4">
          {statusCounts.map(({ status, count }) => (
            <div
              key={status}
              className={`${STATUS_COLORS[status]} transition-all`}
              style={{ width: `${total > 0 ? (count / total) * 100 : 0}%` }}
              title={`${STATUS_LABELS[status]}: ${count}`}
            />
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-3 items-center">
        <span className="text-sm text-gray-500">Priority:</span>
        {['all', 'P0', 'P1', 'P2', 'P3'].map(p => (
          <button
            key={p}
            onClick={() => setPriorityFilter(p)}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
              priorityFilter === p
                ? 'bg-indigo-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {p === 'all' ? 'All' : p}
          </button>
        ))}
        {filter !== 'all' && (
          <button onClick={() => setFilter('all')} className="text-xs text-indigo-600 hover:underline ml-2">
            Clear status filter
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-32"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div></div>
      ) : (
        <QueryTable queries={queries} />
      )}
    </div>
  );
}
