export interface Query {
  id: number;
  query_uid: string;
  parent_query_id: number | null;
  slack_channel_id: string;
  slack_thread_ts: string;
  slack_message_ts: string;
  requester_id: string;
  assignee_id: string;
  team_id: number;
  priority: string;
  status: string;
  description: string;
  blocked_reason: string | null;
  satisfaction: number | null;
  reopen_count: number;
  reassign_count: number;
  jira_ticket_id: number | null;
  created_at: string;
  acknowledged_at: string | null;
  first_response_at: string | null;
  resolved_at: string | null;
  closed_at: string | null;
  sla_first_resp_breached: number;
  sla_resolution_breached: number;
  team_name: string;
  jira_key: string | null;
  jira_status: string | null;
  jira_board_column: string | null;
}

export interface Overview {
  total: number;
  open: number;
  resolved: number;
  closed: number;
  blocked: number;
  byStatus: { status: string; count: number }[];
  byPriority: { priority: string; count: number }[];
  byTeam: { team_name: string; count: number }[];
  avgSatisfaction: number;
  slaBreaches: { firstResponse: number; resolution: number };
}

export interface TeamMetric {
  team_id: number;
  team_name: string;
  total_queries: number;
  open_queries: number;
  blocked_queries: number;
  resolved_queries: number;
  avg_first_response_minutes: number;
  avg_resolution_minutes: number;
  avg_satisfaction: number;
  total_reopens: number;
  total_reassignments: number;
  sla_first_resp_breaches: number;
  sla_resolution_breaches: number;
}

export interface TrendPoint {
  date: string;
  created: number;
  resolved: number;
  open_end: number;
}

export interface SLAData {
  overall: { total: number; first_resp_breaches: number; resolution_breaches: number; first_resp_compliance: number; resolution_compliance: number };
  byPriority: { priority: string; total: number; first_resp_breaches: number; resolution_breaches: number; first_resp_compliance: number; resolution_compliance: number }[];
  byTeam: { team_name: string; total: number; first_resp_breaches: number; resolution_breaches: number }[];
}

export interface Team {
  id: number;
  name: string;
  slack_channel_id: string | null;
  created_at: string;
}
