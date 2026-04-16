const BASE = '/api';

async function fetchJSON<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export const api = {
  getOverview: () => fetchJSON<any>('/analytics/overview'),
  getTeams: () => fetchJSON<any[]>('/analytics/teams'),
  getTeamDetail: (id: number) => fetchJSON<any>(`/analytics/teams/${id}`),
  getPipeline: () => fetchJSON<any[]>('/analytics/pipeline'),
  getTrends: (days = 30) => fetchJSON<any[]>(`/analytics/trends?days=${days}`),
  getSLA: () => fetchJSON<any>('/analytics/sla'),
  getDependencies: () => fetchJSON<any[]>('/analytics/dependencies'),
  getQueries: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return fetchJSON<any>(`/queries${qs}`);
  },
  getQuery: (id: number) => fetchJSON<any>(`/queries/${id}`),
  getTeamList: () => fetchJSON<any[]>('/teams'),
};
